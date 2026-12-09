import { httpClient } from '../services/httpClient.js';
import { icons, texto, soles, setTitle, getContent, showToast, showModal, closeModal, campo } from '../ui.js';

let productosGlobal = [];
let filtroCategoria = '';

export async function loadProductosView() {
  setTitle('Carta y Productos');
  const content = getContent();
  content.innerHTML = '<p style="color: var(--text-muted)">Cargando carta...</p>';
  try {
    let url = '/api/admin/productos';
    if (filtroCategoria) url += '?categoria=' + filtroCategoria;
    productosGlobal = await httpClient.get(url);
    renderProductosView();
  } catch (error) {
    showToast('Error al cargar productos: ' + error.message, 'error');
    content.innerHTML = '<div class="empty-state" style="color: var(--danger)">Error de conexión.</div>';
  }
}

function renderProductosView() {
  const content = getContent();
  
  content.innerHTML = `
    <div class="map-header-container">
      <div class="map-title-group">
        <h1>Carta del Local</h1>
        <p>Administra los platos y bebidas que se ofrecen en Liverpool Restobar.</p>
      </div>
      <button class="btn-new-category" onclick="nuevoProducto()">${icons.add} Nuevo Producto</button>
    </div>

    <div class="toolbar-container">
      <input type="text" id="search-producto" class="search-input" placeholder="🔍 Buscar producto por nombre...">
      <div class="custom-select-wrapper">
        <select id="filtro-categoria" class="custom-select">
          <option value="">Todas las categorías</option>
          <option value="COCINA" ${filtroCategoria === 'COCINA' ? 'selected' : ''}>Cocina</option>
          <option value="BARRA" ${filtroCategoria === 'BARRA' ? 'selected' : ''}>Barra</option>
        </select>
      </div>
    </div>

    <div class="products-layout">
      <div class="product-column">
        <div class="product-column-header">
          <h2 class="product-column-title">Disponibles <span class="category-badge" id="badge-disponibles">0</span></h2>
        </div>
        <div class="product-list" id="lista-disponibles"></div>
      </div>
      
      <div class="product-column">
        <div class="product-column-header">
          <h2 class="product-column-title" style="color: var(--text-muted)">Agotados <span class="category-badge" id="badge-agotados" style="background: rgba(255, 77, 77, 0.15); color: var(--danger); border-color: rgba(255, 77, 77, 0.3);">0</span></h2>
        </div>
        <div class="product-list" id="lista-agotados"></div>
      </div>
    </div>
  `;

  document.getElementById('filtro-categoria').addEventListener('change', (e) => {
    filtroCategoria = e.target.value;
    loadProductosView();
  });

  document.getElementById('search-producto').addEventListener('input', () => {
    filtrarYRenderizarProductos();
  });

  filtrarYRenderizarProductos();
}

function filtrarYRenderizarProductos() {
  const textoBusqueda = document.getElementById('search-producto').value.toLowerCase();
  
  const filtrados = productosGlobal.filter(p => p.nombre.toLowerCase().includes(textoBusqueda));
  
  const disponibles = filtrados.filter(p => p.disponible);
  const agotados = filtrados.filter(p => !p.disponible);

  document.getElementById('badge-disponibles').textContent = disponibles.length;
  document.getElementById('badge-agotados').textContent = agotados.length;

  const listaDisp = document.getElementById('lista-disponibles');
  const listaAgot = document.getElementById('lista-agotados');

  listaDisp.innerHTML = disponibles.length 
    ? disponibles.map(p => crearTarjetaProducto(p)).join('') 
    : '<div class="empty-state-col">No hay productos disponibles.</div>';
    
  listaAgot.innerHTML = agotados.length 
    ? agotados.map(p => crearTarjetaProducto(p)).join('') 
    : '<div class="empty-state-col">No hay productos agotados.</div>';
}

