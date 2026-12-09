import { httpClient } from './services/httpClient.js';
import { conectarTiempoReal, desconectarTiempoReal } from './services/stompClient.js';
import { icons, showToast, closeModal } from './ui.js';
import { loadResumenView } from './views/resumenView.js';
import { loadProductosView } from './views/productosView.js';
import { loadUsuariosView } from './views/usuariosView.js';
import { loadMeseroMesasView, loadPedidosAbiertosView, loadCobroView, recargarVistaMesero } from './views/meseroView.js';
import { loadPreparadorView, getAreaPreparador } from './views/preparadorView.js';
import { loadMesasView } from './views/mesasView.js';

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
      ${itemMenu('usuarios', icons.users, 'icon-green', 'Gestión de Personal')}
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

init();
