package aplicacion.casosdeuso;
import dominio.excepcion.RecursoNoEncontradoException;
import dominio.modelo.Cuenta;
import dominio.modelo.Mesa;
import dominio.puerto.externo.LoggerPort;
import dominio.puerto.repositorio.RepositorioCuenta;
import dominio.puerto.repositorio.RepositorioMesa;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
/**
 *
 * @author inici4rsesi0n
 */
@Service
@Transactional
public class LiberarMesa{
    private final RepositorioMesa repositorioMesa;
    private final RepositorioCuenta repositorioCuenta;
    private final LoggerPort logger;
    public LiberarMesa(RepositorioMesa repositorioMesa,
                       RepositorioCuenta repositorioCuenta,
                       LoggerPort logger){
        this.repositorioMesa=repositorioMesa;
        this.repositorioCuenta=repositorioCuenta;
        this.logger=logger;
    }
    public void ejecutar(Long mesaId){
        if(mesaId==null)
            throw new IllegalArgumentException("ID de mesa no puede ser nulo");
        Mesa mesa=repositorioMesa.buscarPorId(mesaId)
                .orElseThrow(()->new RecursoNoEncontradoException("Mesa no encontrada"));
        List<Cuenta> cuentasAbiertas = repositorioCuenta.listarAbiertasPorMesa(mesa);
        if(!cuentasAbiertas.isEmpty())
            throw new IllegalStateException("No se puede liberar la mesa: tiene cuentas abiertas");
        mesa.liberar();
        repositorioMesa.actualizar(mesa);
        logger.info("Mesa liberada: {}", mesa);
    }
}
