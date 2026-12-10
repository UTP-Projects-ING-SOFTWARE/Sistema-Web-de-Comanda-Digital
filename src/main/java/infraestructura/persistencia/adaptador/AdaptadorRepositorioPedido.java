package infraestructura.persistencia.adaptador;
import dominio.modelo.Cuenta;
import dominio.modelo.EstadoPedido;
import dominio.modelo.Pedido;
import dominio.puerto.repositorio.RepositorioPedido;
import infraestructura.persistencia.entidad.EntidadCuenta;
import infraestructura.persistencia.entidad.EntidadPedido;
import infraestructura.persistencia.entidad.EntidadProducto;
import infraestructura.persistencia.entidad.EntidadUsuario;
import infraestructura.persistencia.mapper.PedidoMapper;
import infraestructura.persistencia.repositorioJPA.RepositorioCuentaJPA;
import infraestructura.persistencia.repositorioJPA.RepositorioPedidoJPA;
import infraestructura.persistencia.repositorioJPA.RepositorioProductoJPA;
import infraestructura.persistencia.repositorioJPA.RepositorioUsuarioJPA;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
/**
 *
 * @author inici4rsesi0n
 */
@Repository
public class AdaptadorRepositorioPedido implements RepositorioPedido{
    private final RepositorioPedidoJPA jpa;
    private final RepositorioCuentaJPA jpaCuenta;
    private final RepositorioUsuarioJPA jpaUsuario;
    private final RepositorioProductoJPA jpaProducto;
    public AdaptadorRepositorioPedido(RepositorioPedidoJPA jpa,
                                       RepositorioCuentaJPA jpaCuenta,
                                       RepositorioUsuarioJPA jpaUsuario,
                                       RepositorioProductoJPA jpaProducto){
        this.jpa=jpa;
        this.jpaCuenta=jpaCuenta;
        this.jpaUsuario=jpaUsuario;
        this.jpaProducto=jpaProducto;
    }
    @Override
    public void agregar(Pedido pedido){
        EntidadPedido guardada=jpa.save(construirEntidad(pedido));
        pedido.setId(guardada.getId());
    }
    @Override
    public void actualizar(Pedido pedido){
        jpa.save(construirEntidad(pedido));
    }
    @Override
    public Optional<Pedido> buscarPorId(Long id){
        return jpa.findById(id).map(PedidoMapper::aDominio);
    }
    @Override
    public List<Pedido> listarTodos(){
        return jpa.findAll().stream().map(PedidoMapper::aDominio).toList();
    }
    @Override
    public void eliminar(Pedido pedido){
        jpa.deleteById(pedido.getId());
    }
    @Override
    public List<Pedido> listarPorCuenta(Cuenta cuenta){
        EntidadCuenta ec = jpaCuenta.findById(cuenta.getId())
                .orElseThrow(()->new IllegalStateException("Cuenta no encontrada"));
        return jpa.findByCuenta(ec).stream().map(PedidoMapper::aDominio).toList();
    }
    @Override
    public List<Pedido> listarPorEstado(EstadoPedido estado){
        return jpa.findByEstado(estado).stream().map(PedidoMapper::aDominio).toList();
    }
    private EntidadPedido construirEntidad(Pedido pedido){
        EntidadCuenta cuentaManaged=jpaCuenta.findById(pedido.getCuenta().getId())
                .orElseThrow(()->new IllegalStateException("Cuenta no encontrada en BD"));
        EntidadUsuario meseroManaged=jpaUsuario.findById(pedido.getMesero().getId())
                .orElseThrow(()->new IllegalStateException("Mesero no encontrado en BD"));
        List<EntidadProducto> productosManaged=pedido.getItems().stream()
                .map(item->jpaProducto.findById(item.getProducto().getId())
                        .orElseThrow(()->new IllegalStateException("Producto no encontrado en BD")))
                .toList();
        return PedidoMapper.aEntidad(pedido, cuentaManaged, meseroManaged, productosManaged);
    }
}
