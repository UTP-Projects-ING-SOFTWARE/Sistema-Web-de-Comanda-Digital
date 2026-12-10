import { httpClient } from '../services/httpClient.js';
import { pedidoService } from '../services/pedidoService.js';
import { icons, alertIcons, texto, soles, hora, setTitle, getContent, showToast, showModal, closeModal, badgeEstado } from '../ui.js';

let vistaActual = '';
let cuentaActual = null;
let pedidoActual = null;
let categoriaComanda = 'COCINA';
let productosComanda = [];
let esPedidoNuevo = false;
let mesaAbiertaId = null;
let mesaAbiertaNumero = null;

export function recargarVistaMesero() {
  if (vistaActual === 'mesas') loadMeseroMesasView();
}

export async function verMesaActual() {
  if (mesaAbiertaId) {
    verMesa(mesaAbiertaId, mesaAbiertaNumero);
  }
}

async function obtenerTodasLasMesas() {
  const libres = await httpClient.get('/api/mesero/mesas/libres');
  const ocupadas = await httpClient.get('/api/mesero/mesas/ocupadas');
  return { libres, ocupadas };
}

function tarjetaMesa(m, tieneListos = false) {
  const libre = m.estado === 'LIBRE';
  const alertaClass = tieneListos ? 'mesa-alerta' : '';
  const iconoAlerta = tieneListos ? `<div class="mesa-alerta-icon">${alertIcons.bell}</div>` : '';
  return `
    <div class="mesa-card ${libre ? 'libre' : 'ocupada'} mesa-clickable ${alertaClass}" onclick="${libre ? 'ocuparMesa' : 'verMesa'}(${m.id}, '${texto(m.numero)}')">
      ${iconoAlerta}
      <div class="mesa-info">
        <div class="mesa-numero">${texto(m.numero)}</div>
        <div class="mesa-zona">${texto(m.zonaNombre)}</div>
        <div class="mesa-estado">${libre ? 'LIBRE' : 'OCUPADA'}</div>
      </div>
      <div class="mesa-hint">${libre ? 'Abrir Cuenta' : 'Ver Cuentas'}</div>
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
    for (const m of mesas.ocupadas) {
      const cuentas = await pedidoService.listarCuentasPorMesa(m.id);
      let tieneListos = false;
      for (const c of cuentas) {
        if (c.estado === 'ABIERTA') {
          const pedidos = await pedidoService.listarPedidosPorCuenta(c.id);
          if (pedidos.some(p => p.estado === 'LISTO')) tieneListos = true;
        }
      }
      ocupadasHTML += tarjetaMesa(m, tieneListos);
    }
    if (!libresHTML) libresHTML = '<p class="empty-state">No hay mesas libres.</p>';
    if (!ocupadasHTML) ocupadasHTML = '<p class="empty-state">No hay mesas ocupadas.</p>';
    content.innerHTML = `
      <div class="map-header-container">
        <div class="map-title-group">
          <h1>Salón</h1>
          <p>Toca una mesa libre para abrir una cuenta o una ocupada para gestionarla.</p>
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

window.ocuparMesa = async function(mesaId) {
  try {
    await pedidoService.abrirCuenta(mesaId);
    loadMeseroMesasView();
    showToast('Cuenta abierta correctamente', 'success');
  } catch (error) {
    showToast('Error al abrir cuenta: ' + error.message, 'error');
  }
};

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

window.verMesa = async function (mesaId, numeroMesa) {
  try {
    const cuentas = await pedidoService.listarCuentasPorMesa(mesaId);
    let cuentasValidas = cuentas.filter(c => c.estado === 'ABIERTA');

    if (cuentasValidas.length === 0) {
      mesaAbiertaId = null;
      mesaAbiertaNumero = null;
      closeModal();
      loadMeseroMesasView();
      return;
    }

    mesaAbiertaId = mesaId;
    mesaAbiertaNumero = numeroMesa;

    let contenido = '<div class="cuentas-grid">';
    let totalMesa = 0;

    for (let i = 0; i < cuentasValidas.length; i++) {
      const c = cuentasValidas[i];
      totalMesa += Number(c.total);
      contenido += `
        <div class="cuenta-card" onclick="verCuenta(${c.id}, ${mesaId}, '${numeroMesa}')">
          <div class="cuenta-header">
            <div>
              <h4>Cuenta ${i + 1}</h4>
              <span class="cuenta-hora">${hora(c.fechaApertura)}</span>
            </div>
            ${badgeEstado(c.estado)}
          </div>
          <div class="cuenta-footer">
            <div class="cuenta-total">${soles(c.total)}</div>
            <span class="cuenta-hint">Toca para ver/editar</span>
          </div>
        </div>
      `;
    }
    contenido += '</div>';

    let botonesFooter = `<button class="btn-modal cancel" onclick="cerrarModalYLimpiar()">Cerrar</button>`;
    botonesFooter += `<button class="btn-modal confirm" onclick="cobrarMesaCompleta(${mesaId}, '${numeroMesa}', ${totalMesa}, ${cuentasValidas.length})">Cobrar Todo (${soles(totalMesa)})</button>`;
    botonesFooter += `<button class="btn-modal primary" onclick="abrirNuevaCuenta(${mesaId}, '${numeroMesa}')">+ Nueva Cuenta</button>`;

    abrirModalGrande(`Mesa ${texto(numeroMesa)}`, contenido, botonesFooter);
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.cerrarModalYLimpiar = function() {
  mesaAbiertaId = null;
  mesaAbiertaNumero = null;
  closeModal();
};

window.abrirNuevaCuenta = async function(mesaId, numeroMesa) {
  try {
    await pedidoService.abrirCuenta(mesaId);
    showToast('Nueva cuenta abierta', 'success');
    verMesa(mesaId, numeroMesa);
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.verCuenta = async function(cuentaId, mesaId, numeroMesa) {
  try {
    const cuentas = await pedidoService.listarCuentasPorMesa(mesaId);
    cuentaActual = cuentas.find(c => c.id === cuentaId);
    if (!cuentaActual) throw new Error("Cuenta no encontrada");
    const pedidos = await pedidoService.listarPedidosPorCuenta(cuentaId);
    renderCuenta(cuentaId, mesaId, numeroMesa, pedidos);
  } catch (error) {
    showToast(error.message, 'error');
  }
};

async function renderCuenta(cuentaId, mesaId, numeroMesa, pedidos) {
  const pedidosActivos = pedidos.filter(p => p.estado !== 'CANCELADO');
  let totalCuenta = 0;
  let pedidosHTML = '';

  if (pedidosActivos.length === 0) {
    pedidosHTML = '<p class="empty-state">Esta cuenta no tiene pedidos activos.</p>';
  } else {
    for (let i = 0; i < pedidosActivos.length; i++) {
      const p = pedidosActivos[i];
      totalCuenta += Number(p.total);
      let itemsHTML = '';
      for (const item of p.items) {
        itemsHTML += `
          <div class="pedido-item-row">
            <div>
              <span class="pedido-item-qty">${item.cantidad}x</span>
              <span>${texto(item.nombreProducto)}</span>
            </div>
            <div class="pedido-item-subtotal">${soles(item.subtotal)}</div>
          </div>
        `;
      }

      let botones = '';
      if (p.estado === 'CREADO' || p.estado === 'ENVIADO') {
        botones = `
          <button class="btn-order-action warning" onclick="editarPedido(${p.id}, ${cuentaId}, ${mesaId}, '${numeroMesa}')">${icons.edit} Editar</button>
          <button class="btn-order-action danger" onclick="cancelarPedido(${p.id}, ${cuentaId}, ${mesaId}, '${numeroMesa}')">${icons.delete} Cancelar</button>
        `;
      } else if (p.estado === 'EN_PREPARACION') {
        botones = `<span class="badge-preparacion">En preparación...</span>`;
      } else if (p.estado === 'LISTO') {
        botones = `<button class="btn-order-action success" onclick="entregarPedido(${p.id}, ${cuentaId}, ${mesaId}, '${numeroMesa}')">${icons.check} Entregar</button>`;
      } else if (p.estado === 'ENTREGADO') {
        botones = `<span class="badge-preparacion" style="color:var(--success);">Listo para cobrar</span>`;
      }

      pedidosHTML += `
        <div class="pedido-card">
          <div class="pedido-card-header">
            <div>
              <h4 class="pedido-card-title">Pedido #${p.id} ${badgeEstado(p.estado)}</h4>
              <span class="pedido-card-time">${hora(p.fechaCreacion)}</span>
            </div>
          </div>
          <div class="pedido-card-body">
            ${itemsHTML}
          </div>
          <div class="pedido-card-footer">
            <div class="pedido-card-total">Total: ${soles(p.total)}</div>
            <div class="pedido-card-actions">
              ${botones}
            </div>
          </div>
        </div>
      `;
    }
  }

  let contenido = `
    <div class="account-summary">
      <div class="account-summary-label">Total de la Cuenta</div>
      <div class="account-summary-total">${soles(totalCuenta)}</div>
    </div>
    ${pedidosHTML}
  `;

  let botonesFooter = `<button class="btn-modal cancel" onclick="verMesa(${mesaId}, '${numeroMesa}')">Volver a Cuentas</button>`;
  const todosEntregados = pedidosActivos.length > 0 && pedidosActivos.every(p => p.estado === 'ENTREGADO');
  if (todosEntregados) {
    botonesFooter += `<button class="btn-modal confirm" onclick="cobrarCuentaIndividual(${cuentaId}, ${mesaId}, '${numeroMesa}', ${totalCuenta})">Cobrar Cuenta (${soles(totalCuenta)})</button>`;
  } else {
    botonesFooter += `<button class="btn-modal primary" onclick="nuevoPedidoEnCuenta(${cuentaId}, ${mesaId}, '${numeroMesa}')">+ Nuevo Pedido</button>`;
  }

  abrirModalGrande(`Cuenta #${cuentaId} · Mesa ${texto(numeroMesa)}`, contenido, botonesFooter);
}

window.cobrarCuentaIndividual = function(cuentaId, mesaId, numeroMesa, total) {
  showModal('Cobrar Cuenta', `
    <p style="color: var(--text-muted); margin-bottom: 0.5rem;">Mesa ${texto(numeroMesa)} · Cuenta #${cuentaId}</p>
    <div class="cobro-total">${soles(total)}</div>
    <div class="pago-opciones">
      <label class="pago-opcion"><input type="radio" name="tipo-pago" value="EFECTIVO" checked> Efectivo</label>
      <label class="pago-opcion"><input type="radio" name="tipo-pago" value="TARJETA"> Tarjeta</label>
    </div>
  `, 'Registrar Pago', async () => {
    const tipo = document.querySelector('input[name="tipo-pago"]:checked').value;
    try {
      mesaAbiertaId = null;
      mesaAbiertaNumero = null;
      
      await pedidoService.pagarCuenta(cuentaId, tipo);
      showToast(`Cuenta cobrada exitosamente`, 'success');
      
      const cuentasRestantes = await pedidoService.listarCuentasPorMesa(mesaId);
      const abiertas = cuentasRestantes.filter(c => c.estado === 'ABIERTA');
      
      if (abiertas.length > 0) {
        verMesa(mesaId, numeroMesa);
      } else {
        closeModal();
        loadMeseroMesasView();
      }
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
};

window.nuevoPedidoEnCuenta = async function(cuentaId, mesaId, numeroMesa) {
  try {
    pedidoActual = await pedidoService.crearPedido(cuentaId);
    esPedidoNuevo = true;
    categoriaComanda = 'COCINA';
    await cargarProductosComanda();
    renderComanda(mesaId, numeroMesa);
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.editarPedido = async function(pedidoId, cuentaId, mesaId, numeroMesa) {
  try {
    pedidoActual = await pedidoService.obtener(pedidoId);
    esPedidoNuevo = false;
    categoriaComanda = 'COCINA';
    await cargarProductosComanda();
    renderComanda(mesaId, numeroMesa);
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.cancelarPedido = function(pedidoId, cuentaId, mesaId, numeroMesa) {
  showModal('Cancelar Pedido', `
    <p style="color: var(--text-main); text-align: center;">¿Cancelar el <strong>Pedido #${pedidoId}</strong>?</p>
    <p style="color: var(--danger); font-size: 0.85rem; text-align: center; margin-top: 0.5rem;">Los productos agregados se perderán.</p>
  `, 'Sí, Cancelar', async () => {
    try {
      await pedidoService.cancelar(pedidoId);
      showToast(`Pedido #${pedidoId} cancelado`, 'success');
      verCuenta(cuentaId, mesaId, numeroMesa);
    } catch (error) { showToast(error.message, 'error'); }
  }, true);
};

async function cargarProductosComanda() {
  const lista = await httpClient.get(`/api/mesero/productos?categoria=${categoriaComanda}`);
  productosComanda = lista.filter(p => p.disponible);
}

function renderComanda(mesaId, numeroMesa) {
  const bloqueada = pedidoActual.estado === 'EN_PREPARACION' || pedidoActual.estado === 'LISTO' || pedidoActual.estado === 'ENTREGADO';

  let productosHTML = '';
  for (const p of productosComanda) {
    productosHTML += `
      <div class="producto-item ${bloqueada ? 'disabled' : ''}" onclick="${bloqueada ? '' : `agregarItemComanda(${p.id}, ${mesaId}, '${numeroMesa}')`}">
        <span>${texto(p.nombre)}</span>
        <span class="producto-precio">${soles(p.precio)} ${bloqueada ? '' : icons.add}</span>
      </div>
    `;
  }
  if (!productosHTML) productosHTML = '<p class="empty-state">No hay productos disponibles.</p>';

  let carritoHTML = '';
  for (const item of pedidoActual.items) {
    carritoHTML += `
      <div class="carrito-item">
        <div>
          <strong>${item.cantidad} x</strong> ${texto(item.nombreProducto)}
          <div class="carrito-sub">${soles(item.subtotal)}</div>
        </div>
        ${bloqueada ? '' : `<button class="btn-icon-small delete" onclick="quitarItemComanda(${item.productoId}, ${mesaId}, '${numeroMesa}')">${icons.delete}</button>`}
      </div>
    `;
  }
  if (!carritoHTML) carritoHTML = '<p class="empty-state">Agrega productos de la carta.</p>';

  let avisoPreparacion = bloqueada ? `<div class="badge-preparacion" style="margin-bottom:1rem;">⚠️ Este pedido ya está en preparación. No se puede editar.</div>` : '';

  let botonesFooter = '';
  if (bloqueada) {
    botonesFooter = `<button class="btn-modal cancel" onclick="verCuenta(${pedidoActual.cuentaId}, ${mesaId}, '${numeroMesa}')">Volver a la Cuenta</button>`;
  } else {
    botonesFooter = `
      <button class="btn-modal cancel" onclick="cancelarEdicionPedido(${pedidoActual.id}, ${pedidoActual.cuentaId}, ${mesaId}, '${numeroMesa}')">Volver a la Cuenta</button>
      <button class="btn-modal confirm" onclick="enviarComanda(${pedidoActual.id}, ${pedidoActual.cuentaId}, ${mesaId}, '${numeroMesa}')">Guardar y Enviar</button>
    `;
  }

  abrirModalGrande(`Pedido #${pedidoActual.id} · Mesa ${texto(numeroMesa)}`, `
    ${avisoPreparacion}
    <div class="comanda-layout">
      <div class="comanda-carta">
        <div class="tabs">
          <button class="tab ${categoriaComanda === 'COCINA' ? 'active' : ''}" onclick="cambiarCategoriaComanda('COCINA', ${mesaId}, '${numeroMesa}')">${icons.fire} Cocina</button>
          <button class="tab ${categoriaComanda === 'BARRA' ? 'active' : ''}" onclick="cambiarCategoriaComanda('BARRA', ${mesaId}, '${numeroMesa}')">${icons.glass} Barra</button>
        </div>
        <div class="producto-lista">${productosHTML}</div>
      </div>
      <div class="comanda-carrito">
        <h4>Resumen del Pedido</h4>
        <div class="carrito-lista">${carritoHTML}</div>
        <div class="carrito-total"><span>Total</span><span>${soles(pedidoActual.total)}</span></div>
      </div>
    </div>
  `, botonesFooter);
}

window.cancelarEdicionPedido = async function(pedidoId, cuentaId, mesaId, numeroMesa) {
  if (esPedidoNuevo && pedidoActual.items.length === 0) {
    try {
      await pedidoService.cancelar(pedidoId);
      showToast('Pedido vacío descartado.', 'info');
    } catch (e) {}
  }
  verCuenta(cuentaId, mesaId, numeroMesa);
};

window.cambiarCategoriaComanda = async function (categoria, mesaId, numeroMesa) {
  categoriaComanda = categoria;
  try {
    await cargarProductosComanda();
    renderComanda(mesaId, numeroMesa);
  } catch (error) { showToast(error.message, 'error'); }
};

window.agregarItemComanda = async function (productoId, mesaId, numeroMesa) {
  try {
    pedidoActual = await pedidoService.agregarItem(pedidoActual.id, productoId, 1);
    renderComanda(mesaId, numeroMesa);
  } catch (error) { showToast(error.message, 'error'); }
};

window.quitarItemComanda = async function (productoId, mesaId, numeroMesa) {
  try {
    pedidoActual = await pedidoService.eliminarItem(pedidoActual.id, productoId);
    renderComanda(mesaId, numeroMesa);
  } catch (error) { showToast(error.message, 'error'); }
};

window.enviarComanda = async function (pedidoId, cuentaId, mesaId, numeroMesa) {
  try {
    if (pedidoActual.items.length === 0) {
      await pedidoService.cancelar(pedidoId);
      showToast('Pedido vacío descartado.', 'info');
      verCuenta(cuentaId, mesaId, numeroMesa);
      return;
    }
    await pedidoService.enviar(pedidoId);
    showToast(`Pedido #${pedidoId} enviado a preparación`, 'success');
    verCuenta(cuentaId, mesaId, numeroMesa);
  } catch (error) { showToast(error.message, 'error'); }
};

window.entregarPedido = async function(pedidoId, cuentaId, mesaId, numeroMesa) {
  try {
    await pedidoService.entregar(pedidoId);
    showToast(`Pedido #${pedidoId} entregado`, 'success');
    verCuenta(cuentaId, mesaId, numeroMesa);
  } catch (error) { showToast(error.message, 'error'); }
};

window.cobrarMesaCompleta = async function(mesaId, numeroMesa, total, cantidadCuentas) {
  showModal('Cobrar Mesa Completa', `
    <p style="color: var(--text-muted); margin-bottom: 0.5rem;">Mesa ${texto(numeroMesa)} · ${cantidadCuentas} cuentas</p>
    <div class="cobro-total">${soles(total)}</div>
    <div class="pago-opciones">
      <label class="pago-opcion"><input type="radio" name="tipo-pago" value="EFECTIVO" checked> Efectivo</label>
      <label class="pago-opcion"><input type="radio" name="tipo-pago" value="TARJETA"> Tarjeta</label>
    </div>
  `, 'Registrar Pago Total', async () => {
    const tipo = document.querySelector('input[name="tipo-pago"]:checked').value;
    try {
      mesaAbiertaId = null;
      mesaAbiertaNumero = null;

      const cuentas = await pedidoService.listarCuentasPorMesa(mesaId);
      const cuentasAbiertas = cuentas.filter(c => c.estado === 'ABIERTA');
      for (const c of cuentasAbiertas) {
        await pedidoService.pagarCuenta(c.id, tipo);
      }
      showToast(`Mesa ${numeroMesa} cobrada y liberada completamente`, 'success');
      closeModal();
      loadMeseroMesasView();
    } catch (error) {
      showToast('Error al cobrar mesa: ' + error.message, 'error');
    }
  });
};
