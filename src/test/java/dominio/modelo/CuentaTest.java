package dominio.modelo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
/**
 *
 * @author inici4rsesi0n
 */
class CuentaTest{
    private Mesa mesa;
    private Mesero mesero;
    private Cuenta cuenta;
    private Pedido pedido1;
    private Pedido pedido2;
    @BeforeEach
    void setup(){
        mesa=new Mesa("M1", "Salón");
        mesero=new Mesero("juan", "hashfake123456", "12345678", "Juan", "Pérez");
        cuenta=new Cuenta(mesa);
        pedido1=new Pedido(cuenta, mesero);
        pedido2=new Pedido(cuenta, mesero);
    }
    @Test
    void constructorRechazaMesaNula(){
        assertThatThrownBy(()->new Cuenta(null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Mesa");
    }
    @Test
    void cuentaNuevaEstaAbierta(){
        assertThat(cuenta.getEstado()).isEqualTo(EstadoCuenta.ABIERTA);
        assertThat(cuenta.getPedidos()).isEmpty();
        assertThat(cuenta.calcularTotal().esCero()).isTrue();
    }
    @Test
    void agregarPedidoFunciona(){
        cuenta.agregarPedido(pedido1);
        assertThat(cuenta.getPedidos()).hasSize(1);
    }
    @Test
    void calcularTotalSumaPedidos(){
        pedido1.agregarItem(new Producto("Ceviche", Monto.de("25.50"), CategoriaProducto.COCINA), 2);
        pedido2.agregarItem(new Producto("Chicha", Monto.de("8.00"), CategoriaProducto.BARRA), 1);
        cuenta.agregarPedido(pedido1);
        cuenta.agregarPedido(pedido2);
        assertThat(cuenta.calcularTotal().valor()).isEqualByComparingTo("59.00");
    }
    @Test
    void calcularTotalIgnoraCancelados(){
        pedido1.agregarItem(new Producto("Ceviche", Monto.de("25.50"), CategoriaProducto.COCINA), 1);
        pedido2.agregarItem(new Producto("Chicha", Monto.de("8.00"), CategoriaProducto.BARRA), 1);
        pedido2.cancelar();
        cuenta.agregarPedido(pedido1);
        cuenta.agregarPedido(pedido2);
        assertThat(cuenta.calcularTotal().valor()).isEqualByComparingTo("25.50");
    }
    @Test
    void cerrarCuentaSinPedidosActivosFunciona(){
        pedido1.agregarItem(new Producto("Ceviche", Monto.de("25.50"), CategoriaProducto.COCINA), 1);
        pedido1.enviar();
        pedido1.marcarEnPreparacion(CategoriaProducto.COCINA);
        pedido1.marcarListo(CategoriaProducto.COCINA);
        pedido1.marcarEntregado();
        pedido1.marcarPagado();
        cuenta.agregarPedido(pedido1);
        cuenta.cerrar();
        assertThat(cuenta.getEstado()).isEqualTo(EstadoCuenta.PAGADA);
    }
    @Test
    void cerrarCuentaConPedidosActivosFalla(){
        pedido1.agregarItem(new Producto("Ceviche", Monto.de("25.50"), CategoriaProducto.COCINA), 1);
        cuenta.agregarPedido(pedido1);
        assertThatThrownBy(cuenta::cerrar)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Todos los pedidos deben estar pagados o cancelados");
    }
    @Test
    void cerrarCuentaYaPagadaFalla(){
        cuenta.agregarPedido(pedido1);
        pedido1.cancelar();
        cuenta.cerrar();
        assertThatThrownBy(cuenta::cerrar)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ya está pagada");
    }
    @Test
    void agregarPedidoACuentaPagadaFalla(){
        cuenta.agregarPedido(pedido1);
        pedido1.cancelar();
        cuenta.cerrar();
        assertThatThrownBy(()->cuenta.agregarPedido(pedido2))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("cuenta pagada");
    }
}
