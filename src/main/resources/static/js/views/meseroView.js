import { httpClient } from '../services/httpClient.js';
import { icons, texto, soles, hora, setTitle, getContent, showToast, showModal, closeModal, badgeEstado } from '../ui.js';

let vistaActual = '';
let comanda = null;
let categoriaComanda = 'COCINA';
let productosComanda = [];

export function getVistaMesero() {
  return vistaActual;
}

export function recargarVistaMesero() {
  if (vistaActual === 'mesas') loadMeseroMesasView();
  if (vistaActual === 'pedidos') loadPedidosAbiertosView();
  if (vistaActual === 'cobro') loadCobroView();
}

async function obtenerTodasLasMesas() {
  const libres = await httpClient.get('/api/mesero/mesas/libres');
  const ocupadas = await httpClient.get('/api/mesero/mesas/ocupadas');
  return { libres, ocupadas };
}

async function obtenerPedidosActivos() {
  const mesas = await obtenerTodasLasMesas();
  const todas = mesas.ocupadas.concat(mesas.libres);
  const pedidos = [];
  for (const mesa of todas) {
    const lista = await httpClient.get(`/api/mesero/pedidos?mesaId=${mesa.id}`);
    for (const p of lista) pedidos.push(p);
  }
  pedidos.sort((a, b) => a.id - b.id);
  return pedidos;
}

function tarjetaMesa(m) {
  const libre = m.estado === 'LIBRE';
  return `
    <div class="mesa-card ${libre ? 'libre' : 'ocupada'} mesa-clickable" onclick="${libre ? 'abrirComanda' : 'verMesa'}(${m.id}, '${texto(m.numero)}')">
      <div class="mesa-info">
        <div class="mesa-numero">${texto(m.numero)}</div>
        <div class="mesa-zona">${texto(m.zonaNombre)}</div>
        <div class="mesa-estado">${libre ? 'LIBRE' : 'OCUPADA'}</div>
      </div>
      <div class="mesa-hint">${libre ? 'Tomar pedido' : 'Ver pedidos'}</div>
    </div>
  `;
}

export async function loadMeseroMesasView() {
  vistaActual = 'mesas';
  setTitle('Mesas y Comandas');
  const content = getContent();
  content.innerHTML = '<p style="color: var(--text-muted)">Cargando mesas...</p>';
  try {
    const mesas = await obtenerTodasLasMesas();
    let libresHTML = '';
    for (const m of mesas.libres) libresHTML += tarjetaMesa(m);
    let ocupadasHTML = '';
    for (const m of mesas.ocupadas) ocupadasHTML += tarjetaMesa(m);
    if (!libresHTML) libresHTML = '<p class="empty-state">No hay mesas libres.</p>';
    if (!ocupadasHTML) ocupadasHTML = '<p class="empty-state">No hay mesas ocupadas.</p>';
    content.innerHTML = `
      <div class="map-header-container">
        <div class="map-title-group">
          <h1>Salón</h1>
          <p>Toca una mesa libre para tomar un pedido o una ocupada para ver su consumo.</p>
        </div>
      </div>
      <div class="category-section">
        <div class="category-header"><h2 class="category-title">Mesas Ocupadas <span class="category-badge">${mesas.ocupadas.length}</span></h2></div>
        <div class="mesas-grid">${ocupadasHTML}</div>
      </div>
      <div class="category-section">
        <div class="category-header"><h2 class="category-title">Mesas Libres <span class="category-badge">${mesas.libres.length}</span></h2></div>
        <div class="mesas-grid">${libresHTML}</div>
      </div>
    `;
  } catch (error) {
    showToast('Error al cargar mesas: ' + error.message, 'error');
    content.innerHTML = '<div class="empty-state" style="color: var(--danger)">Error de conexión.</div>';
  }
}

