package aplicacion.casosdeuso;
import dominio.excepcion.RecursoNoEncontradoException;
import dominio.modelo.*;
import dominio.puerto.externo.LoggerPort;
import dominio.puerto.externo.NotificadorPedido;
import dominio.puerto.repositorio.RepositorioCuenta;
import dominio.puerto.repositorio.RepositorioMesa;
import dominio.puerto.repositorio.RepositorioPago;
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
public class CobrarCuenta{
    private final RepositorioCuenta repositorioCuenta;
    private final RepositorioPedido repositorioPedido;
    private final RepositorioPago repositorioPago;
    private final RepositorioMesa repositorioMesa;
    private final NotificadorPedido notificadorPedido;
    private final LoggerPort logger;
    public CobrarCuenta(RepositorioCuenta repositorioCuenta,
                        RepositorioPedido repositorioPedido,
                        RepositorioPago repositorioPago,
                        RepositorioMesa repositorioMesa,
                        NotificadorPedido notificadorPedido,
                        LoggerPort logger){
        this.repositorioCuenta=repositorioCuenta;
        this.repositorioPedido=repositorioPedido;
        this.repositorioPago=repositorioPago;
        this.repositorioMesa=repositorioMesa;
        this.notificadorPedido=notificadorPedido;
        this.logger=logger;
    }
    public Pago ejecutar(Long cuentaId, TipoPago tipo){
        if(cuentaId==null)
            throw new IllegalArgumentException("ID de cuenta no puede ser nulo");
        if(tipo==null)
            throw new IllegalArgumentException("Tipo de pago no puede ser nulo");
        Cuenta cuenta = repositorioCuenta.buscarPorId(cuentaId)
                .orElseThrow(()->new RecursoNoEncontradoException("Cuenta no encontrada"));
        if(cuenta.getEstado() == EstadoCuenta.PAGADA)
            throw new IllegalStateException("La cuenta ya está pagada");
        if(repositorioPago.buscarPorCuenta(cuenta).isPresent())
            throw new IllegalStateException("La cuenta ya tiene un pago registrado");
        List<Pedido> pedidos = repositorioPedido.listarPorCuenta(cuenta);
        cuenta.sincronizarPedidos(pedidos);
        for (Pedido p : pedidos) {
            if (p.getEstado() == EstadoPedido.ENTREGADO) {
                p.marcarPagado();
                repositorioPedido.actualizar(p);
            } else if (p.getEstado() != EstadoPedido.CANCELADO && p.getEstado() != EstadoPedido.PAGADO) {
                throw new IllegalStateException("Todos los pedidos activos deben estar entregados antes de cobrar");
            }
        }
        cuenta.cerrar();
        Pago pago = new Pago(cuenta, tipo);
        repositorioCuenta.actualizar(cuenta);
        repositorioPago.agregar(pago);
        Mesa mesa = cuenta.getMesa();
        if (repositorioCuenta.listarAbiertasPorMesa(mesa).isEmpty() && !mesa.estaLibre()) {
            mesa.liberar();
            repositorioMesa.actualizar(mesa);
            logger.info("Mesa liberada tras cobrar última cuenta: {}", mesa.getNumero());
        }
        for (Pedido p : pedidos) {
            notificadorPedido.notificarCambioEstado(p);
        }
        logger.info("Cuenta cobrada: {}", cuentaId);
        return pago;
    }
}
