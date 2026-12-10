package dominio.puerto.repositorio;
import dominio.modelo.Cuenta;
import dominio.modelo.Pago;
import java.util.Optional;
/**
 *
 * @author inici4rsesi0n
 */
public interface RepositorioPago extends Repositorio<Pago> {
    Optional<Pago> buscarPorCuenta(Cuenta cuenta);
}
