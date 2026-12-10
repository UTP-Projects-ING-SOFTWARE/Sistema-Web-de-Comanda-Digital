package infraestructura.persistencia.entidad;
import dominio.modelo.EstadoPedido;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
@Entity
@Table(name="pedidos")
public class EntidadPedido{
    @Id
    @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch=FetchType.LAZY, optional=false)
    @JoinColumn(name="cuenta_id", nullable=false)
    private EntidadCuenta cuenta;
    @ManyToOne(fetch=FetchType.LAZY, optional=false)
    @JoinColumn(name="mesero_id", nullable=false)
    private EntidadUsuario mesero;
    @OneToMany(mappedBy="pedido", cascade=CascadeType.ALL, orphanRemoval=true)
    private List<EntidadItemPedido> items=new ArrayList<>();
    @Column(nullable=false, precision=10, scale=2)
    private BigDecimal total;
    @Enumerated(EnumType.STRING)
    @Column(nullable=false, length=20)
    private EstadoPedido estado;
    @Column(nullable=false)
    private LocalDateTime fechaCreacion;
    public EntidadPedido(){}
    public Long getId(){return id;}
    public void setId(Long id){this.id=id;}
    public EntidadCuenta getCuenta(){return cuenta;}
    public void setCuenta(EntidadCuenta cuenta){this.cuenta=cuenta;}
    public EntidadUsuario getMesero(){return mesero;}
    public void setMesero(EntidadUsuario mesero){this.mesero=mesero;}
    public List<EntidadItemPedido> getItems(){return items;}
    public void setItems(List<EntidadItemPedido> items){this.items=items;}
    public BigDecimal getTotal(){return total;}
    public void setTotal(BigDecimal total){this.total=total;}
    public EstadoPedido getEstado(){return estado;}
    public void setEstado(EstadoPedido estado){this.estado=estado;}
    public LocalDateTime getFechaCreacion(){return fechaCreacion;}
    public void setFechaCreacion(LocalDateTime fechaCreacion){this.fechaCreacion=fechaCreacion;}
}
