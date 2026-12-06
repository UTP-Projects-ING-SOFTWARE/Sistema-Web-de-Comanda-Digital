import { httpClient } from './services/httpClient.js';
import { conectarTiempoReal, desconectarTiempoReal } from './services/stompClient.js';
import { icons, showToast, showModal, closeModal } from './ui.js';
import { loadResumenView } from './views/resumenView.js';
import { loadProductosView } from './views/productosView.js';
import { loadUsuariosView } from './views/usuariosView.js';
import { loadMeseroMesasView, loadPedidosAbiertosView, loadCobroView, recargarVistaMesero } from './views/meseroView.js';
import { loadPreparadorView, getAreaPreparador } from './views/preparadorView.js';

let currentUser = null;
let notificaciones = 0;
const views = { login: document.getElementById('view-login'), app: document.getElementById('view-app') };

function showView(viewName) {
  Object.values(views).forEach(v => v.hidden = true);
  if (views[viewName]) views[viewName].hidden = false;
}

async function init() {
  try { currentUser = await httpClient.get('/api/auth/me'); enterApp(); }
  catch (e) { showView('login'); }
}

document.getElementById('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById('login-error');
  errorEl.hidden = true;
  const codigo = document.getElementById('codigo').value;
  const password = document.getElementById('password').value;

  if (!codigo || !password) {
    errorEl.textContent = 'Por favor, complete ambos campos.';
    errorEl.hidden = false;
    return;
  }

  try {
    const response = await httpClient.post('/api/auth/login', { codigo, password });
    document.getElementById('password').value = '';
    currentUser = response;
    enterApp();
  } catch (err) {
    errorEl.textContent = err.message || 'Credenciales incorrectas.';
    errorEl.hidden = false;
  }
});

function salir() {
  desconectarTiempoReal();
  currentUser = null;
  closeModal();
  showView('login');
}

document.getElementById('btn-logout').addEventListener('click', async () => {
  try { await httpClient.post('/api/auth/logout'); } catch (e) {}
  salir();
});

document.getElementById('sidebar-home').addEventListener('click', () => {
  if (currentUser && currentUser.rol) enterApp();
});

window.addEventListener('session-expired', salir);

window.addEventListener('navegar', (e) => {
  abrirVista(e.detail);
});

function itemMenu(vista, icono, color, nombre) {
  return `<div class="nav-item" data-view="${vista}">${icono.replace('<svg', '<svg class="' + color + '"')} ${nombre}</div>`;
}

function buildSidebar(rol) {
  const nav = document.getElementById('nav-menu');
  let html = '';
  if (rol === 'ADMINISTRADOR') {
    html = `
      <div class="nav-category">Operaciones del Salón</div>
      ${itemMenu('resumen', icons.chart, 'icon-purple', 'Resumen General')}
      ${itemMenu('mesas', icons.grid, 'icon-pink', 'Mapa de Mesas')}
      <div class="nav-category">Gestión de Catálogo</div>
      ${itemMenu('productos', icons.book, 'icon-orange', 'Carta y Productos')}
      <div class="nav-category">Administración</div>
      ${itemMenu('usuarios', icons.users, 'icon-green', 'Directorio de Personal')}
    `;
  } else if (rol === 'MESERO') {
    html = `
      <div class="nav-category">Atención al Cliente</div>
      ${itemMenu('mesero-mesas', icons.grid, 'icon-pink', 'Mesas y Comandas')}
      ${itemMenu('mesero-pedidos', icons.list, 'icon-cyan', 'Mis Pedidos Abiertos')}
      <div class="nav-category">Facturación</div>
      ${itemMenu('mesero-cobro', icons.cash, 'icon-yellow', 'Registrar Cobro')}
    `;
  } else if (rol === 'PREPARADOR') {
    html = `
      <div class="nav-category">Comandas por Preparar</div>
      ${itemMenu('cocina', icons.fire, 'icon-orange', 'Cocina')}
      ${itemMenu('barra', icons.glass, 'icon-cyan', 'Barra')}
    `;
  }
  nav.innerHTML = html;
  const items = nav.querySelectorAll('.nav-item');
  for (const item of items) {
    item.addEventListener('click', () => {
      abrirVista(item.getAttribute('data-view'));
    });
  }
}

function marcarMenu(vista) {
  const items = document.querySelectorAll('#nav-menu .nav-item');
  for (const item of items) {
    if (item.getAttribute('data-view') === vista) item.classList.add('active');
    else item.classList.remove('active');
  }
}

function abrirVista(vista) {
  marcarMenu(vista);
  if (vista === 'resumen') loadResumenView();
  else if (vista === 'mesas') loadMesasView();
  else if (vista === 'productos') loadProductosView();
  else if (vista === 'usuarios') loadUsuariosView();
  else if (vista === 'mesero-mesas') loadMeseroMesasView();
  else if (vista === 'mesero-pedidos') loadPedidosAbiertosView();
  else if (vista === 'mesero-cobro') loadCobroView();
  else if (vista === 'cocina') { conectarPreparador('cocina'); loadPreparadorView('cocina'); }
  else if (vista === 'barra') { conectarPreparador('barra'); loadPreparadorView('barra'); }
}

function sumarNotificacion() {
  notificaciones++;
  const badge = document.querySelector('.icon-btn .badge');
  if (badge) badge.textContent = notificaciones;
}

document.querySelector('.icon-btn').addEventListener('click', () => {
  notificaciones = 0;
  const badge = document.querySelector('.icon-btn .badge');
  if (badge) badge.textContent = '';
});

function conectarMesero() {
  conectarTiempoReal(['/topic/meseros'], (destino, pedido) => {
    if (pedido.estado === 'LISTO') {
      showToast(`Pedido #${pedido.id} de la Mesa ${pedido.numeroMesa} está listo`, 'success');
      sumarNotificacion();
    }
    recargarVistaMesero();
  });
}

function conectarPreparador(area) {
  conectarTiempoReal(['/topic/' + area], (destino, pedido) => {
    showToast(`Nueva comanda #${pedido.id} · Mesa ${pedido.numeroMesa}`, 'info');
    sumarNotificacion();
    if (getAreaPreparador() === area) loadPreparadorView(area);
  });
}

function enterApp() {
  if (!currentUser || !currentUser.rol) return;
  document.getElementById('user-nombre').textContent = `${currentUser.nombre} ${currentUser.apellido}`;
  document.getElementById('user-rol').textContent = currentUser.rol;
  document.getElementById('user-avatar').textContent = currentUser.nombre.charAt(0).toUpperCase();
  document.getElementById('current-date').textContent = new Date().toLocaleDateString('es-PE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  showView('app');
  buildSidebar(currentUser.rol);
  if (currentUser.rol === 'ADMINISTRADOR') {
    abrirVista('resumen');
  } else if (currentUser.rol === 'MESERO') {
    conectarMesero();
    abrirVista('mesero-mesas');
  } else if (currentUser.rol === 'PREPARADOR') {
    abrirVista('cocina');
  }
}

async function loadMesasView() {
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
              <button class="btn-icon-small" onclick="openZonaModal(${zona.id}, '${zona.nombre.replace(/'/g, "\\'")}')" title="Editar Zona">${icons.edit}</button>
              <button class="btn-icon-small delete" onclick="confirmDeleteZona(${zona.id}, '${zona.nombre.replace(/'/g, "\\'")}')" title="Eliminar Zona">${icons.delete}</button>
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

init();
