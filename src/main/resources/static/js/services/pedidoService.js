import { httpClient } from './httpClient.js';

export const pedidoService = {
  abrirCuenta: (mesaId) => httpClient.post('/api/mesero/cuentas', { mesaId }),
  listarCuentasPorMesa: (mesaId) => httpClient.get(`/api/mesero/cuentas?mesaId=${mesaId}`),
  listarPedidosPorCuenta: (cuentaId) => httpClient.get(`/api/mesero/cuentas/${cuentaId}/pedidos`),
  pagarCuenta: (cuentaId, tipo) => httpClient.post(`/api/mesero/cuentas/${cuentaId}/pagar`, { tipo }),
  crearPedido: (cuentaId) => httpClient.post('/api/mesero/pedidos', { cuentaId }),
  obtener: (id) => httpClient.get(`/api/mesero/pedidos/${id}`),
  agregarItem: (pedidoId, productoId, cantidad) => httpClient.post(`/api/mesero/pedidos/${pedidoId}/items`, { productoId, cantidad }),
  eliminarItem: (pedidoId, productoId) => httpClient.delete(`/api/mesero/pedidos/${pedidoId}/items/${productoId}`),
  enviar: (pedidoId) => httpClient.post(`/api/mesero/pedidos/${pedidoId}/enviar`),
  entregar: (pedidoId) => httpClient.post(`/api/mesero/pedidos/${pedidoId}/entregar`),
  cancelar: (pedidoId) => httpClient.post(`/api/mesero/pedidos/${pedidoId}/cancelar`)
};
