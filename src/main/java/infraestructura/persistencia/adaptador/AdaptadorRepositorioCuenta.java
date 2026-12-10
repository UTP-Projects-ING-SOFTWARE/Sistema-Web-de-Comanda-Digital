package infraestructura.persistencia.adaptador;
import dominio.modelo.Cuenta;
import dominio.modelo.EstadoCuenta;
import dominio.modelo.Mesa;
import dominio.puerto.repositorio.RepositorioCuenta;
import infraestructura.persistencia.entidad.EntidadCuenta;
import infraestructura.persistencia.entidad.EntidadMesa;
import infraestructura.persistencia.mapper.CuentaMapper;
import infraestructura.persistencia.repositorioJPA.RepositorioCuentaJPA;
import infraestructura.persistencia.repositorioJPA.RepositorioMesaJPA;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
/**
 *
 * @author inici4rsesi0n
 */
@Repository
public class AdaptadorRepositorioCuenta implements RepositorioCuenta {
    private final RepositorioCuentaJPA jpa;
    private final RepositorioMesaJPA jpaMesa;
    public AdaptadorRepositorioCuenta(RepositorioCuentaJPA jpa, RepositorioMesaJPA jpaMesa) {
        this.jpa = jpa;
        this.jpaMesa = jpaMesa;
    }
    @Override
    public void agregar(Cuenta c) {
        EntidadMesa mesa = jpaMesa.findById(c.getMesa().getId()).orElseThrow(() -> new IllegalStateException("Mesa no encontrada"));
        EntidadCuenta e = CuentaMapper.aEntidad(c);
        e.setMesa(mesa);
        EntidadCuenta saved = jpa.save(e);
        c.setId(saved.getId());
    }
    @Override
    public void actualizar(Cuenta c) {
        EntidadMesa mesa = jpaMesa.findById(c.getMesa().getId()).orElseThrow(() -> new IllegalStateException("Mesa no encontrada"));
        EntidadCuenta e = CuentaMapper.aEntidad(c);
        e.setMesa(mesa);
        jpa.save(e);
    }
    @Override
    public Optional<Cuenta> buscarPorId(Long id) {
        return jpa.findById(id).map(CuentaMapper::aDominio);
    }
    @Override
    public List<Cuenta> listarTodos() {
        return jpa.findAll().stream().map(CuentaMapper::aDominio).toList();
    }
    @Override
    public void eliminar(Cuenta c) {
        jpa.deleteById(c.getId());
    }
    @Override
    public List<Cuenta> listarPorMesa(Mesa mesa) {
        EntidadMesa em = jpaMesa.findById(mesa.getId())
                .orElseThrow(() -> new IllegalStateException("Mesa no encontrada"));
        return jpa.findByMesa(em).stream().map(CuentaMapper::aDominio).toList();
    }
    @Override
    public List<Cuenta> listarAbiertasPorMesa(Mesa mesa) {
        EntidadMesa em = jpaMesa.findById(mesa.getId())
                .orElseThrow(() -> new IllegalStateException("Mesa no encontrada"));
        return jpa.findByMesaAndEstado(em, EstadoCuenta.ABIERTA).stream().map(CuentaMapper::aDominio).toList();
    }
}
