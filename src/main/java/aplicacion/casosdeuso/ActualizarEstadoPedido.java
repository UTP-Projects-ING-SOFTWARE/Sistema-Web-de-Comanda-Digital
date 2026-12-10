package aplicacion.casosdeuso;
import dominio.excepcion.RecursoNoEncontradoException;
import dominio.modelo.*;
import dominio.puerto.externo.LoggerPort;
import dominio.puerto.externo.NotificadorPedido;
import dominio.puerto.repositorio.RepositorioPedido;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
@Service
@Transactional
public class ActualizarEstadoPedido{
    private final RepositorioPedido repositorioPedido;
    private final NotificadorPedido notificadorPedido;
    private final LoggerPort logger;
    public ActualizarEstadoPedido(RepositorioPedido repositorioPedido,
                                  NotificadorPedido notificadorPedido,
                                  LoggerPort logger){
        this.repositorioPedido=repositorioPedido;
        this.notificadorPedido=notificadorPedido;
        this.logger=logger;
    }
    public void marcarEnPreparacion(Long pedidoId, CategoriaProducto categoria){
        Pedido pedido=obtenerPedidoOLanzar(pedidoId);
        pedido.marcarEnPreparacion(categoria);
        repositorioPedido.actualizar(pedido);
        notificadorPedido.notificarCambioEstado(pedido);
        logger.info("Pedido en preparación ({}): {}", categoria, pedido);
    }
    public void marcarListo(Long pedidoId, CategoriaProducto categoria){
        Pedido pedido=obtenerPedidoOLanzar(pedidoId);
        pedido.marcarListo(categoria);
        repositorioPedido.actualizar(pedido);
        notificadorPedido.notificarCambioEstado(pedido);
        logger.info("Pedido listo ({}): {}", categoria, pedido);
    }
    public List<Pedido> listarPendientes(CategoriaProducto categoria){
        List<Pedido> pedidos = new ArrayList<>();
        pedidos.addAll(repositorioPedido.listarPorEstado(EstadoPedido.ENVIADO));
        pedidos.addAll(repositorioPedido.listarPorEstado(EstadoPedido.EN_PREPARACION));
        return pedidos.stream()
                .filter(p -> p.getItems().stream().anyMatch(i -> i.getProducto().getCategoria() == categoria && i.getEstado() == EstadoItem.PENDIENTE))
                .toList();
    }
    public List<Pedido> listarEnPreparacion(CategoriaProducto categoria){
        List<Pedido> pedidos = repositorioPedido.listarPorEstado(EstadoPedido.EN_PREPARACION);
        return pedidos.stream()
                .filter(p -> p.getItems().stream().anyMatch(i -> i.getProducto().getCategoria() == categoria && i.getEstado() == EstadoItem.EN_PREPARACION))
                .toList();
    }
    private Pedido obtenerPedidoOLanzar(Long id){
        if(id==null)
            throw new IllegalArgumentException("ID de pedido no puede ser nulo");
        return repositorioPedido.buscarPorId(id)
                .orElseThrow(()->new RecursoNoEncontradoException("Pedido no encontrado"));
    }
}