function abrirModalGrande(titulo, cuerpo, botones) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.innerHTML = `
    <div class="modal-overlay active" id="modal-overlay">
      <div class="modal-box modal-large">
        <h3 class="modal-title">${titulo}</h3>
        <div class="modal-body">${cuerpo}</div>
        <div class="modal-footer">${botones}</div>
      </div>
    </div>
  `;
}

window.abrirComanda = async function (mesaId, numeroMesa) {
  try {
    comanda = await httpClient.post('/api/mesero/pedidos', { mesaId });
    categoriaComanda = 'COCINA';
    await cargarProductosComanda();
    renderComanda();
  } catch (error) {
    showToast('No se pudo iniciar el pedido: ' + error.message, 'error');
  }
};

async function cargarProductosComanda() {
  const lista = await httpClient.get(`/api/mesero/productos?categoria=${categoriaComanda}`);
  productosComanda = [];
  for (const p of lista) {
    if (p.disponible) productosComanda.push(p);
  }
}

function renderComanda() {
  let productosHTML = '';
  for (const p of productosComanda) {
    productosHTML += `
      <div class="producto-item" onclick="agregarAComanda(${p.id})">
        <span>${texto(p.nombre)}</span>
        <span class="producto-precio">${soles(p.precio)} ${icons.add}</span>
      </div>
    `;
  }
  if (!productosHTML) productosHTML = '<p class="empty-state">No hay productos disponibles.</p>';

  let carritoHTML = '';
  for (const item of comanda.items) {
    carritoHTML += `
      <div class="carrito-item">
        <div>
          <strong>${item.cantidad} x</strong> ${texto(item.nombreProducto)}
          <div class="carrito-sub">${soles(item.subtotal)}</div>
        </div>
        <button class="btn-icon-small delete" title="Quitar" onclick="quitarDeComanda(${item.productoId})">${icons.delete}</button>
      </div>
    `;
  }
  if (!carritoHTML) carritoHTML = '<p class="empty-state">Agrega productos de la carta.</p>';

  abrirModalGrande(`Nueva Comanda · Mesa ${texto(comanda.numeroMesa)}`, `
    <div class="comanda-layout">
      <div class="comanda-carta">
        <div class="tabs">
          <button class="tab ${categoriaComanda === 'COCINA' ? 'active' : ''}" onclick="cambiarCategoriaComanda('COCINA')">${icons.fire} Cocina</button>
          <button class="tab ${categoriaComanda === 'BARRA' ? 'active' : ''}" onclick="cambiarCategoriaComanda('BARRA')">${icons.glass} Barra</button>
        </div>
        <div class="producto-lista">${productosHTML}</div>
      </div>
      <div class="comanda-carrito">
        <h4>Pedido #${comanda.id}</h4>
        <div class="carrito-lista">${carritoHTML}</div>
        <div class="carrito-total"><span>Total</span><span>${soles(comanda.total)}</span></div>
      </div>
    </div>
  `, `
    <button class="btn-modal cancel" onclick="descartarComanda()">Descartar</button>
    <button class="btn-modal confirm" onclick="enviarComanda()">Enviar a preparación</button>
  `);
}

