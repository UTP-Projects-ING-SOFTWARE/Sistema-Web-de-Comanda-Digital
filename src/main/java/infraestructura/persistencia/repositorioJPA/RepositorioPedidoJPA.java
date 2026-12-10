package infraestructura.persistencia.repositorioJPA;
import dominio.modelo.EstadoPedido;
import infraestructura.persistencia.entidad.EntidadCuenta;
import infraestructura.persistencia.entidad.EntidadPedido;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
/**
 *
 * @author inici4rsesi0n
 */
public interface RepositorioPedidoJPA extends JpaRepository<EntidadPedido, Long>{
    @Override
    @EntityGraph(attributePaths={"items", "items.producto", "cuenta", "cuenta.mesa", "cuenta.mesa.zona", "mesero"})
    Optional<EntidadPedido> findById(Long id);
    @Override
    @EntityGraph(attributePaths={"items", "items.producto", "cuenta", "cuenta.mesa", "cuenta.mesa.zona", "mesero"})
    List<EntidadPedido> findAll();
    @EntityGraph(attributePaths={"items", "items.producto", "cuenta", "cuenta.mesa", "cuenta.mesa.zona", "mesero"})
    List<EntidadPedido> findByCuenta(EntidadCuenta cuenta);
    @EntityGraph(attributePaths={"items", "items.producto", "cuenta", "cuenta.mesa", "cuenta.mesa.zona", "mesero"})
    List<EntidadPedido> findByEstado(EstadoPedido estado);
}
