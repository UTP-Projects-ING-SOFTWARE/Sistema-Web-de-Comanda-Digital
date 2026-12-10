package infraestructura.persistencia.mapper;
import dominio.modelo.Cuenta;
import dominio.modelo.Monto;
import dominio.modelo.Pago;
import infraestructura.persistencia.entidad.EntidadCuenta;
import infraestructura.persistencia.entidad.EntidadPago;
/**
 *
 * @author inici4rsesi0n
 */
public class PagoMapper{
    private PagoMapper(){}
    public static Pago aDominio(EntidadPago e){
        if(e==null)
            return null;
        Cuenta cuenta=CuentaMapper.aDominio(e.getCuenta());
        return Pago.reconstruir(cuenta, new Monto(e.getMonto()),
                e.getTipo(), e.getFecha(), e.getId());
    }
    public static EntidadPago aEntidad(Pago p, EntidadCuenta cuentaManaged){
        if(p==null)
            return null;
        EntidadPago e=new EntidadPago();
        e.setId(p.getId());
        e.setCuenta(cuentaManaged);
        e.setMonto(p.getMonto().valor());
        e.setTipo(p.getTipo());
        e.setFecha(p.getFecha());
        return e;
    }
}
