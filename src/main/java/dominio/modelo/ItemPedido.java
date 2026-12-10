package dominio.modelo;
/**
 *
 * @author inici4rsesi0n
 */
public class ItemPedido{
    private Long id;
    private Producto producto;
    private int cantidad;
    private Monto subtotal;
    private EstadoItem estado;
    protected ItemPedido(){}
    public ItemPedido(Producto producto, int cantidad){
        if (producto==null)
            throw new IllegalArgumentException("Producto no puede ser nulo");
        if (cantidad<=0)
            throw new IllegalArgumentException("Cantidad debe ser mayor a cero");
        this.producto=producto;
        this.cantidad=cantidad;
        this.subtotal=producto.getPrecio().multiplicar(cantidad);
        this.estado = EstadoItem.PENDIENTE;
    }
    public static ItemPedido reconstruir(Producto producto, int cantidad, Monto subtotal, EstadoItem estado, Long id){
        ItemPedido item=new ItemPedido(producto, cantidad);
        item.subtotal=subtotal;
        item.estado=estado;
        item.id=id;
        return item;
    }
    public void actualizarCantidad(int nuevaCantidad){
        if (nuevaCantidad<=0)
            throw new IllegalArgumentException("Cantidad debe ser mayor a cero");
        this.cantidad=nuevaCantidad;
        this.subtotal=producto.getPrecio().multiplicar(nuevaCantidad);
    }
    public void marcarEnPreparacion() {
        if (this.estado != EstadoItem.PENDIENTE) throw new IllegalStateException("El item no está pendiente");
        this.estado = EstadoItem.EN_PREPARACION;
    }
    public void marcarListo() {
        if (this.estado != EstadoItem.EN_PREPARACION) throw new IllegalStateException("El item no está en preparación");
        this.estado = EstadoItem.LISTO;
    }
    public Long getId(){return id;}
    public void setId(Long id){this.id=id;}
    public Producto getProducto(){return producto;}
    public int getCantidad(){return cantidad;}
    public Monto getSubtotal(){return subtotal;}
    public EstadoItem getEstado(){return estado;}
    @Override
    public String toString() {
        return "ItemPedido [producto=" + producto.getNombre() +
               ", cantidad=" + cantidad + ", subtotal=" + subtotal + ", estado=" + estado + "]";
    }
}
