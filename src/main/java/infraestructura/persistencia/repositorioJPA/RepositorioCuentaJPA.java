package infraestructura.persistencia.repositorioJPA;
import dominio.modelo.EstadoCuenta;
import infraestructura.persistencia.entidad.EntidadCuenta;
import infraestructura.persistencia.entidad.EntidadMesa;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
/**
 *
 * @author inici4rsesi0n
 */
public interface RepositorioCuentaJPA extends JpaRepository<EntidadCuenta, Long> {
    @Override
    @EntityGraph(attributePaths={"mesa", "mesa.zona", "pedidos"})
    Optional<EntidadCuenta> findById(Long id);
    @Override
    @EntityGraph(attributePaths={"mesa", "mesa.zona", "pedidos"})
    List<EntidadCuenta> findAll();
    @EntityGraph(attributePaths={"mesa", "mesa.zona", "pedidos"})
    List<EntidadCuenta> findByMesa(EntidadMesa mesa);
    @EntityGraph(attributePaths={"mesa", "mesa.zona", "pedidos"})
    List<EntidadCuenta> findByMesaAndEstado(EntidadMesa mesa, EstadoCuenta estado);
}
