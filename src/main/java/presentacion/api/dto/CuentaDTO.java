package presentacion.api.dto;
import dominio.modelo.Cuenta;
import dominio.modelo.EstadoCuenta;
import java.math.BigDecimal;
import java.time.LocalDateTime;
/**
 *
 * @author inici4rsesi0n
 */
public record CuentaDTO(
        Long id,
        Long mesaId,
        String numeroMesa,
        EstadoCuenta estado,
        BigDecimal total,
        LocalDateTime fechaApertura
){
    public static CuentaDTO desde(Cuenta cuenta){
        return new CuentaDTO(cuenta.getId(), cuenta.getMesa().getId(),
                cuenta.getMesa().getNumero(), cuenta.getEstado(),
                cuenta.calcularTotal().valor(), cuenta.getFechaApertura());
    }
}
