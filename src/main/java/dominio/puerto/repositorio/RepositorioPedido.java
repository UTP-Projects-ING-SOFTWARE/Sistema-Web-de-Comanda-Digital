package dominio.puerto.repositorio;
import dominio.modelo.Cuenta;
import dominio.modelo.EstadoPedido;
import dominio.modelo.Pedido;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
public interface RepositorioPedido extends Repositorio<Pedido> {
    List<Pedido> listarPorCuenta(Cuenta cuenta);
    List<Pedido> listarPorEstado(EstadoPedido estado);
}
