package presentacion.api;
import aplicacion.casosdeuso.ActualizarEstadoPedido;
import aplicacion.casosdeuso.GestionUsuarios;
import aplicacion.casosdeuso.GestionZonas;
import boot.RestobarApp;
import dominio.modelo.*;
import dominio.puerto.repositorio.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.databind.ObjectMapper;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
/**
 *
 * @author inici4rsesi0n
 */
@SpringBootTest(classes = RestobarApp.class)
@AutoConfigureMockMvc
@Transactional
class MeseroControllerIT{
    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired GestionUsuarios gestionUsuarios;
    @Autowired GestionZonas gestionZonas;
    @Autowired RepositorioMesa repositorioMesa;
    @Autowired RepositorioProducto repositorioProducto;
    @Autowired RepositorioZona repositorioZona;
    @Autowired RepositorioCuenta repositorioCuenta;
    @Autowired ActualizarEstadoPedido actualizarEstadoPedido;
    private MockHttpSession session;
    private Long mesaId;
    private Long productoId;
    private Long cuentaId;
    @BeforeEach
    void seed() throws Exception{
        gestionUsuarios.agregar("admin", "admin123".toCharArray(), "00000000", "Admin", "Principal", Rol.ADMINISTRADOR);
        gestionUsuarios.agregar("juan", "juan123".toCharArray(), "12345678", "Juan", "Pérez", Rol.MESERO);
        if (repositorioZona.buscarPorNombre("Salón Principal").isEmpty()) gestionZonas.agregar("Salón Principal");
        Zona zona = repositorioZona.buscarPorNombre("Salón Principal").get();
        Mesa mesa=new Mesa("M1", zona);
        repositorioMesa.agregar(mesa);
        mesaId=mesa.getId();
        Producto producto=new Producto("Ceviche", Monto.de("25.50"), CategoriaProducto.COCINA);
        repositorioProducto.agregar(producto);
        productoId=producto.getId();
        MvcResult loginResult=mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigo\":\"juan\",\"password\":\"juan123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        session=(MockHttpSession)loginResult.getRequest().getSession();
    }
    private Long abrirCuentaYExtraerId() throws Exception{
        MvcResult result = mockMvc.perform(post("/api/mesero/cuentas").session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mesaId\":" + mesaId + "}"))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    }
    private Long crearPedidoYExtraerId() throws Exception{
        cuentaId = abrirCuentaYExtraerId();
        MvcResult result=mockMvc.perform(post("/api/mesero/pedidos").session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cuentaId\":" + cuentaId + "}"))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    }
    @Test
    void listarMesasLibresDevuelveUna() throws Exception{
        mockMvc.perform(get("/api/mesero/mesas/libres").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].numero").value("M1"));
    }
    @Test
    void listarMesasOcupadasSinPedidosDevuelveCero() throws Exception{
        mockMvc.perform(get("/api/mesero/mesas/ocupadas").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }
    @Test
    void abrirCuentaDevuelve201() throws Exception{
        mockMvc.perform(post("/api/mesero/cuentas").session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mesaId\":" + mesaId + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("ABIERTA"))
                .andExpect(jsonPath("$.numeroMesa").value("M1"));
    }
    @Test
    void iniciarPedidoDevuelve201() throws Exception{
        Long cId = abrirCuentaYExtraerId();
        mockMvc.perform(post("/api/mesero/pedidos").session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cuentaId\":" + cId + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("CREADO"))
                .andExpect(jsonPath("$.cuentaId").value(cId))
                .andExpect(jsonPath("$.nombreMesero").value("Juan Pérez"));
    }
    @Test
    void agregarItemDevuelve200() throws Exception{
        Long id=crearPedidoYExtraerId();
        mockMvc.perform(post("/api/mesero/pedidos/" + id + "/items").session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productoId\":" + productoId + ",\"cantidad\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(51.00))
                .andExpect(jsonPath("$.items.length()").value(1));
    }
    @Test
    void enviarPedidoDevuelve200() throws Exception{
        Long id=crearPedidoYExtraerId();
        mockMvc.perform(post("/api/mesero/pedidos/" + id + "/items").session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productoId\":" + productoId + ",\"cantidad\":1}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/mesero/pedidos/" + id + "/enviar").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ENVIADO"));
    }
    @Test
    void flujoCompletoPagarCuentaDevuelve201() throws Exception{
        Long id=crearPedidoYExtraerId();
        mockMvc.perform(post("/api/mesero/pedidos/" + id + "/items").session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productoId\":" + productoId + ",\"cantidad\":2}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/mesero/pedidos/" + id + "/enviar").session(session))
                .andExpect(status().isOk());
        actualizarEstadoPedido.marcarEnPreparacion(id, CategoriaProducto.COCINA);
        actualizarEstadoPedido.marcarListo(id, CategoriaProducto.COCINA);
        mockMvc.perform(post("/api/mesero/pedidos/" + id + "/entregar").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ENTREGADO"));
        mockMvc.perform(post("/api/mesero/cuentas/" + cuentaId + "/pagar").session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tipo\":\"EFECTIVO\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.monto").value(51.00))
                .andExpect(jsonPath("$.tipo").value("EFECTIVO"));
    }
    @Test
    void cancelarPedidoDevuelve200YLiberaMesa() throws Exception{
        Long id=crearPedidoYExtraerId();
        mockMvc.perform(post("/api/mesero/pedidos/" + id + "/cancelar").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CANCELADO"));
        mockMvc.perform(get("/api/mesero/mesas/" + mesaId).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("LIBRE"));
    }
}
