import { httpClient } from '../services/httpClient.js';
import { icons, texto, hora, setTitle, getContent, showToast } from '../ui.js';

let areaActual = 'cocina';

export function getAreaPreparador() {
  return areaActual;
}

function ticket(p, enPreparacion) {
  let items = '';
  for (const item of p.items) {
    items += `<div class="ticket-item"><span>${texto(item.nombreProducto)}</span><strong>x${item.cantidad}</strong></div>`;
  }
  const boton = enPreparacion
    ? `<button class="btn-modal confirm" onclick="marcarListo(${p.id})">Marcar como listo</button>`
    : `<button class="btn-modal confirm" onclick="iniciarPreparacion(${p.id})">Iniciar preparación</button>`;
  return `
    <div class="ticket ${enPreparacion ? 'ticket-proceso' : ''}">
      <div class="ticket-header">
        <strong>#${p.id} · Mesa ${texto(p.numeroMesa)}</strong>
        <span>${hora(p.fechaCreacion)}</span>
      </div>
      <div class="ticket-mesero">${texto(p.nombreMesero)}</div>
      <div class="ticket-items">${items}</div>
      <div class="ticket-actions">${boton}</div>
    </div>
  `;
}

export async function loadPreparadorView(area) {
  if (area) areaActual = area;
  const nombre = areaActual === 'cocina' ? 'Cocina' : 'Barra';
  setTitle('Comandas por Preparar · ' + nombre);
  const content = getContent();
  content.innerHTML = '<p style="color: var(--text-muted)">Cargando comandas...</p>';
  try {
    const pendientes = await httpClient.get(`/api/${areaActual}/pedidos/pendientes`);
    const enPreparacion = await httpClient.get(`/api/${areaActual}/pedidos/en-preparacion`);
    let pendientesHTML = '';
    for (const p of pendientes) pendientesHTML += ticket(p, false);
    let procesoHTML = '';
    for (const p of enPreparacion) procesoHTML += ticket(p, true);
    if (!pendientesHTML) pendientesHTML = '<p class="empty-state">Sin comandas nuevas.</p>';
    if (!procesoHTML) procesoHTML = '<p class="empty-state">Nada en preparación.</p>';
    content.innerHTML = `
      <div class="map-header-container">
        <div class="map-title-group">
          <h1>${areaActual === 'cocina' ? icons.fire : icons.glass} ${nombre}</h1>
          <p>Las comandas nuevas aparecen automáticamente cuando el mesero las envía.</p>
        </div>
      </div>
      <div class="kanban">
        <div class="kanban-columna">
          <h2 class="kanban-titulo">Por preparar <span class="category-badge">${pendientes.length}</span></h2>
          <div class="kanban-lista">${pendientesHTML}</div>
        </div>
        <div class="kanban-columna">
          <h2 class="kanban-titulo">En preparación <span class="category-badge">${enPreparacion.length}</span></h2>
          <div class="kanban-lista">${procesoHTML}</div>
        </div>
      </div>
    `;
  } catch (error) {
    showToast('Error al cargar comandas: ' + error.message, 'error');
    content.innerHTML = '<div class="empty-state" style="color: var(--danger)">Error de conexión.</div>';
  }
}

window.iniciarPreparacion = async function (pedidoId) {
  try {
    await httpClient.post(`/api/${areaActual}/pedidos/${pedidoId}/preparacion`);
    showToast(`Pedido #${pedidoId} en preparación`, 'success');
    loadPreparadorView();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.marcarListo = async function (pedidoId) {
  try {
    await httpClient.post(`/api/${areaActual}/pedidos/${pedidoId}/listo`);
    showToast(`Pedido #${pedidoId} listo para entregar`, 'success');
    loadPreparadorView();
  } catch (error) {
    showToast(error.message, 'error');
  }
};
