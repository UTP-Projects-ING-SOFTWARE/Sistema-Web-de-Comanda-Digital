package presentacion.api.dto;
import jakarta.validation.constraints.NotNull;
/**
 *
 * @author inici4rsesi0n
 */
public record IniciarPedidoRequest(
        @NotNull(message = "El ID de cuenta no puede ser nulo") Long cuentaId
){}
