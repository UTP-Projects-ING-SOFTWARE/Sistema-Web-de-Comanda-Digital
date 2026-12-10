import { httpClient } from '../services/httpClient.js';
import { icons, formIcons, texto, setTitle, getContent, showToast, showModal, closeModal, campo } from '../ui.js';

let usuariosGlobal = [];
let filtroRol = '';

export async function loadUsuariosView() {
  setTitle('Gestión de Personal');
  const content = getContent();
  content.innerHTML = '<p style="color: var(--text-muted)">Cargando equipo...</p>';
  try {
    let url = '/api/admin/usuarios';
    if (filtroRol) url += '?rol=' + filtroRol;
    usuariosGlobal = await httpClient.get(url);
    renderUsuariosView();
  } catch (error) {
    showToast('Error al cargar personal: ' + error.message, 'error');
    content.innerHTML = '<div class="empty-state" style="color: var(--danger)">Error de conexión.</div>';
  }
}

function renderUsuariosView() {
  const content = getContent();
  
  content.innerHTML = `
    <div class="map-header-container">
      <div class="map-title-group">
        <h1>Equipo del Local</h1>
        <p>Registra y administra al personal de Liverpool Restobar.</p>
      </div>
      <button class="btn-new-category" onclick="nuevoUsuario()">${icons.add} Nuevo Integrante</button>
    </div>

    <div class="toolbar-container">
      <input type="text" id="search-usuario" class="search-input" placeholder="🔍 Buscar por nombre o código...">
      <div class="custom-select-wrapper">
        <select id="filtro-rol" class="custom-select">
          <option value="">Todos los roles</option>
          <option value="ADMINISTRADOR" ${filtroRol === 'ADMINISTRADOR' ? 'selected' : ''}>Administrador</option>
          <option value="MESERO" ${filtroRol === 'MESERO' ? 'selected' : ''}>Mesero</option>
          <option value="PREPARADOR" ${filtroRol === 'PREPARADOR' ? 'selected' : ''}>Preparador</option>
        </select>
      </div>
    </div>

    <table class="data-table">
      <thead><tr><th>Integrante</th><th>DNI</th><th>Rol</th><th>Acciones</th></tr></thead>
      <tbody id="tabla-usuarios"></tbody>
    </table>
  `;

  document.getElementById('filtro-rol').addEventListener('change', (e) => {
    filtroRol = e.target.value;
    loadUsuariosView();
  });

  document.getElementById('search-usuario').addEventListener('input', () => {
    filtrarYRenderizarUsuarios();
  });

  filtrarYRenderizarUsuarios();
}

