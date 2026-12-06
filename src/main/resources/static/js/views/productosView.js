import { httpClient } from '../services/httpClient.js';
import { icons, texto, soles, setTitle, getContent, showToast, showModal, closeModal, campo } from '../ui.js';

let productos = [];
let filtroCategoria = '';

export async function loadProductosView() {
  setTitle('Carta y Productos');
  const content = getContent();
  content.innerHTML = '<p style="color: var(--text-muted)">Cargando carta...</p>';
  try {
    let url = '/api/admin/productos';
    if (filtroCategoria) url += '?categoria=' + filtroCategoria;
    productos = await httpClient.get(url);
    renderProductos();
  } catch (error) {
    showToast('Error al cargar productos: ' + error.message, 'error');
    content.innerHTML = '<div class="empty-state" style="color: var(--danger)">Error de conexión.</div>';
  }
}

function renderProductos() {
  let filas = '';
  for (const p of productos) {
    const estado = p.disponible
      ? '<span class="status-badge completado">Disponible</span>'
      : '<span class="status-badge cancelado">Agotado</span>';
    const textoBoton = p.disponible ? 'Marcar agotado' : 'Marcar disponible';
    filas += `
      <tr>
        <td>${texto(p.nombre)}</td>
        <td>${p.categoria === 'COCINA' ? 'Cocina' : 'Barra'}</td>
        <td>${soles(p.precio)}</td>
        <td>${estado}</td>
        <td>
          <div class="table-actions">
            <button class="btn-icon-small" title="Editar" onclick="editarProducto(${p.id})">${icons.edit}</button>
            <button class="btn-icon-small" title="${textoBoton}" onclick="cambiarDisponibilidad(${p.id})">${icons.power}</button>
            <button class="btn-icon-small delete" title="Eliminar" onclick="eliminarProducto(${p.id})">${icons.delete}</button>
          </div>
        </td>
      </tr>
    `;
  }
  if (productos.length === 0) {
    filas = '<tr><td colspan="5" style="text-align:center; color: var(--text-muted)">No hay productos registrados.</td></tr>';
  }
  getContent().innerHTML = `
    <div class="map-header-container">
      <div class="map-title-group">
        <h1>Carta del Local</h1>
        <p>Administra los platos y bebidas que se ofrecen en Liverpool Restobar.</p>
      </div>
      <button class="btn-new-category" onclick="nuevoProducto()">${icons.add} Nuevo Producto</button>
    </div>
    <div class="toolbar">
      <select id="filtro-categoria" class="modal-input toolbar-select">
        <option value="">Todas las categorías</option>
        <option value="COCINA" ${filtroCategoria === 'COCINA' ? 'selected' : ''}>Cocina</option>
        <option value="BARRA" ${filtroCategoria === 'BARRA' ? 'selected' : ''}>Barra</option>
      </select>
      <span class="toolbar-info">${productos.length} productos</span>
    </div>
    <table class="data-table">
      <thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Estado</th><th>Acciones</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
  `;
  document.getElementById('filtro-categoria').addEventListener('change', (e) => {
    filtroCategoria = e.target.value;
    loadProductosView();
  });
}

function buscarProducto(id) {
  for (const p of productos) {
    if (p.id === id) return p;
  }
  return null;
}

window.nuevoProducto = function () {
  showModal('Nuevo Producto', `
    ${campo('Nombre', '<input type="text" id="prod-nombre" class="modal-input" placeholder="Ej. Lomo saltado">')}
    ${campo('Precio (S/)', '<input type="number" id="prod-precio" class="modal-input" min="0.01" step="0.01" placeholder="0.00">')}
    ${campo('Categoría', `<select id="prod-categoria" class="modal-input"><option value="COCINA">Cocina</option><option value="BARRA">Barra</option></select>`)}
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
  const p = buscarProducto(id);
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
  const p = buscarProducto(id);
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
  const p = buscarProducto(id);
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
