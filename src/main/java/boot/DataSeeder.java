package boot;
import aplicacion.casosdeuso.*;
import dominio.modelo.*;
import dominio.puerto.repositorio.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
@Component
@Profile("seeder")
public class DataSeeder implements CommandLineRunner {
    private final RepositorioZona repoZona;
    private final RepositorioMesa repoMesa;
    private final RepositorioProducto repoProducto;
    private final RepositorioUsuario repoUsuario;
    private final TomarPedido tomarPedido;
    private final EnviarPedido enviarPedido;
    private final GestionUsuarios gestionUsuarios;
    public DataSeeder(RepositorioZona repoZona, RepositorioMesa repoMesa,
                      RepositorioProducto repoProducto, RepositorioUsuario repoUsuario,
                      TomarPedido tomarPedido, EnviarPedido enviarPedido,
                      GestionUsuarios gestionUsuarios) {
        this.repoZona = repoZona;
        this.repoMesa = repoMesa;
        this.repoProducto = repoProducto;
        this.repoUsuario = repoUsuario;
        this.tomarPedido = tomarPedido;
        this.enviarPedido = enviarPedido;
        this.gestionUsuarios = gestionUsuarios;
    }
    @Override
    public void run(String... args) throws Exception {
        if (!repoZona.listarTodos().isEmpty()) {
            System.out.println("⚠️ El Seeder ya fue ejecutado previamente. Omitiendo inyección de datos.");
            return;
        }
        System.out.println("🌱 Iniciando inyección de datos de prueba...");
        Zona salon = crearZona("Salón Principal");
        Zona terraza = crearZona("Terraza");
        Zona barra = crearZona("Barra");
        Zona vip = crearZona("Salón VIP");
        crearMesa("M1", salon);
        crearMesa("M2", salon);
        crearMesa("M3", salon);
        crearMesa("M4", salon);
        crearMesa("T1", terraza);
        crearMesa("T2", terraza);
        crearMesa("T3", terraza);
        crearMesa("B1", barra);
        crearMesa("B2", barra);
        crearMesa("V1", vip);
        crearMesa("V2", vip);
        crearProducto("Ceviche Clásico", "25.50", CategoriaProducto.COCINA);
        crearProducto("Lomo Saltado", "32.00", CategoriaProducto.COCINA);
        crearProducto("Ají de Gallina", "28.00", CategoriaProducto.COCINA);
        crearProducto("Anticuchos", "18.50", CategoriaProducto.COCINA);
        crearProducto("Pisco Sour", "22.00", CategoriaProducto.BARRA);
        crearProducto("Chicha Morada", "12.00", CategoriaProducto.BARRA);
        crearProducto("Limonada Frozen", "15.00", CategoriaProducto.BARRA);
        crearProducto("Cerveza Artesanal", "18.00", CategoriaProducto.BARRA);
        crearUsuario("mesero1", "123456", "11111111", "Juan", "Pérez", Rol.MESERO);
        crearUsuario("mesero2", "123456", "22222222", "María", "Gómez", Rol.MESERO);
        crearUsuario("cocina1", "123456", "33333333", "Pedro", "Ramírez", Rol.PREPARADOR);
        crearUsuario("barra1", "123456", "44444444", "Ana", "Torres", Rol.PREPARADOR);
        System.out.println("✅ Datos inyectados exitosamente.");
        System.out.println("👤 Usuarios creados: mesero1, mesero2, cocina1, barra1 (Contraseña: 123456)");
    }
    private Zona crearZona(String nombre) {
        Zona z = new Zona(nombre);
        repoZona.agregar(z);
        return z;
    }
    private void crearMesa(String numero, Zona zona) {
        Mesa m = new Mesa(numero, zona);
        repoMesa.agregar(m);
    }
    private void crearProducto(String nombre, String precio, CategoriaProducto categoria) {
        Producto p = new Producto(nombre, Monto.de(precio), categoria);
        repoProducto.agregar(p);
    }
    private void crearUsuario(String codigo, String password, String dni, String nombre, String apellido, Rol rol) {
        try {
            gestionUsuarios.agregar(codigo, password.toCharArray(), dni, nombre, apellido, rol);
        } catch (Exception e) {
            System.out.println("El usuario " + codigo + " ya existe.");
        }
    }
}
