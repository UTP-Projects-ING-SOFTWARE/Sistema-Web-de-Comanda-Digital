import { httpClient } from '../services/httpClient.js';
import { icons, texto, setTitle, getContent, showToast, showModal, closeModal, campo } from '../ui.js';

let usuarios = [];
let filtroRol = '';

const nombresRol = { ADMINISTRADOR: 'Administrador', MESERO: 'Mesero', PREPARADOR: 'Preparador' };

export async function loadUsuariosView() {
  setTitle('Directorio de Personal');
  const content = getContent();
  content.innerHTML = '<p style="color: var(--text-muted)">Cargando personal...</p>';
  try {
    let url = '/api/admin/usuarios';
    if (filtroRol) url += '?rol=' + filtroRol;
    usuarios = await httpClient.get(url);
    renderUsuarios();
  } catch (error) {
    showToast('Error al cargar personal: ' + error.message, 'error');
    content.innerHTML = '<div class="empty-state" style="color: var(--danger)">Error de conexión.</div>';
  }
}

function renderUsuarios() {
  let filas = '';
  for (const u of usuarios) {
    filas += `
      <tr>
        <td>${texto(u.codigo)}</td>
        <td>${texto(u.nombre)} ${texto(u.apellido)}</td>
        <td>${texto(u.dni)}</td>
        <td><span class="rol-tag">${nombresRol[u.rol] || u.rol}</span></td>
        <td>
          <div class="table-actions">
            <button class="btn-icon-small" title="Editar" onclick="editarUsuario(${u.id})">${icons.edit}</button>
            <button class="btn-icon-small" title="Cambiar contraseña" onclick="cambiarPassword(${u.id})">${icons.key}</button>
            <button class="btn-icon-small delete" title="Eliminar" onclick="eliminarUsuario(${u.id})">${icons.delete}</button>
          </div>
        </td>
      </tr>
    `;
  }
  if (usuarios.length === 0) {
    filas = '<tr><td colspan="5" style="text-align:center; color: var(--text-muted)">No hay personal registrado.</td></tr>';
  }
  getContent().innerHTML = `
    <div class="map-header-container">
      <div class="map-title-group">
        <h1>Personal del Local</h1>
        <p>Registra y administra a los administradores, meseros y preparadores.</p>
      </div>
      <button class="btn-new-category" onclick="nuevoUsuario()">${icons.add} Nuevo Usuario</button>
    </div>
    <div class="toolbar">
      <select id="filtro-rol" class="modal-input toolbar-select">
        <option value="">Todos los roles</option>
        <option value="ADMINISTRADOR" ${filtroRol === 'ADMINISTRADOR' ? 'selected' : ''}>Administrador</option>
        <option value="MESERO" ${filtroRol === 'MESERO' ? 'selected' : ''}>Mesero</option>
        <option value="PREPARADOR" ${filtroRol === 'PREPARADOR' ? 'selected' : ''}>Preparador</option>
      </select>
      <span class="toolbar-info">${usuarios.length} usuarios</span>
    </div>
    <table class="data-table">
      <thead><tr><th>Código</th><th>Nombre</th><th>DNI</th><th>Rol</th><th>Acciones</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
  `;
  document.getElementById('filtro-rol').addEventListener('change', (e) => {
    filtroRol = e.target.value;
    loadUsuariosView();
  });
}

function buscarUsuario(id) {
  for (const u of usuarios) {
    if (u.id === id) return u;
  }
  return null;
}

function dniValido(dni) {
  return /^[0-9]{8}$/.test(dni);
}

