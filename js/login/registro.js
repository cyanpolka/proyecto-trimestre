// ============================================================================
// MÓDULO DE REGISTRO INICIAL DE CUENTA: js/login/registro.js
// Permite crear la primera cuenta en la pantalla de acceso cuando aún no
// existen usuarios registrados, e ingresa directo al Dashboard.
// ============================================================================

document.addEventListener('DOMContentLoaded', function () {
  const btnConfirmarRegistro = document.getElementById('btnConfirmarRegistro');
  const inputNuevoUsuario = document.getElementById('inputNuevoUsuario');
  const inputNuevaClave = document.getElementById('inputNuevaClave');
  const mensajeRegistro = document.getElementById('mensajeRegistroLogin');

  if (!btnConfirmarRegistro) return;

  btnConfirmarRegistro.addEventListener('click', function () {
    const nombreUsuario = String(inputNuevoUsuario?.value || '').trim();
    const claveUsuario = String(inputNuevaClave?.value || '');

    if (!nombreUsuario || !claveUsuario) {
      if (mensajeRegistro) {
        mensajeRegistro.textContent = 'Completa el nombre de usuario y la contraseña.';
      }
      return;
    }

    const cuentas = typeof window.obtenerCuentasLogin === 'function'
      ? window.obtenerCuentasLogin()
      : [];

    const existe = cuentas.some(
      c => String(c.usuario || '').trim().toLowerCase() === nombreUsuario.toLowerCase()
    );

    if (existe) {
      if (mensajeRegistro) {
        mensajeRegistro.textContent = 'Ese nombre de usuario ya está registrado.';
      }
      return;
    }

    const nuevaCuenta = {
      usuario: nombreUsuario,
      clave: claveUsuario,
      rol: cuentas.length === 0 ? 'administrador' : 'usuario'
    };

    cuentas.push(nuevaCuenta);

    if (typeof window.guardarCuentasLogin === 'function') {
      window.guardarCuentasLogin(cuentas);
    }

    if (inputNuevoUsuario) inputNuevoUsuario.value = '';
    if (inputNuevaClave) inputNuevaClave.value = '';
    if (mensajeRegistro) mensajeRegistro.textContent = '';

    if (typeof window.entrarAlSistemaConCuenta === 'function') {
      window.entrarAlSistemaConCuenta(nuevaCuenta);
    }
  });
});