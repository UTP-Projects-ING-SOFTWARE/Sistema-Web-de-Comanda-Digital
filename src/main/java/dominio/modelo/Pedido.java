package dominio.modelo;
import dominio.reglas.CalcularTotal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
public class Pedido{
    private Long id;
    private Cuenta cuenta;
    private Mesero mesero;
    private final List<ItemPedido> items=new ArrayList<>();
    private Monto total;
    private EstadoPedido estado;
    private LocalDateTime fechaCreacion;
    protected Pedido(){}
    public Pedido(Cuenta cuenta, Mesero mesero){
        if(cuenta==null)
            throw new IllegalArgumentException("Cuenta no puede ser nula");
        if(mesero==null)
            throw new IllegalArgumentException("Mesero no puede ser nulo");
        this.cuenta=cuenta;
        this.mesero=mesero;
        this.total=Monto.cero();
        this.estado=EstadoPedido.CREADO;
        this.fechaCreacion=LocalDateTime.now();
    }
    public static Pedido reconstruir(Cuenta cuenta, Mesero mesero, List<ItemPedido> items,
        Monto total, EstadoPedido estado, LocalDateTime fechaCreacion, Long id){
        Pedido p=new Pedido(cuenta, mesero);
        p.items.clear();
        p.items.addAll(items);
        p.total=total;
        p.estado=estado;
        p.fechaCreacion=fechaCreacion;
        p.id=id;
        return p;
    }
    public void agregarItem(Producto producto, int cantidad){
        if(estado!=EstadoPedido.CREADO && estado!=EstadoPedido.ENVIADO)
            throw new IllegalStateException("Solo se pueden agregar ítems a un pedido en estado CREADO o ENVIADO");
        for (ItemPedido item:items){
            if(item.getProducto().equals(producto)){
                item.actualizarCantidad(item.getCantidad()+cantidad);
                recalcularTotal();
                return;
            }
        }
        items.add(new ItemPedido(producto, cantidad));
        recalcularTotal();
    }
    public void eliminarItem(Producto producto){
        if(estado!=EstadoPedido.CREADO && estado!=EstadoPedido.ENVIADO)
            throw new IllegalStateException("Solo se pueden eliminar ítems de un pedido en estado CREADO o ENVIADO");
        boolean eliminado=items.removeIf(i->i.getProducto().equals(producto));
        if(!eliminado)
            throw new IllegalArgumentException("El producto no está en el pedido");
        recalcularTotal();
    }
    public void enviar(){
        if(estado!=EstadoPedido.CREADO && estado!=EstadoPedido.ENVIADO)
            throw new IllegalStateException("Solo se puede enviar un pedido en estado CREADO o ENVIADO");
        if(items.isEmpty())
            throw new IllegalStateException("No se puede enviar un pedido sin ítems");
        this.estado=EstadoPedido.ENVIADO;
    }
    public void marcarEnPreparacion(CategoriaProducto categoria) {
        if (estado != EstadoPedido.ENVIADO && estado != EstadoPedido.EN_PREPARACION) {
            throw new IllegalStateException("El pedido debe estar ENVIADO o EN_PREPARACION para iniciar preparación");
        }
        boolean encontrado = false;
        for (ItemPedido item : items) {
            if (item.getProducto().getCategoria() == categoria && item.getEstado() == EstadoItem.PENDIENTE) {
                item.marcarEnPreparacion();
                encontrado = true;
            }
        }
        if (!encontrado) {
            throw new IllegalStateException("No hay ítems pendientes de " + categoria + " para preparar");
        }
        recalcularEstadoGlobal();
    }
    public void marcarListo(CategoriaProducto categoria) {
        if (estado != EstadoPedido.ENVIADO && estado != EstadoPedido.EN_PREPARACION) {
            throw new IllegalStateException("El pedido debe estar ENVIADO o EN_PREPARACION para marcar listo");
        }
        boolean encontrado = false;
        for (ItemPedido item : items) {
            if (item.getProducto().getCategoria() == categoria && item.getEstado() == EstadoItem.EN_PREPARACION) {
                item.marcarListo();
                encontrado = true;
            }
        }
        if (!encontrado) {
            throw new IllegalStateException("No hay ítems en preparación de " + categoria + " para marcar listos");
        }
        recalcularEstadoGlobal();
    }
    private void recalcularEstadoGlobal() {
        boolean todosListos = true;
        boolean algunEnPreparacion = false;
        boolean algunPendiente = false;
        for (ItemPedido item : items) {
            if (item.getEstado() == EstadoItem.PENDIENTE) {
                algunPendiente = true;
                todosListos = false;
            } else if (item.getEstado() == EstadoItem.EN_PREPARACION) {
                algunEnPreparacion = true;
                todosListos = false;
            }
        }
        if (todosListos) {
            this.estado = EstadoPedido.LISTO;
        } else if (algunEnPreparacion) {
            this.estado = EstadoPedido.EN_PREPARACION;
        } else if (algunPendiente) {
            this.estado = EstadoPedido.ENVIADO;
        }
    }
    public void marcarEntregado(){
        if(estado!=EstadoPedido.LISTO)
            throw new IllegalStateException("Solo se puede marcar entregado un pedido LISTO");
        this.estado=EstadoPedido.ENTREGADO;
    }
    public void marcarPagado(){
        if(estado!=EstadoPedido.ENTREGADO)
            throw new IllegalStateException("Solo se puede marcar pagado un pedido ENTREGADO");
        this.estado=EstadoPedido.PAGADO;
    }
    public void cancelar(){
        if(estado==EstadoPedido.PAGADO)
            throw new IllegalStateException("No se puede cancelar un pedido ya pagado");
        this.estado=EstadoPedido.CANCELADO;
        for (int i = 0; i < items.size(); i++) {
            ItemPedido item = items.get(i);
            items.set(i, ItemPedido.reconstruir(item.getProducto(), item.getCantidad(), item.getSubtotal(), EstadoItem.CANCELADO, item.getId()));
        }
    }
    private void recalcularTotal(){
        this.total=CalcularTotal.de(items);
    }
    public Long getId(){return id;}
    public void setId(Long id){this.id=id;}
    public Cuenta getCuenta(){return cuenta;}
    public Mesero getMesero(){return mesero;}
    public int cantidadItems(){return items.size();}
    public List<ItemPedido> getItems(){return List.copyOf(items);}
    public Monto getTotal(){return total;}
    public EstadoPedido getEstado(){return estado;}
    public LocalDateTime getFechaCreacion(){return fechaCreacion;}
    @Override
    public String toString() {
        return "Pedido [cuenta=" + cuenta.getId() +
               ", mesero=" + mesero.getNombre() +
               ", items=" + cantidadItems() +
               ", total=" + total + ", estado=" + estado + "]";
    }
}