window.nuevoUsuario = function () {
  showModal('Nuevo Usuario', `
    ${campo('Código de usuario', '<input type="text" id="usu-codigo" class="modal-input" placeholder="Ej. mesero2">')}
    ${campo('Contraseña', '<input type="password" id="usu-password" class="modal-input" placeholder="Mínimo 6 caracteres">')}
    ${campo('DNI', '<input type="text" id="usu-dni" class="modal-input" maxlength="8" placeholder="8 dígitos">')}
    ${campo('Nombre', '<input type="text" id="usu-nombre" class="modal-input">')}
    ${campo('Apellido', '<input type="text" id="usu-apellido" class="modal-input">')}
    ${campo('Rol', `<select id="usu-rol" class="modal-input"><option value="MESERO">Mesero</option><option value="PREPARADOR">Preparador</option><option value="ADMINISTRADOR">Administrador</option></select>`)}
  `, 'Crear Usuario', async () => {
    const datos = {
      codigo: document.getElementById('usu-codigo').value.trim(),
      password: document.getElementById('usu-password').value,
      dni: document.getElementById('usu-dni').value.trim(),
      nombre: document.getElementById('usu-nombre').value.trim(),
      apellido: document.getElementById('usu-apellido').value.trim(),
      rol: document.getElementById('usu-rol').value
    };
    if (!datos.codigo || !datos.nombre || !datos.apellido) return showToast('Complete todos los campos.', 'error');
    if (datos.password.length < 6) return showToast('La contraseña debe tener al menos 6 caracteres.', 'error');
    if (!dniValido(datos.dni)) return showToast('El DNI debe tener 8 dígitos.', 'error');
    try {
      await httpClient.post('/api/admin/usuarios', datos);
      closeModal();
      showToast('Usuario creado', 'success');
      loadUsuariosView();
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
};

window.editarUsuario = function (id) {
  const u = buscarUsuario(id);
  if (!u) return;
  showModal('Editar Usuario', `
    ${campo('DNI', `<input type="text" id="usu-dni" class="modal-input" maxlength="8" value="${texto(u.dni)}">`)}
    ${campo('Nombre', `<input type="text" id="usu-nombre" class="modal-input" value="${texto(u.nombre)}">`)}
    ${campo('Apellido', `<input type="text" id="usu-apellido" class="modal-input" value="${texto(u.apellido)}">`)}
  `, 'Guardar Cambios', async () => {
    const dni = document.getElementById('usu-dni').value.trim();
    const nombre = document.getElementById('usu-nombre').value.trim();
    const apellido = document.getElementById('usu-apellido').value.trim();
    if (!nombre || !apellido) return showToast('Complete todos los campos.', 'error');
    if (!dniValido(dni)) return showToast('El DNI debe tener 8 dígitos.', 'error');
    try {
      await httpClient.put(`/api/admin/usuarios/${id}`, { dni, nombre, apellido });
      closeModal();
      showToast('Usuario actualizado', 'success');
      loadUsuariosView();
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
};

window.cambiarPassword = function (id) {
  const u = buscarUsuario(id);
  if (!u) return;
  showModal('Cambiar Contraseña', `
    <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1rem;">Nueva contraseña para <strong>${texto(u.codigo)}</strong>.</p>
    ${campo('Nueva contraseña', '<input type="password" id="usu-password" class="modal-input" placeholder="Mínimo 6 caracteres">')}
  `, 'Cambiar', async () => {
    const password = document.getElementById('usu-password').value;
    if (password.length < 6) return showToast('La contraseña debe tener al menos 6 caracteres.', 'error');
    try {
      await httpClient.patch(`/api/admin/usuarios/${id}/password`, { password });
      closeModal();
      showToast('Contraseña actualizada', 'success');
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
};

window.eliminarUsuario = function (id) {
  const u = buscarUsuario(id);
  if (!u) return;
  showModal('Eliminar Usuario', `
    <p style="color: var(--text-main); text-align: center;">¿Eliminar a <strong>${texto(u.nombre)} ${texto(u.apellido)}</strong>?</p>
    <p style="color: var(--danger); font-size: 0.85rem; text-align: center; margin-top: 0.5rem;">Esta acción no se puede deshacer.</p>
  `, 'Sí, Eliminar', async () => {
    try {
      await httpClient.delete(`/api/admin/usuarios/${id}`);
      closeModal();
      showToast('Usuario eliminado', 'success');
      loadUsuariosView();
    } catch (error) {
      showToast(error.message, 'error');
    }
  }, true);
};
