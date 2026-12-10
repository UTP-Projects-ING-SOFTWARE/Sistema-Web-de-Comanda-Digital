package infraestructura.persistencia.repositorioJPA;
import infraestructura.persistencia.entidad.EntidadCuenta;
import infraestructura.persistencia.entidad.EntidadPago;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
/**
 *
 * @author inici4rsesi0n
 */
public interface RepositorioPagoJPA extends JpaRepository<EntidadPago, Long>{
    @Override
    @EntityGraph(attributePaths={"cuenta", "cuenta.mesa"})
    Optional<EntidadPago> findById(Long id);
    @Override
    @EntityGraph(attributePaths={"cuenta", "cuenta.mesa"})
    List<EntidadPago> findAll();
    @EntityGraph(attributePaths={"cuenta", "cuenta.mesa"})
    Optional<EntidadPago> findByCuenta(EntidadCuenta cuenta);
}
