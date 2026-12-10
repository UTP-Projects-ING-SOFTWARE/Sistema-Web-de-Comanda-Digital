package dominio.puerto.repositorio;
import dominio.modelo.Cuenta;
import dominio.modelo.Mesa;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
public interface RepositorioCuenta extends Repositorio<Cuenta> {
    List<Cuenta> listarPorMesa(Mesa mesa);
    List<Cuenta> listarAbiertasPorMesa(Mesa mesa);
}