function crearTarjetaProducto(p) {
  let btnEstado = '';
  if (p.disponible) {
    btnEstado = `<button class="btn-icon-status status-available" data-tooltip="Cambiar a Agotado" onclick="cambiarDisponibilidad(${p.id})">${icons.check}</button>`;
  } else {
    btnEstado = `<button class="btn-icon-status status-out" data-tooltip="Cambiar a Disponible" onclick="cambiarDisponibilidad(${p.id})">${icons.block}</button>`;
  }

  return `
    <div class="producto-card ${p.disponible ? 'disponible' : 'agotado'}">
      <div class="producto-info">
        <div class="producto-nombre">${texto(p.nombre)}</div>
        <div class="producto-meta">
          <span class="producto-cat">${p.categoria === 'COCINA' ? 'Cocina' : 'Barra'}</span>
          <span class="producto-precio">${soles(p.precio)}</span>
        </div>
      </div>
      <div class="producto-actions">
        <button class="btn-icon-small" data-tooltip="Editar producto" onclick="editarProducto(${p.id})">${icons.edit}</button>
        ${btnEstado}
        <button class="btn-icon-small delete" data-tooltip="Eliminar producto" onclick="eliminarProducto(${p.id})">${icons.delete}</button>
      </div>
    </div>
  `;
}

window.nuevoProducto = function () {
  showModal('Nuevo Producto', `
    ${campo('Nombre', '<input type="text" id="prod-nombre" class="modal-input" placeholder="Ej. Lomo saltado">')}
    ${campo('Precio (S/)', '<input type="number" id="prod-precio" class="modal-input" min="0.01" step="0.01" placeholder="0.00">')}
    ${campo('Categoría', `<div class="custom-select-wrapper"><select id="prod-categoria" class="custom-select"><option value="COCINA">Cocina</option><option value="BARRA">Barra</option></select></div>`)}
  `, 'Crear Producto', async () => {
    const nombre = document.getElementById('prod-nombre').value.trim();
    const precio = parseFloat(document.getElementById('prod-precio').value);
    const categoria = document.getElementById('prod-categoria').value;
    if (!nombre) return showToast('El nombre es obligatorio.', 'error');
    if (isNaN(precio) || precio <= 0) return showToast('Ingrese un precio válido.', 'error');
    try {
      await httpClient.post('/api/admin/productos', { nombre, precio, categoria });
      closeModal();
      showToast('Producto creado', 'success');
      loadProductosView();
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
};

window.editarProducto = function (id) {
  const p = productosGlobal.find(x => x.id === id);
  if (!p) return;
  showModal('Editar Producto', `
    ${campo('Nombre', `<input type="text" id="prod-nombre" class="modal-input" value="${texto(p.nombre)}">`)}
    ${campo('Precio (S/)', `<input type="number" id="prod-precio" class="modal-input" min="0.01" step="0.01" value="${p.precio}">`)}
  `, 'Guardar Cambios', async () => {
    const nombre = document.getElementById('prod-nombre').value.trim();
    const precio = parseFloat(document.getElementById('prod-precio').value);
    if (!nombre) return showToast('El nombre es obligatorio.', 'error');
    if (isNaN(precio) || precio <= 0) return showToast('Ingrese un precio válido.', 'error');
    try {
      await httpClient.put(`/api/admin/productos/${id}`, { nombre, precio });
      closeModal();
      showToast('Producto actualizado', 'success');
      loadProductosView();
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
};

window.cambiarDisponibilidad = async function (id) {
  const p = productosGlobal.find(x => x.id === id);
  if (!p) return;
  const accion = p.disponible ? 'desactivar' : 'activar';
  try {
    await httpClient.patch(`/api/admin/productos/${id}/${accion}`);
    showToast(p.disponible ? 'Producto marcado como agotado' : 'Producto disponible', 'success');
    loadProductosView();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.eliminarProducto = function (id) {
  const p = productosGlobal.find(x => x.id === id);
  if (!p) return;
  showModal('Eliminar Producto', `
    <p style="color: var(--text-main); text-align: center;">¿Eliminar <strong>${texto(p.nombre)}</strong> de la carta?</p>
    <p style="color: var(--danger); font-size: 0.85rem; text-align: center; margin-top: 0.5rem;">Esta acción no se puede deshacer.</p>
  `, 'Sí, Eliminar', async () => {
    try {
      await httpClient.delete(`/api/admin/productos/${id}`);
      closeModal();
      showToast('Producto eliminado', 'success');
      loadProductosView();
    } catch (error) {
      showToast(error.message, 'error');
    }
  }, true);
};
