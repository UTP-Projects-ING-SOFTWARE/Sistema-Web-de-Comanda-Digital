package aplicacion.casosdeuso;
import dominio.excepcion.RecursoNoEncontradoException;
import dominio.modelo.*;
import dominio.puerto.externo.LoggerPort;
import dominio.puerto.externo.NotificadorPedido;
import dominio.puerto.repositorio.RepositorioCuenta;
import dominio.puerto.repositorio.RepositorioMesa;
import dominio.puerto.repositorio.RepositorioPedido;
import dominio.puerto.repositorio.RepositorioProducto;
import dominio.reglas.ValidadorProducto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
/**
 *
 * @author inici4rsesi0n
 */
@Service
@Transactional
public class TomarPedido{
    private final RepositorioPedido repositorioPedido;
    private final RepositorioCuenta repositorioCuenta;
    private final RepositorioMesa repositorioMesa;
    private final RepositorioProducto repositorioProducto;
    private final NotificadorPedido notificadorPedido;
    private final LoggerPort logger;
    public TomarPedido(RepositorioPedido repositorioPedido,
                       RepositorioCuenta repositorioCuenta,
                       RepositorioMesa repositorioMesa,
                       RepositorioProducto repositorioProducto,
                       NotificadorPedido notificadorPedido,
                       LoggerPort logger){
        this.repositorioPedido=repositorioPedido;
        this.repositorioCuenta=repositorioCuenta;
        this.repositorioMesa=repositorioMesa;
        this.repositorioProducto=repositorioProducto;
        this.notificadorPedido=notificadorPedido;
        this.logger=logger;
    }
    public Pedido crearPedido(Long cuentaId, Mesero mesero){
        Cuenta cuenta = repositorioCuenta.buscarPorId(cuentaId)
                .orElseThrow(()->new RecursoNoEncontradoException("Cuenta no encontrada"));
        if(cuenta.getEstado() == EstadoCuenta.PAGADA)
            throw new IllegalStateException("No se pueden crear pedidos en una cuenta pagada");
        Pedido pedido = new Pedido(cuenta, mesero);
        cuenta.agregarPedido(pedido);
        repositorioPedido.agregar(pedido);
        logger.info("Pedido iniciado en cuenta {}: {}", cuentaId, pedido.getId());
        return pedido;
    }
    public void agregarItem(Long pedidoId, Long productoId, int cantidad){
        if(productoId==null)
            throw new IllegalArgumentException("ID de producto no puede ser nulo");
        Pedido pedido=obtenerPedidoOLanzar(pedidoId);
        boolean estabaEnviado = pedido.getEstado() == EstadoPedido.ENVIADO;
        Producto producto=repositorioProducto.buscarPorId(productoId)
                .orElseThrow(()->new RecursoNoEncontradoException("Producto no encontrado"));
        ValidadorProducto.validarDisponible(producto);
        pedido.agregarItem(producto, cantidad);
        repositorioPedido.actualizar(pedido);
        if(estabaEnviado) {
            notificadorPedido.notificarNuevoPedido(pedido);
        }
        logger.info("Item agregado al pedido {}: {} x{}", pedido.getId(), producto.getNombre(), cantidad);
    }
    public void eliminarItem(Long pedidoId, Long productoId){
        if(productoId==null)
            throw new IllegalArgumentException("ID de producto no puede ser nulo");
        Pedido pedido=obtenerPedidoOLanzar(pedidoId);
        boolean estabaEnviado = pedido.getEstado() == EstadoPedido.ENVIADO;
        Producto producto=repositorioProducto.buscarPorId(productoId)
                .orElseThrow(()->new RecursoNoEncontradoException("Producto no encontrado"));
        pedido.eliminarItem(producto);
        repositorioPedido.actualizar(pedido);
        if(estabaEnviado) {
            notificadorPedido.notificarNuevoPedido(pedido);
        }
        logger.info("Item eliminado del pedido {}: {}", pedido.getId(), producto.getNombre());
    }
    public Pedido obtener(Long pedidoId){
        return obtenerPedidoOLanzar(pedidoId);
    }
    private Pedido obtenerPedidoOLanzar(Long id){
        if(id==null)
            throw new IllegalArgumentException("ID de pedido no puede ser nulo");
        return repositorioPedido.buscarPorId(id)
                .orElseThrow(()->new RecursoNoEncontradoException("Pedido no encontrado"));
    }
}
