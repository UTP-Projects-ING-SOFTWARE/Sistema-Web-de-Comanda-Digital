package presentacion.api;
import aplicacion.casosdeuso.*;
import dominio.modelo.*;
import infraestructura.seguridad.UsuarioDetails;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import presentacion.api.dto.*;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
@RestController
@RequestMapping("/api/mesero")
public class MeseroController{
    private final GestionMesas gestionMesas;
    private final GestionProductos gestionProductos;
    private final GestionCuentas gestionCuentas;
    private final TomarPedido tomarPedido;
    private final EnviarPedido enviarPedido;
    private final EntregarPedido entregarPedido;
    private final CobrarCuenta cobrarCuenta;
    private final CancelarPedido cancelarPedido;
    private final LiberarMesa liberarMesa;
    public MeseroController(GestionMesas gestionMesas,
                            GestionProductos gestionProductos,
                            GestionCuentas gestionCuentas,
                            TomarPedido tomarPedido,
                            EnviarPedido enviarPedido,
                            EntregarPedido entregarPedido,
                            CobrarCuenta cobrarCuenta,
                            CancelarPedido cancelarPedido,
                            LiberarMesa liberarMesa){
        this.gestionMesas=gestionMesas;
        this.gestionProductos=gestionProductos;
        this.gestionCuentas=gestionCuentas;
        this.tomarPedido=tomarPedido;
        this.enviarPedido=enviarPedido;
        this.entregarPedido=entregarPedido;
        this.cobrarCuenta=cobrarCuenta;
        this.cancelarPedido=cancelarPedido;
        this.liberarMesa=liberarMesa;
    }
    @GetMapping("/mesas/libres")
    public ResponseEntity<List<MesaDTO>> listarMesasLibres(){
        return ResponseEntity.ok(gestionMesas.listarLibres().stream().map(MesaDTO::desde).toList());
    }
    @GetMapping("/mesas/ocupadas")
    public ResponseEntity<List<MesaDTO>> listarMesasOcupadas(){
        return ResponseEntity.ok(gestionMesas.listarOcupadas().stream().map(MesaDTO::desde).toList());
    }
    @GetMapping("/mesas/{id}")
    public ResponseEntity<MesaDTO> obtenerMesa(@PathVariable Long id){
        return ResponseEntity.ok(MesaDTO.desde(gestionMesas.obtener(id)));
    }
    @PostMapping("/mesas/{id}/liberar")
    public ResponseEntity<MesaDTO> liberarMesa(@PathVariable Long id){
        liberarMesa.ejecutar(id);
        return ResponseEntity.ok(MesaDTO.desde(gestionMesas.obtener(id)));
    }
    @GetMapping("/productos")
    public ResponseEntity<List<ProductoDTO>> listarProductos(@RequestParam(required=false) CategoriaProducto categoria){
        List<Producto> productos=categoria!=null
                ?gestionProductos.listarPorCategoria(categoria)
                :gestionProductos.listarDisponibles();
        return ResponseEntity.ok(productos.stream().map(ProductoDTO::desde).toList());
    }
    @PostMapping("/cuentas")
    public ResponseEntity<CuentaDTO> abrirCuenta(@Valid @RequestBody AbrirCuentaRequest peticion){
        return ResponseEntity.status(HttpStatus.CREATED).body(CuentaDTO.desde(gestionCuentas.abrir(peticion.mesaId())));
    }
    @GetMapping("/cuentas")
    public ResponseEntity<List<CuentaDTO>> listarCuentasPorMesa(@RequestParam Long mesaId){
        return ResponseEntity.ok(gestionCuentas.listarPorMesa(mesaId).stream().map(CuentaDTO::desde).toList());
    }
    @GetMapping("/cuentas/{id}/pedidos")
    public ResponseEntity<List<PedidoDTO>> listarPedidosPorCuenta(@PathVariable Long id){
        return ResponseEntity.ok(gestionCuentas.listarPedidosPorCuenta(id).stream().map(PedidoDTO::desde).toList());
    }
    @PostMapping("/pedidos")
    public ResponseEntity<PedidoDTO> iniciarPedido(@Valid @RequestBody IniciarPedidoRequest peticion,
                                                   @AuthenticationPrincipal UsuarioDetails details){
        Mesero mesero=meseroAutenticado(details);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(PedidoDTO.desde(tomarPedido.crearPedido(peticion.cuentaId(), mesero)));
    }
    @GetMapping("/pedidos/{id}")
    public ResponseEntity<PedidoDTO> obtenerPedido(@PathVariable Long id){
        return ResponseEntity.ok(PedidoDTO.desde(tomarPedido.obtener(id)));
    }
    @PostMapping("/pedidos/{id}/items")
    public ResponseEntity<PedidoDTO> agregarItem(@PathVariable Long id,
                                                 @Valid @RequestBody AgregarItemRequest peticion){
        tomarPedido.agregarItem(id, peticion.productoId(), peticion.cantidad());
        return ResponseEntity.ok(PedidoDTO.desde(tomarPedido.obtener(id)));
    }
    @DeleteMapping("/pedidos/{id}/items/{productoId}")
    public ResponseEntity<PedidoDTO> eliminarItem(@PathVariable Long id,
                                                  @PathVariable Long productoId){
        tomarPedido.eliminarItem(id, productoId);
        return ResponseEntity.ok(PedidoDTO.desde(tomarPedido.obtener(id)));
    }
    @PostMapping("/pedidos/{id}/enviar")
    public ResponseEntity<PedidoDTO> enviarPedido(@PathVariable Long id){
        enviarPedido.ejecutar(id);
        return ResponseEntity.ok(PedidoDTO.desde(tomarPedido.obtener(id)));
    }
    @PostMapping("/pedidos/{id}/entregar")
    public ResponseEntity<PedidoDTO> entregarPedido(@PathVariable Long id){
        entregarPedido.ejecutar(id);
        return ResponseEntity.ok(PedidoDTO.desde(tomarPedido.obtener(id)));
    }
    @PostMapping("/cuentas/{id}/pagar")
    public ResponseEntity<PagoDTO> pagarCuenta(@PathVariable Long id,
                                               @Valid @RequestBody CobrarPedidoRequest peticion){
        Pago pago=cobrarCuenta.ejecutar(id, peticion.tipo());
        return ResponseEntity.status(HttpStatus.CREATED).body(PagoDTO.desde(pago));
    }
    @PostMapping("/pedidos/{id}/cancelar")
    public ResponseEntity<PedidoDTO> cancelarPedido(@PathVariable Long id){
        cancelarPedido.ejecutar(id);
        return ResponseEntity.ok(PedidoDTO.desde(tomarPedido.obtener(id)));
    }
    private Mesero meseroAutenticado(UsuarioDetails details){
        if(details==null||!(details.getUsuario() instanceof Mesero mesero))
            throw new IllegalStateException("Se requiere un mesero autenticado");
        return mesero;
    }
}
