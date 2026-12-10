package aplicacion.casosdeuso;
import dominio.excepcion.RecursoNoEncontradoException;
import dominio.modelo.*;
import dominio.puerto.externo.LoggerPort;
import dominio.puerto.repositorio.RepositorioCuenta;
import dominio.puerto.repositorio.RepositorioMesa;
import dominio.puerto.repositorio.RepositorioPedido;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
@Service
@Transactional
public class GestionCuentas {
    private final RepositorioCuenta repositorioCuenta;
    private final RepositorioMesa repositorioMesa;
    private final RepositorioPedido repositorioPedido;
    private final LoggerPort logger;
    public GestionCuentas(RepositorioCuenta repositorioCuenta, RepositorioMesa repositorioMesa, RepositorioPedido repositorioPedido, LoggerPort logger) {
        this.repositorioCuenta = repositorioCuenta;
        this.repositorioMesa = repositorioMesa;
        this.repositorioPedido = repositorioPedido;
        this.logger = logger;
    }
    public Cuenta abrir(Long mesaId) {
        Mesa mesa = repositorioMesa.buscarPorId(mesaId).orElseThrow(() -> new RecursoNoEncontradoException("Mesa no encontrada"));
        Cuenta cuenta = new Cuenta(mesa);
        if (mesa.estaLibre()) {
            mesa.ocupar();
            repositorioMesa.actualizar(mesa);
        }
        repositorioCuenta.agregar(cuenta);
        logger.info("Cuenta abierta en mesa {}", mesa.getNumero());
        return cuenta;
    }
    public Cuenta obtener(Long id) {
        return repositorioCuenta.buscarPorId(id).orElseThrow(() -> new RecursoNoEncontradoException("Cuenta no encontrada"));
    }
    public List<Cuenta> listarPorMesa(Long mesaId) {
        Mesa mesa = repositorioMesa.buscarPorId(mesaId).orElseThrow(() -> new RecursoNoEncontradoException("Mesa no encontrada"));
        return repositorioCuenta.listarPorMesa(mesa);
    }
    public List<Pedido> listarPedidosPorCuenta(Long cuentaId) {
        Cuenta cuenta = obtener(cuentaId);
        return repositorioPedido.listarPorCuenta(cuenta);
    }
    public void cerrar(Long cuentaId) {
        Cuenta cuenta = obtener(cuentaId);
        cuenta.cerrar();
        repositorioCuenta.actualizar(cuenta);
        Mesa mesa = cuenta.getMesa();
        List<Cuenta> cuentasAbiertas = repositorioCuenta.listarAbiertasPorMesa(mesa);
        if (cuentasAbiertas.isEmpty() && !mesa.estaLibre()) {
            mesa.liberar();
            repositorioMesa.actualizar(mesa);
            logger.info("Mesa liberada al cerrar cuentas: {}", mesa.getNumero());
        }
        logger.info("Cuenta cerrada: {}", cuentaId);
    }
}
