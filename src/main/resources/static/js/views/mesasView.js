import { httpClient } from '../services/httpClient.js';
import { icons, showToast, showModal, closeModal } from '../ui.js';

export async function loadMesasView() {
  document.getElementById('page-title').textContent = 'Mapa de Mesas';
  const content = document.getElementById('content-area');
  content.innerHTML = '<p style="color: var(--text-muted)">Cargando mapa...</p>';

  try {
    const [zonas, mesas] = await Promise.all([
      httpClient.get('/api/admin/zonas'),
      httpClient.get('/api/admin/mesas')
    ]);

    const mesasPorZona = mesas.reduce((acc, m) => {
      if (!acc[m.zonaId]) acc[m.zonaId] = [];
      acc[m.zonaId].push(m);
      return acc;
    }, {});

    let html = `
      <div class="map-header-container">
        <div class="map-title-group">
          <h1>Distribución del Local</h1>
          <p>Administra las zonas, áreas y mesas disponibles en Liverpool Restobar.</p>
        </div>
        <button class="btn-new-category" onclick="openZonaModal()">
          ${icons.add} Nueva Zona
        </button>
      </div>
    `;

    zonas.forEach(zona => {
      const mesasEnZona = mesasPorZona[zona.id] || [];
      html += `
        <div class="category-section">
          <div class="category-header">
            <h2 class="category-title">
              ${zona.nombre}
              <span class="category-badge">${mesasEnZona.length} Mesas</span>
            </h2>
            <div class="category-actions">
              <button class="btn-icon-small" onclick="openZonaModal(${zona.id}, '${zona.nombre.replace(/'/g, "\\'")}')">${icons.edit}</button>
              <button class="btn-icon-small delete" onclick="confirmDeleteZona(${zona.id}, '${zona.nombre.replace(/'/g, "\\'")}')">${icons.delete}</button>
            </div>
          </div>
          <div class="mesas-grid">
      `;

      mesasEnZona.forEach(m => {
        const estadoClass = m.estado === 'LIBRE' ? 'libre' : 'ocupada';
        html += `
          <div class="mesa-card ${estadoClass}">
            <div class="mesa-info">
              <div class="mesa-numero">${m.numero}</div>
              <div class="mesa-estado">${m.estado}</div>
            </div>
            <div class="mesa-controls">
              <button class="btn-control edit" onclick="openMesaModal(${zona.id}, ${m.id}, '${m.numero}')">
                ${icons.edit} Editar
              </button>
              <button class="btn-control delete" onclick="confirmDeleteMesa(${m.id}, '${m.numero}')">
                ${icons.delete} Eliminar
              </button>
            </div>
          </div>
        `;
      });

      html += `
          <div class="add-mesa-card" onclick="openMesaModal(${zona.id})">
            ${icons.addBox}
            <span>Nueva Mesa</span>
          </div>
        </div>
      </div>
      `;
    });
    
    content.innerHTML = html;
  } catch (error) {
    showToast("Error al cargar mapa: " + error.message, 'error');
    content.innerHTML = `<div class="empty-state" style="color: var(--danger)">Error de conexión.</div>`;
  }
}

window.openZonaModal = function(id = null, nombreActual = '') {
  const isEdit = id !== null;
  showModal(isEdit ? 'Editar Zona' : 'Nueva Zona', `
    <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1rem;">Ingresa el nombre de la zona o área del local.</p>
    <input type="text" id="input-zona" class="modal-input" placeholder="Ej. Salón VIP, Terraza, Patio..." value="${nombreActual}">
  `, isEdit ? 'Guardar Cambios' : 'Crear Zona', async () => {
    const nombre = document.getElementById('input-zona').value.trim();
    if (!nombre) return showToast("El nombre de la zona es obligatorio.", 'error');
    try {
      if (isEdit) await httpClient.put(`/api/admin/zonas/${id}`, { nombre });
      else await httpClient.post('/api/admin/zonas', { nombre });
      loadMesasView();
      closeModal();
      showToast(isEdit ? "Zona actualizada" : "Zona creada exitosamente", 'success');
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
};

window.confirmDeleteZona = function(id, nombre) {
  showModal('Eliminar Zona', `
    <p style="color: var(--text-main); font-size: 1rem; text-align: center;">¿Eliminar la zona <strong>${nombre}</strong>?</p>
    <p style="color: var(--danger); font-size: 0.85rem; text-align: center; margin-top: 0.5rem;">Se eliminarán todas las mesas asociadas a esta zona.</p>
  `, 'Sí, Eliminar', async () => {
    try {
      await httpClient.delete(`/api/admin/zonas/${id}`);
      loadMesasView();
      closeModal();
      showToast("Zona eliminada", 'success');
    } catch (error) {
      showToast("Error al eliminar: " + error.message, 'error');
    }
  }, true);
};

window.openMesaModal = function(zonaId, mesaId = null, numeroActual = '') {
  const isEdit = mesaId !== null;
  showModal(isEdit ? 'Editar Mesa' : 'Nueva Mesa', `
    <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1rem;">Ingresa el número de la mesa.</p>
    <input type="text" id="input-mesa-num" class="modal-input" placeholder="Ej. M1, M2..." value="${numeroActual}">
  `, isEdit ? 'Guardar Cambios' : 'Crear Mesa', async () => {
    const numero = document.getElementById('input-mesa-num').value.trim();
    if (!numero) return showToast("El número de mesa es obligatorio.", 'error');
    try {
      if (isEdit) await httpClient.put(`/api/admin/mesas/${mesaId}`, { numero, zonaId });
      else await httpClient.post('/api/admin/mesas', { numero, zonaId });
      loadMesasView();
      closeModal();
      showToast(isEdit ? "Mesa actualizada" : "Mesa creada exitosamente", 'success');
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
};

window.confirmDeleteMesa = function(mesaId, numeroMesa) {
  showModal('Eliminar Mesa', `
    <p style="color: var(--text-main); font-size: 1rem; text-align: center;">¿Estás seguro de que deseas eliminar la <strong>Mesa ${numeroMesa}</strong>?</p>
    <p style="color: var(--danger); font-size: 0.85rem; text-align: center; margin-top: 0.5rem;">Esta acción no se puede deshacer.</p>
  `, 'Sí, Eliminar', async () => {
    try {
      await httpClient.delete(`/api/admin/mesas/${mesaId}`);
      loadMesasView();
      closeModal();
      showToast("Mesa eliminada", 'success');
    } catch (error) {
      showToast("Error al eliminar: " + error.message, 'error');
    }
  }, true);
};
