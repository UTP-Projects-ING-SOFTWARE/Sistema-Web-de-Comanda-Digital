package aplicacion.casosdeuso;
import dominio.excepcion.RecursoNoEncontradoException;
import dominio.modelo.Cuenta;
import dominio.modelo.Mesa;
import dominio.modelo.Pedido;
import dominio.puerto.externo.LoggerPort;
import dominio.puerto.externo.NotificadorPedido;
import dominio.puerto.repositorio.RepositorioCuenta;
import dominio.puerto.repositorio.RepositorioMesa;
import dominio.puerto.repositorio.RepositorioPedido;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
/**
 *
 * @author inici4rsesi0n
 */
@Service
@Transactional
public class CancelarPedido{
    private final RepositorioPedido repositorioPedido;
    private final RepositorioCuenta repositorioCuenta;
    private final RepositorioMesa repositorioMesa;
    private final NotificadorPedido notificadorPedido;
    private final LoggerPort logger;
    public CancelarPedido(RepositorioPedido repositorioPedido,
                          RepositorioCuenta repositorioCuenta,
                          RepositorioMesa repositorioMesa,
                          NotificadorPedido notificadorPedido,
                          LoggerPort logger){
        this.repositorioPedido=repositorioPedido;
        this.repositorioCuenta=repositorioCuenta;
        this.repositorioMesa=repositorioMesa;
        this.notificadorPedido=notificadorPedido;
        this.logger=logger;
    }
    public void ejecutar(Long pedidoId){
        if(pedidoId==null)
            throw new IllegalArgumentException("ID de pedido no puede ser nulo");
        Pedido pedido=repositorioPedido.buscarPorId(pedidoId)
                .orElseThrow(()->new RecursoNoEncontradoException("Pedido no encontrado"));
        pedido.cancelar();
        repositorioPedido.actualizar(pedido);
        Cuenta cuenta = pedido.getCuenta();
        Mesa mesa = cuenta.getMesa();
        // Si la cuenta ya no tiene pedidos activos, liberar mesa
        if (repositorioPedido.listarPorCuenta(cuenta).stream().allMatch(p -> p.getEstado() == dominio.modelo.EstadoPedido.CANCELADO || p.getEstado() == dominio.modelo.EstadoPedido.PAGADO)) {
            if (!mesa.estaLibre()) {
                mesa.liberar();
                repositorioMesa.actualizar(mesa);
                logger.info("Mesa liberada tras cancelación: {}", mesa.getNumero());
            }
        }
        notificadorPedido.notificarCambioEstado(pedido);
        logger.info("Pedido cancelado: {}", pedido);
    }
}
