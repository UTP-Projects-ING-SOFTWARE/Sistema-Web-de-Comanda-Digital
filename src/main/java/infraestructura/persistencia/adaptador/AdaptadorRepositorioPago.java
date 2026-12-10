package infraestructura.persistencia.adaptador;
import dominio.modelo.Cuenta;
import dominio.modelo.Pago;
import dominio.puerto.repositorio.RepositorioPago;
import infraestructura.persistencia.entidad.EntidadCuenta;
import infraestructura.persistencia.mapper.PagoMapper;
import infraestructura.persistencia.repositorioJPA.RepositorioCuentaJPA;
import infraestructura.persistencia.repositorioJPA.RepositorioPagoJPA;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
/**
 *
 * @author inici4rsesi0n
 */
@Repository
public class AdaptadorRepositorioPago implements RepositorioPago{
    private final RepositorioPagoJPA jpa;
    private final RepositorioCuentaJPA jpaCuenta;
    public AdaptadorRepositorioPago(RepositorioPagoJPA jpa, RepositorioCuentaJPA jpaCuenta){
        this.jpa=jpa;
        this.jpaCuenta=jpaCuenta;
    }
    @Override
    public void agregar(Pago pago){
        EntidadCuenta cuentaManaged = jpaCuenta.findById(pago.getCuenta().getId())
                .orElseThrow(()->new IllegalStateException("Cuenta no encontrada"));
        var guardada = jpa.save(PagoMapper.aEntidad(pago, cuentaManaged));
        pago.setId(guardada.getId());
    }
    @Override
    public void actualizar(Pago pago){
        EntidadCuenta cuentaManaged = jpaCuenta.findById(pago.getCuenta().getId())
                .orElseThrow(()->new IllegalStateException("Cuenta no encontrada"));
        jpa.save(PagoMapper.aEntidad(pago, cuentaManaged));
    }
    @Override
    public Optional<Pago> buscarPorId(Long id){
        return jpa.findById(id).map(PagoMapper::aDominio);
    }
    @Override
    public List<Pago> listarTodos(){
        return jpa.findAll().stream().map(PagoMapper::aDominio).toList();
    }
    @Override
    public void eliminar(Pago pago){
        jpa.deleteById(pago.getId());
    }
    @Override
    public Optional<Pago> buscarPorCuenta(Cuenta cuenta){
        EntidadCuenta ec = jpaCuenta.findById(cuenta.getId())
                .orElseThrow(()->new IllegalStateException("Cuenta no encontrada"));
        return jpa.findByCuenta(ec).map(PagoMapper::aDominio);
    }
}
