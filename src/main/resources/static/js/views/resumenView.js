import { httpClient } from '../services/httpClient.js';
import { icons, texto, soles, hora, setTitle, getContent, showToast, badgeEstado } from '../ui.js';

export async function loadResumenView() {
  setTitle('Resumen Operativo');
  const content = getContent();
  content.innerHTML = '<p style="color: var(--text-muted)">Cargando resumen...</p>';
  try {
    const mesas = await httpClient.get('/api/admin/mesas');
    const productos = await httpClient.get('/api/admin/productos');
    const usuarios = await httpClient.get('/api/admin/usuarios');
    let ocupadas = 0;
    const pedidos = [];
    for (const m of mesas) {
      if (m.estado !== 'LIBRE') {
        ocupadas++;
        const lista = await httpClient.get(`/api/mesero/pedidos?mesaId=${m.id}`);
        for (const p of lista) pedidos.push(p);
      }
    }
    let disponibles = 0;
    for (const p of productos) {
      if (p.disponible) disponibles++;
    }
    let consumoAbierto = 0;
    for (const p of pedidos) consumoAbierto += Number(p.total);
    const ocupacion = mesas.length > 0 ? Math.round((ocupadas * 100) / mesas.length) : 0;

    let filas = '';
    for (const p of pedidos) {
      filas += `
        <tr>
          <td>#${p.id}</td>
          <td>Mesa ${texto(p.numeroMesa)}</td>
          <td>${texto(p.nombreMesero)}</td>
          <td>${hora(p.fechaCreacion)}</td>
          <td>${soles(p.total)}</td>
          <td>${badgeEstado(p.estado)}</td>
        </tr>
      `;
    }
    if (!filas) filas = '<tr><td colspan="6" style="text-align:center; color: var(--text-muted)">No hay pedidos en curso.</td></tr>';

    content.innerHTML = `
      <div class="quick-actions">
        <button class="btn-action" data-ir="mesas">${icons.grid} Mapa de Mesas</button>
        <button class="btn-action" data-ir="productos">${icons.book} Carta y Productos</button>
        <button class="btn-action" data-ir="usuarios">${icons.users} Personal</button>
      </div>
      <div class="stats-grid stats-4">
        <div class="stat-card"><div class="stat-label">Ocupación de Salón</div><div class="stat-value">${ocupacion}%</div><div class="stat-sub" style="color: var(--text-muted)">${ocupadas} de ${mesas.length} mesas</div></div>
        <div class="stat-card"><div class="stat-label">Consumo en Mesas</div><div class="stat-value">${soles(consumoAbierto)}</div><div class="stat-sub" style="color: var(--text-muted)">${pedidos.length} pedidos activos</div></div>
        <div class="stat-card"><div class="stat-label">Carta Disponible</div><div class="stat-value">${disponibles}</div><div class="stat-sub" style="color: var(--text-muted)">de ${productos.length} productos</div></div>
        <div class="stat-card"><div class="stat-label">Personal Registrado</div><div class="stat-value">${usuarios.length}</div><div class="stat-sub" style="color: var(--text-muted)">usuarios del sistema</div></div>
      </div>
      <h2 class="section-title">Pedidos en Curso</h2>
      <table class="data-table">
        <thead><tr><th>N° Pedido</th><th>Mesa</th><th>Mesero</th><th>Hora</th><th>Total</th><th>Estado</th></tr></thead>
        <tbody>${filas}</tbody>
      </table>
    `;
    const botones = content.querySelectorAll('[data-ir]');
    for (const b of botones) {
      b.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('navegar', { detail: b.getAttribute('data-ir') }));
      });
    }
  } catch (error) {
    showToast('Error al cargar resumen: ' + error.message, 'error');
    content.innerHTML = '<div class="empty-state" style="color: var(--danger)">Error de conexión.</div>';
  }
}
