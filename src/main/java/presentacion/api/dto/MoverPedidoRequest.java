package presentacion.api.dto;
import jakarta.validation.constraints.NotNull;
/**
 *
 * @author inici4rsesi0n
 */
public record MoverPedidoRequest(
    @NotNull(message = "El ID de la nueva mesa no puede ser nulo") Long nuevaMesaId
) {}
