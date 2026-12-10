package infraestructura.persistencia.mapper;
import dominio.modelo.Cuenta;
import dominio.modelo.Pedido;
import infraestructura.persistencia.entidad.EntidadCuenta;
import infraestructura.persistencia.entidad.EntidadPedido;
import java.util.ArrayList;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
public class CuentaMapper {
    private CuentaMapper() {}
    public static Cuenta aDominio(EntidadCuenta e) {
        if (e == null) return null;
        List<Pedido> pedidos = new ArrayList<>();
        for (EntidadPedido ep : e.getPedidos()) {
            pedidos.add(PedidoMapper.aDominio(ep));
        }
        return Cuenta.reconstruir(MesaMapper.aDominio(e.getMesa()), e.getEstado(), e.getFechaApertura(), pedidos, e.getId());
    }
    public static EntidadCuenta aEntidad(Cuenta c) {
        if (c == null) return null;
        EntidadCuenta e = new EntidadCuenta();
        e.setId(c.getId());
        e.setEstado(c.getEstado());
        e.setFechaApertura(c.getFechaApertura());
        return e;
    }
}
