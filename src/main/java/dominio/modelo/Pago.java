package dominio.modelo;
import java.time.LocalDateTime;
/**
 *
 * @author inici4rsesi0n
 */
public class Pago{
    private Long id;
    private Cuenta cuenta;
    private Monto monto;
    private TipoPago tipo;
    private LocalDateTime fecha;
    protected Pago(){}
    public static Pago reconstruir(Cuenta cuenta, Monto monto, TipoPago tipo,
                                   LocalDateTime fecha, Long id){
        if(cuenta==null)
            throw new IllegalArgumentException("Cuenta no puede ser nula");
        if(monto==null)
            throw new IllegalArgumentException("Monto no puede ser nulo");
        Pago p=new Pago(cuenta, tipo);
        p.monto=monto;
        p.fecha=fecha;
        p.id=id;
        return p;
    }
    public Pago(Cuenta cuenta, TipoPago tipo){
        if(cuenta==null)
            throw new IllegalArgumentException("Cuenta no puede ser nula");
        if(tipo==null)
            throw new IllegalArgumentException("Tipo de pago no puede ser nulo");
        this.cuenta=cuenta;
        this.monto=cuenta.calcularTotal();
        this.tipo=tipo;
        this.fecha=LocalDateTime.now();
    }
    public Long getId(){return id;}
    public void setId(Long id){this.id=id;}
    public Cuenta getCuenta(){return cuenta;}
    public Monto getMonto(){return monto;}
    public TipoPago getTipo(){return tipo;}
    public LocalDateTime getFecha(){return fecha;}
    @Override
    public String toString() {
        return "Pago [cuenta=" + cuenta.getId() +
               ", monto=" + monto + ", tipo=" + tipo + "]";
    }
}
