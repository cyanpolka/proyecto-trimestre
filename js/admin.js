// ============================================================================
// MÓDULO DE ADMINISTRACIÓN: js/admin.js
// Aislado en un bloque para evitar colisiones de identificadores globales
// y permitir restablecer la base de datos local con doble confirmación.
// ============================================================================

{
  const spanCountDom = document.getElementById('adminCountDomiciliarios');
  const spanCountProd = document.getElementById('adminCountProductos');
  const spanCountMov = document.getElementById('adminCountMovimientos');
  const spanCountOrd = document.getElementById('adminCountOrdenes');
  const btnLimpiarBd = document.getElementById('btnLimpiarBaseDatos');

  /**
   * Actualiza los contadores numéricos de registros almacenados en el navegador.
   */
  function actualizarContadoresAdmin() {
    const listaDom = Array.isArray(window.domiciliarios)
      ? window.domiciliarios
      : (typeof domiciliarios !== 'undefined' ? domiciliarios : []);

    const listaProd = Array.isArray(window.productos)
      ? window.productos
      : (typeof productos !== 'undefined' ? productos : []);

    const listaMov = Array.isArray(window.movimientos)
      ? window.movimientos
      : (typeof movimientos !== 'undefined' ? movimientos : []);

    const listaOrd = Array.isArray(window.ordenes)
      ? window.ordenes
      : (typeof ordenes !== 'undefined' ? ordenes : []);

    if (spanCountDom) spanCountDom.textContent = String(listaDom.length);
    if (spanCountProd) spanCountProd.textContent = String(listaProd.length);
    if (spanCountMov) spanCountMov.textContent = String(listaMov.length);
    if (spanCountOrd) spanCountOrd.textContent = String(listaOrd.length);
  }

  /**
   * Ejecuta un reinicio completo de los datos operativos tras doble confirmación.
   */
  function limpiarTodaLaBaseDatos() {
    if (typeof window.esAdministrador === 'function' && !window.esAdministrador()) {
      alert('⛔ Solo un Administrador puede restablecer toda la base de datos.');
      return;
    }

    const primeraConfirmacion = confirm(
      '⚠️ PRIMERA CONFIRMACIÓN: Se eliminarán domiciliarios, productos, movimientos, órdenes, proveedores y cuentas de compra en este navegador. ¿Deseas continuar?'
    );
    if (!primeraConfirmacion) return;

    const segundaConfirmacion = confirm(
      '🚨 SEGUNDA CONFIRMACIÓN: Esta acción no se puede deshacer y dejará los datos operativos en cero. ¿Confirmas borrar todo?'
    );
    if (!segundaConfirmacion) return;

    const clavesOperativas = [
      'app_domiciliarios',
      'app_productos',
      'app_movimientos',
      'app_ordenes',
      'nexstock_proveedores',
      'nexstock_ordenes_compra',
      'nexstock_inventario_proveedores'
    ];

    clavesOperativas.forEach(clave => localStorage.removeItem(clave));

    if (typeof domiciliarios !== 'undefined') {
      domiciliarios.length = 0;
    }
    if (typeof productos !== 'undefined') {
      productos.length = 0;
    }
    if (typeof movimientos !== 'undefined') {
      movimientos.length = 0;
    }
    if (typeof ordenes !== 'undefined') {
      ordenes.length = 0;
    }

    window.domiciliarios = [];
    window.productos = [];
    window.movimientos = [];
    window.ordenes = [];

    if (typeof renderizarDomiciliarios === 'function') renderizarDomiciliarios();
    if (typeof renderizarInventario === 'function') renderizarInventario();
    if (typeof sincronizarMovimientosInventario === 'function') sincronizarMovimientosInventario();
    if (typeof window.refrescarModuloOrdenes === 'function') window.refrescarModuloOrdenes();
    if (typeof window.refrescarModuloClientes === 'function') window.refrescarModuloClientes();
    if (typeof window.refrescarModuloDashboard === 'function') window.refrescarModuloDashboard();
    if (typeof window.refrescarModuloProveedores === 'function') window.refrescarModuloProveedores();
    actualizarContadoresAdmin();

    alert('✅ La base de datos operativa local ha sido restablecida.');
  }

  if (btnLimpiarBd) {
    btnLimpiarBd.addEventListener('click', limpiarTodaLaBaseDatos);
  }

  window.refrescarModuloAdmin = actualizarContadoresAdmin;
  actualizarContadoresAdmin();
}