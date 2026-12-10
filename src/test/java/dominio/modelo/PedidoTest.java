package dominio.modelo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
/**
 *
 * @author inici4rsesi0n
 */
class PedidoTest{
    private Mesa mesa;
    private Cuenta cuenta;
    private Mesero mesero;
    private Producto ceviche;
    private Producto chicha;
    private Pedido pedido;
    @BeforeEach
    void setup(){
        mesa=new Mesa("M1", "Salón");
        cuenta=new Cuenta(mesa);
        mesero=new Mesero("juan", "hashfake123456", "12345678", "Juan", "Pérez");
        ceviche=new Producto("Ceviche", Monto.de("25.50"), CategoriaProducto.COCINA);
        chicha=new Producto("Chicha", Monto.de("8.00"), CategoriaProducto.BARRA);
        pedido=new Pedido(cuenta, mesero);
    }
    @Test
    void constructorRechazaCuentaNula(){
        assertThatThrownBy(()->new Pedido(null, mesero))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Cuenta");
    }
    @Test
    void constructorRechazaMeseroNulo(){
        assertThatThrownBy(()->new Pedido(cuenta, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Mesero");
    }
    @Test
    void pedidoNuevoEstaEnCreado(){
        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.CREADO);
        assertThat(pedido.getTotal().esCero()).isTrue();
        assertThat(pedido.cantidadItems()).isZero();
    }
    @Test
    void agregarItemRecalculaTotal(){
        pedido.agregarItem(ceviche, 2);
        assertThat(pedido.getTotal().valor()).isEqualByComparingTo("51.00");
        assertThat(pedido.cantidadItems()).isEqualTo(1);
    }
    @Test
    void agregarMismoItemSumaCantidad(){
        pedido.agregarItem(ceviche, 1);
        pedido.agregarItem(ceviche, 2);
        assertThat(pedido.cantidadItems()).isEqualTo(1);
        assertThat(pedido.getItems().get(0).getCantidad()).isEqualTo(3);
        assertThat(pedido.getTotal().valor()).isEqualByComparingTo("76.50");
    }
    @Test
    void agregarVariosItemsSumaTotales(){
        pedido.agregarItem(ceviche, 1);
        pedido.agregarItem(chicha, 2);
        assertThat(pedido.cantidadItems()).isEqualTo(2);
        assertThat(pedido.getTotal().valor()).isEqualByComparingTo("41.50");
    }
    @Test
    void eliminarItemRecalculaTotal(){
        pedido.agregarItem(ceviche, 2);
        pedido.eliminarItem(ceviche);
        assertThat(pedido.cantidadItems()).isZero();
        assertThat(pedido.getTotal().esCero()).isTrue();
    }
    @Test
    void eliminarItemInexistenteFalla(){
        assertThatThrownBy(()->pedido.eliminarItem(ceviche))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("no está en el pedido");
    }
    @Test
    void enviarSinItemsFalla(){
        assertThatThrownBy(pedido::enviar)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("sin ítems");
    }
    @Test
    void enviarConItemsFunciona(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.ENVIADO);
    }
    @Test
    void agregarItemDespuesDeEnviadoFunciona(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        pedido.agregarItem(chicha, 1);
        assertThat(pedido.cantidadItems()).isEqualTo(2);
    }
    @Test
    void eliminarItemDespuesDeEnviadoFunciona(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        pedido.eliminarItem(ceviche);
        assertThat(pedido.cantidadItems()).isZero();
    }
    @Test
    void agregarItemDespuesDeEnPreparacionFalla(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        pedido.marcarEnPreparacion(CategoriaProducto.COCINA);
        assertThatThrownBy(()->pedido.agregarItem(chicha, 1))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("CREADO o ENVIADO");
    }
    @Test
    void eliminarItemDespuesDeEnPreparacionFalla(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        pedido.marcarEnPreparacion(CategoriaProducto.COCINA);
        assertThatThrownBy(()->pedido.eliminarItem(ceviche))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("CREADO o ENVIADO");
    }
    @Test
    void marcarEnPreparacionSinEnviadoFalla(){
        pedido.agregarItem(ceviche, 1);
        assertThatThrownBy(()->pedido.marcarEnPreparacion(CategoriaProducto.COCINA))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("El pedido debe estar ENVIADO o EN_PREPARACION para iniciar preparación");
    }
    @Test
    void flujoCompletoHastaPagado(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        pedido.marcarEnPreparacion(CategoriaProducto.COCINA);
        pedido.marcarListo(CategoriaProducto.COCINA);
        pedido.marcarEntregado();
        pedido.marcarPagado();
        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.PAGADO);
    }
    @Test
    void marcarListoSinPreparacionFalla(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        assertThatThrownBy(()->pedido.marcarListo(CategoriaProducto.COCINA))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("No hay ítems en preparación");
    }
    @Test
    void marcarEntregadoSinListoFalla(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        pedido.marcarEnPreparacion(CategoriaProducto.COCINA);
        assertThatThrownBy(pedido::marcarEntregado)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("LISTO");
    }
    @Test
    void marcarPagadoSinEntregadoFalla(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        pedido.marcarEnPreparacion(CategoriaProducto.COCINA);
        pedido.marcarListo(CategoriaProducto.COCINA);
        assertThatThrownBy(pedido::marcarPagado)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ENTREGADO");
    }
    @Test
    void cancelarDesdeCreadoFunciona(){
        pedido.agregarItem(ceviche, 1);
        pedido.cancelar();
        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.CANCELADO);
    }
    @Test
    void cancelarDesdeEnviadoFunciona(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        pedido.cancelar();
        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.CANCELADO);
    }
    @Test
    void cancelarDesdePagadoFalla(){
        pedido.agregarItem(ceviche, 1);
        pedido.enviar();
        pedido.marcarEnPreparacion(CategoriaProducto.COCINA);
        pedido.marcarListo(CategoriaProducto.COCINA);
        pedido.marcarEntregado();
        pedido.marcarPagado();
        assertThatThrownBy(pedido::cancelar)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("pagado");
    }
    @Test
    void getItemsEsInmutable(){
        pedido.agregarItem(ceviche, 1);
        assertThatThrownBy(()->pedido.getItems().add(null))
                .isInstanceOf(UnsupportedOperationException.class);
    }
}