window.cambiarCategoriaComanda = async function (categoria) {
  categoriaComanda = categoria;
  try {
    await cargarProductosComanda();
    renderComanda();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.agregarAComanda = async function (productoId) {
  try {
    comanda = await httpClient.post(`/api/mesero/pedidos/${comanda.id}/items`, { productoId, cantidad: 1 });
    renderComanda();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.quitarDeComanda = async function (productoId) {
  try {
    comanda = await httpClient.delete(`/api/mesero/pedidos/${comanda.id}/items/${productoId}`);
    renderComanda();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.descartarComanda = async function () {
  try {
    await httpClient.post(`/api/mesero/pedidos/${comanda.id}/cancelar`);
  } catch (error) {
    showToast(error.message, 'error');
  }
  comanda = null;
  closeModal();
  recargarVistaMesero();
};

window.enviarComanda = async function () {
  if (comanda.items.length === 0) return showToast('Agrega al menos un producto.', 'error');
  try {
    await httpClient.post(`/api/mesero/pedidos/${comanda.id}/enviar`);
    showToast(`Pedido #${comanda.id} enviado a preparación`, 'success');
    comanda = null;
    closeModal();
    recargarVistaMesero();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

function botonesPedido(p) {
  let html = '';
  if (p.estado === 'LISTO') html += `<button class="btn-control edit" onclick="entregarPedido(${p.id})">Entregar</button>`;
  if (p.estado === 'ENTREGADO') html += `<button class="btn-control edit" onclick="cobrarPedido(${p.id})">${icons.cash} Cobrar</button>`;
  if (p.estado !== 'ENTREGADO') html += `<button class="btn-control delete" onclick="cancelarPedido(${p.id})">Cancelar</button>`;
  return html;
}

function resumenItems(p) {
  const partes = [];
  for (const item of p.items) partes.push(item.cantidad + ' x ' + texto(item.nombreProducto));
  return partes.join(', ');
}

window.verMesa = async function (mesaId, numeroMesa) {
  try {
    const pedidos = await httpClient.get(`/api/mesero/pedidos?mesaId=${mesaId}`);
    let lista = '';
    for (const p of pedidos) {
      lista += `
        <div class="pedido-fila">
          <div>
            <strong>Pedido #${p.id}</strong> ${badgeEstado(p.estado)}
            <div class="carrito-sub">${resumenItems(p)}</div>
          </div>
          <div class="pedido-fila-der">
            <span>${soles(p.total)}</span>
            <div class="table-actions">${botonesPedido(p)}</div>
          </div>
        </div>
      `;
    }
    if (!lista) lista = '<p class="empty-state">La mesa no tiene pedidos activos.</p>';
    let liberar = '';
    if (pedidos.length === 0) liberar = `<button class="btn-modal danger" onclick="liberarMesa(${mesaId})">Liberar mesa</button>`;
    abrirModalGrande(`Mesa ${texto(numeroMesa)}`, lista, `
      <button class="btn-modal cancel" onclick="closeModal()">Cerrar</button>
      ${liberar}
      <button class="btn-modal confirm" onclick="abrirComanda(${mesaId}, '${texto(numeroMesa)}')">Nuevo pedido</button>
    `);
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.liberarMesa = async function (mesaId) {
  try {
    await httpClient.post(`/api/mesero/mesas/${mesaId}/liberar`);
    closeModal();
    showToast('Mesa liberada', 'success');
    recargarVistaMesero();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.entregarPedido = async function (pedidoId) {
  try {
    await httpClient.post(`/api/mesero/pedidos/${pedidoId}/entregar`);
    closeModal();
    showToast(`Pedido #${pedidoId} entregado`, 'success');
    recargarVistaMesero();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.cancelarPedido = function (pedidoId) {
  showModal('Cancelar Pedido', `
    <p style="color: var(--text-main); text-align: center;">¿Cancelar el <strong>Pedido #${pedidoId}</strong>?</p>
  `, 'Sí, Cancelar', async () => {
    try {
      await httpClient.post(`/api/mesero/pedidos/${pedidoId}/cancelar`);
      closeModal();
      showToast(`Pedido #${pedidoId} cancelado`, 'success');
      recargarVistaMesero();
    } catch (error) {
      showToast(error.message, 'error');
    }
  }, true);
};

window.cobrarPedido = async function (pedidoId) {
  let pedido = null;
  try {
    pedido = await httpClient.get(`/api/mesero/pedidos/${pedidoId}`);
  } catch (error) {
    return showToast(error.message, 'error');
  }
  showModal(`Cobrar Pedido #${pedidoId}`, `
    <p style="color: var(--text-muted); margin-bottom: 0.5rem;">Mesa ${texto(pedido.numeroMesa)}</p>
    <div class="cobro-total">${soles(pedido.total)}</div>
    <div class="pago-opciones">
      <label class="pago-opcion"><input type="radio" name="tipo-pago" value="EFECTIVO" checked> Efectivo</label>
      <label class="pago-opcion"><input type="radio" name="tipo-pago" value="TARJETA"> Tarjeta</label>
    </div>
  `, 'Registrar Pago', async () => {
    const tipo = document.querySelector('input[name="tipo-pago"]:checked').value;
    try {
      await httpClient.post(`/api/mesero/pedidos/${pedidoId}/pagar`, { tipo });
      closeModal();
      showToast(`Pago registrado: ${soles(pedido.total)}`, 'success');
      const pendientes = await httpClient.get(`/api/mesero/pedidos?mesaId=${pedido.mesaId}`);
      if (pendientes.length === 0) {
        await httpClient.post(`/api/mesero/mesas/${pedido.mesaId}/liberar`);
        showToast(`Mesa ${pedido.numeroMesa} liberada`, 'success');
      }
      recargarVistaMesero();
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
};

function tablaPedidos(pedidos, vacio) {
  let filas = '';
  for (const p of pedidos) {
    filas += `
      <tr>
        <td>#${p.id}</td>
        <td>Mesa ${texto(p.numeroMesa)}</td>
        <td class="celda-items">${resumenItems(p)}</td>
        <td>${hora(p.fechaCreacion)}</td>
        <td>${soles(p.total)}</td>
        <td>${badgeEstado(p.estado)}</td>
        <td><div class="table-actions">${botonesPedido(p)}</div></td>
      </tr>
    `;
  }
  if (!filas) filas = `<tr><td colspan="7" style="text-align:center; color: var(--text-muted)">${vacio}</td></tr>`;
  return `
    <table class="data-table">
      <thead><tr><th>N°</th><th>Mesa</th><th>Detalle</th><th>Hora</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
  `;
}

export async function loadPedidosAbiertosView() {
  vistaActual = 'pedidos';
  setTitle('Mis Pedidos Abiertos');
  const content = getContent();
  content.innerHTML = '<p style="color: var(--text-muted)">Cargando pedidos...</p>';
  try {
    const pedidos = await obtenerPedidosActivos();
    let listos = 0;
    for (const p of pedidos) {
      if (p.estado === 'LISTO') listos++;
    }
    content.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Pedidos activos</div><div class="stat-value">${pedidos.length}</div></div>
        <div class="stat-card"><div class="stat-label">Listos para entregar</div><div class="stat-value">${listos}</div></div>
      </div>
      <h2 class="section-title">Pedidos en curso</h2>
      ${tablaPedidos(pedidos, 'No hay pedidos abiertos.')}
    `;
  } catch (error) {
    showToast('Error al cargar pedidos: ' + error.message, 'error');
    content.innerHTML = '<div class="empty-state" style="color: var(--danger)">Error de conexión.</div>';
  }
}

export async function loadCobroView() {
  vistaActual = 'cobro';
  setTitle('Registrar Cobro');
  const content = getContent();
  content.innerHTML = '<p style="color: var(--text-muted)">Cargando pedidos por cobrar...</p>';
  try {
    const pedidos = await obtenerPedidosActivos();
    const porCobrar = [];
    let total = 0;
    for (const p of pedidos) {
      if (p.estado === 'ENTREGADO') {
        porCobrar.push(p);
        total += Number(p.total);
      }
    }
    content.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Pedidos por cobrar</div><div class="stat-value">${porCobrar.length}</div></div>
        <div class="stat-card"><div class="stat-label">Monto pendiente</div><div class="stat-value">${soles(total)}</div></div>
      </div>
      <h2 class="section-title">Pedidos entregados</h2>
      ${tablaPedidos(porCobrar, 'No hay pedidos pendientes de cobro.')}
    `;
  } catch (error) {
    showToast('Error al cargar cobros: ' + error.message, 'error');
    content.innerHTML = '<div class="empty-state" style="color: var(--danger)">Error de conexión.</div>';
  }
}
