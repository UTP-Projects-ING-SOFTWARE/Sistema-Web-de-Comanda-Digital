package infraestructura.persistencia.entidad;
import dominio.modelo.EstadoCuenta;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
@Entity
@Table(name="cuentas")
public class EntidadCuenta {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch=FetchType.LAZY, optional=false)
    @JoinColumn(name="mesa_id", nullable=false)
    private EntidadMesa mesa;
    @Enumerated(EnumType.STRING)
    @Column(nullable=false, length=20)
    private EstadoCuenta estado;
    @Column(nullable=false)
    private LocalDateTime fechaApertura;
    @OneToMany(mappedBy="cuenta", cascade=CascadeType.ALL, orphanRemoval=true)
    private List<EntidadPedido> pedidos = new ArrayList<>();
    public EntidadCuenta(){}
    public Long getId(){return id;}
    public void setId(Long id){this.id=id;}
    public EntidadMesa getMesa(){return mesa;}
    public void setMesa(EntidadMesa mesa){this.mesa=mesa;}
    public EstadoCuenta getEstado(){return estado;}
    public void setEstado(EstadoCuenta estado){this.estado=estado;}
    public LocalDateTime getFechaApertura(){return fechaApertura;}
    public void setFechaApertura(LocalDateTime fechaApertura){this.fechaApertura=fechaApertura;}
    public List<EntidadPedido> getPedidos(){return pedidos;}
    public void setPedidos(List<EntidadPedido> pedidos){this.pedidos=pedidos;}
}
