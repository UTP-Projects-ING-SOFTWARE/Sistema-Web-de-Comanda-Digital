package infraestructura.persistencia.mapper;
import dominio.modelo.*;
import infraestructura.persistencia.entidad.*;
import java.util.ArrayList;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
public class PedidoMapper{
    private PedidoMapper(){}
    public static Pedido aDominio(EntidadPedido e){
        if(e==null)
            return null;
        Cuenta cuenta = new Cuenta(MesaMapper.aDominio(e.getCuenta().getMesa()));
        cuenta.setId(e.getCuenta().getId());
        Usuario usuario=UsuarioMapper.aDominio(e.getMesero());
        Mesero mesero=(Mesero)usuario;
        List<ItemPedido> items=new ArrayList<>();
        for(EntidadItemPedido ei:e.getItems()){
            items.add(ItemPedidoMapper.aDominio(ei));
        }
        return Pedido.reconstruir(cuenta, mesero, items,
                new Monto(e.getTotal()), e.getEstado(),
                e.getFechaCreacion(), e.getId());
    }
    public static EntidadPedido aEntidad(Pedido p, EntidadCuenta cuentaManaged,
                                          EntidadUsuario meseroManaged,
                                          List<EntidadProducto> productosManaged){
        if(p==null)
            return null;
        EntidadPedido e=new EntidadPedido();
        e.setId(p.getId());
        e.setCuenta(cuentaManaged);
        e.setMesero(meseroManaged);
        e.setTotal(p.getTotal().valor());
        e.setEstado(p.getEstado());
        e.setFechaCreacion(p.getFechaCreacion());
        List<ItemPedido> items=p.getItems();
        for(int i=0;i<items.size();i++){
            e.getItems().add(ItemPedidoMapper.aEntidad(items.get(i), e, productosManaged.get(i)));
        }
        return e;
    }
}