function filtrarYRenderizarUsuarios() {
  const textoBusqueda = document.getElementById('search-usuario').value.toLowerCase();
  
  const filtrados = usuariosGlobal.filter(u => 
    u.nombre.toLowerCase().includes(textoBusqueda) || 
    u.apellido.toLowerCase().includes(textoBusqueda) || 
    u.codigo.toLowerCase().includes(textoBusqueda)
  );

  const tbody = document.getElementById('tabla-usuarios');
  
  if (filtrados.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--text-muted)">No se encontraron usuarios.</td></tr>';
    return;
  }

  tbody.innerHTML = filtrados.map(u => {
    const inicial = (u.nombre.charAt(0) + u.apellido.charAt(0)).toUpperCase();
    return `
      <tr>
        <td>
          <div class="user-cell">
            <div class="user-avatar">${inicial}</div>
            <div>
              <div style="font-weight:600; color:var(--text-main);">${texto(u.nombre)} ${texto(u.apellido)}</div>
              <div style="font-size:0.8rem; color:var(--text-muted);">@${texto(u.codigo)}</div>
            </div>
          </div>
        </td>
        <td>${texto(u.dni)}</td>
        <td><span class="role-badge role-${u.rol}">${u.rol}</span></td>
        <td>
          <div class="table-actions">
            <button class="btn-icon-small" data-tooltip="Editar datos" onclick="editarUsuario(${u.id})">${icons.edit}</button>
            <button class="btn-icon-small" data-tooltip="Cambiar contraseña" onclick="cambiarPassword(${u.id})">${icons.key}</button>
            <button class="btn-icon-small delete" data-tooltip="Eliminar usuario" onclick="eliminarUsuario(${u.id})">${icons.delete}</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function buscarUsuario(id) { return usuariosGlobal.find(u => u.id === id); }

// MODAL DE CREACIÓN REDISEÑADO
window.nuevoUsuario = function () {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.innerHTML = `
    <div class="modal-overlay active" id="modal-overlay">
      <div class="modal-box modal-large-form">
        <h3 class="modal-title">Nuevo Integrante</h3>
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-field">
              <label>Código de Usuario</label>
              <div class="input-icon-wrapper" id="wrap-codigo">
                <input type="text" id="usu-codigo" class="modal-input" placeholder="Ej. mesero3">
                <span class="validation-icon">${formIcons.check}</span>
              </div>
            </div>
            <div class="form-field">
              <label>DNI</label>
              <div class="input-icon-wrapper" id="wrap-dni">
                <input type="text" id="usu-dni" class="modal-input" maxlength="8" placeholder="8 dígitos">
                <span class="validation-icon">${formIcons.check}</span>
              </div>
              <span class="help-text">Debe contener exactamente 8 números.</span>
            </div>
            <div class="form-field">
              <label>Nombre</label>
              <div class="input-icon-wrapper" id="wrap-nombre">
                <input type="text" id="usu-nombre" class="modal-input" placeholder="Ej. Carlos">
                <span class="validation-icon">${formIcons.check}</span>
              </div>
            </div>
            <div class="form-field">
              <label>Apellido</label>
              <div class="input-icon-wrapper" id="wrap-apellido">
                <input type="text" id="usu-apellido" class="modal-input" placeholder="Ej. Mendoza">
                <span class="validation-icon">${formIcons.check}</span>
              </div>
            </div>
            <div class="form-field form-field-full">
              <label>Contraseña</label>
              <div class="input-icon-wrapper" id="wrap-password">
                <input type="password" id="usu-password" class="modal-input" placeholder="Mínimo 6 caracteres">
                <span class="validation-icon">${formIcons.check}</span>
                <button type="button" class="password-toggle" onclick="togglePassword()">${formIcons.eye}</button>
              </div>
            </div>
            <div class="form-field form-field-full">
              <label>Rol en el sistema</label>
              <div class="custom-select-wrapper">
                <select id="usu-rol" class="custom-select">
                  <option value="MESERO">Mesero</option>
                  <option value="PREPARADOR">Preparador</option>
                  <option value="ADMINISTRADOR">Administrador</option>
                </select>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-modal cancel" onclick="closeModal()">Cancelar</button>
          <button class="btn-modal confirm" id="btn-crear-usuario">
            <span class="spinner"></span> Crear Integrante
          </button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') closeModal();
  });

  // Configurar validaciones en tiempo real
  configurarValidaciones();

  document.getElementById('btn-crear-usuario').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const codigo = document.getElementById('usu-codigo').value.trim();
    const password = document.getElementById('usu-password').value;
    const dni = document.getElementById('usu-dni').value.trim();
    const nombre = document.getElementById('usu-nombre').value.trim();
    const apellido = document.getElementById('usu-apellido').value.trim();
    const rol = document.getElementById('usu-rol').value;

    if (!codigo || !nombre || !apellido || !dni || !password) {
      return showToast('Complete todos los campos correctamente.', 'error');
    }

    btn.classList.add('loading');
    try {
      await httpClient.post('/api/admin/usuarios', { codigo, password, dni, nombre, apellido, rol });
      closeModal();
      showToast('Integrante creado exitosamente', 'success');
      loadUsuariosView();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      btn.classList.remove('loading');
    }
  });
};

