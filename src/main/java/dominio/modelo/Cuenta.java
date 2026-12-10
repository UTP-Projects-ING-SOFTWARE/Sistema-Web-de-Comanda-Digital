package dominio.modelo;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
public class Cuenta {
    private Long id;
    private Mesa mesa;
    private EstadoCuenta estado;
    private LocalDateTime fechaApertura;
    private final List<Pedido> pedidos = new ArrayList<>();
    protected Cuenta() {}
    public Cuenta(Mesa mesa) {
        if (mesa == null) throw new IllegalArgumentException("Mesa no puede ser nula");
        this.mesa = mesa;
        this.estado = EstadoCuenta.ABIERTA;
        this.fechaApertura = LocalDateTime.now();
    }
    public static Cuenta reconstruir(Mesa mesa, EstadoCuenta estado, LocalDateTime fechaApertura, List<Pedido> pedidos, Long id) {
        Cuenta c = new Cuenta(mesa);
        c.estado = estado;
        c.fechaApertura = fechaApertura;
        c.pedidos.addAll(pedidos);
        c.id = id;
        return c;
    }
    public void agregarPedido(Pedido pedido) {
        if (estado == EstadoCuenta.PAGADA) throw new IllegalStateException("No se puede agregar pedidos a una cuenta pagada");
        this.pedidos.add(pedido);
    }
    public void sincronizarPedidos(List<Pedido> nuevosPedidos) {
        this.pedidos.clear();
        this.pedidos.addAll(nuevosPedidos);
    }
    public void cerrar() {
        if (estado == EstadoCuenta.PAGADA) throw new IllegalStateException("La cuenta ya está pagada");
        for (Pedido p : pedidos) {
            if (p.getEstado() != EstadoPedido.PAGADO && p.getEstado() != EstadoPedido.CANCELADO) {
                throw new IllegalStateException("Todos los pedidos deben estar pagados o cancelados para cerrar la cuenta");
            }
        }
        this.estado = EstadoCuenta.PAGADA;
    }
    public Monto calcularTotal() {
        Monto total = Monto.cero();
        for (Pedido p : pedidos) {
            if (p.getEstado() != EstadoPedido.CANCELADO) {
                total = total.sumar(p.getTotal());
            }
        }
        return total;
    }
    public Long getId(){return id;}
    public void setId(Long id){this.id=id;}
    public Mesa getMesa(){return mesa;}
    public EstadoCuenta getEstado(){return estado;}
    public LocalDateTime getFechaApertura(){return fechaApertura;}
    public List<Pedido> getPedidos(){return List.copyOf(pedidos);}
}