window.togglePassword = function() {
  const input = document.getElementById('usu-password');
  const btn = document.querySelector('.password-toggle');
  if (input.type === 'password') {
    input.type = 'text';
    btn.innerHTML = formIcons.eyeOff;
  } else {
    input.type = 'password';
    btn.innerHTML = formIcons.eye;
  }
};

function configurarValidaciones() {
  const reglas = [
    { id: 'usu-codigo', wrap: 'wrap-codigo', valido: (v) => v.trim().length > 0 },
    { id: 'usu-dni', wrap: 'wrap-dni', valido: (v) => /^[0-9]{8}$/.test(v.trim()) },
    { id: 'usu-nombre', wrap: 'wrap-nombre', valido: (v) => v.trim().length > 0 },
    { id: 'usu-apellido', wrap: 'wrap-apellido', valido: (v) => v.trim().length > 0 },
    { id: 'usu-password', wrap: 'wrap-password', valido: (v) => v.length >= 6 }
  ];

  reglas.forEach(regla => {
    const input = document.getElementById(regla.id);
    const wrapper = document.getElementById(regla.wrap);
    
    input.addEventListener('input', () => {
      const valor = input.value;
      if (valor.length === 0) {
        wrapper.classList.remove('valid', 'invalid');
        input.classList.remove('valid', 'invalid');
        return;
      }

      if (regla.valido(valor)) {
        wrapper.classList.add('valid');
        wrapper.classList.remove('invalid');
        input.classList.add('valid');
        input.classList.remove('invalid');
        wrapper.querySelector('.validation-icon').innerHTML = formIcons.check;
      } else {
        wrapper.classList.add('invalid');
        wrapper.classList.remove('valid');
        input.classList.add('invalid');
        input.classList.remove('valid');
        wrapper.querySelector('.validation-icon').innerHTML = formIcons.error;
      }
    });
  });
}

// ... (El resto de funciones editarUsuario, cambiarPassword, eliminarUsuario se mantienen igual) ...
// Nota: Para no hacer el bloque tan largo, asumo que las funciones de editar/eliminar se mantienen del código anterior.

window.editarUsuario = function (id) {
  const u = buscarUsuario(id);
  if (!u) return;
  showModal('Editar Integrante', `
    ${campo('DNI', `<input type="text" id="usu-dni" class="modal-input" maxlength="8" value="${texto(u.dni)}">`)}
    ${campo('Nombre', `<input type="text" id="usu-nombre" class="modal-input" value="${texto(u.nombre)}">`)}
    ${campo('Apellido', `<input type="text" id="usu-apellido" class="modal-input" value="${texto(u.apellido)}">`)}
  `, 'Guardar Cambios', async () => {
    const dni = document.getElementById('usu-dni').value.trim();
    const nombre = document.getElementById('usu-nombre').value.trim();
    const apellido = document.getElementById('usu-apellido').value.trim();
    if (!nombre || !apellido) return showToast('Complete todos los campos.', 'error');
    if (!/^[0-9]{8}$/.test(dni)) return showToast('El DNI debe tener 8 dígitos.', 'error');
    try {
      await httpClient.put(`/api/admin/usuarios/${id}`, { dni, nombre, apellido });
      closeModal();
      showToast('Integrante actualizado', 'success');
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
  showModal('Eliminar Integrante', `
    <p style="color: var(--text-main); text-align: center;">¿Eliminar a <strong>${texto(u.nombre)} ${texto(u.apellido)}</strong>?</p>
    <p style="color: var(--danger); font-size: 0.85rem; text-align: center; margin-top: 0.5rem;">Esta acción no se puede deshacer.</p>
  `, 'Sí, Eliminar', async () => {
    try {
      await httpClient.delete(`/api/admin/usuarios/${id}`);
      closeModal();
      showToast('Integrante eliminado', 'success');
      loadUsuariosView();
    } catch (error) {
      showToast(error.message, 'error');
    }
  }, true);
};
