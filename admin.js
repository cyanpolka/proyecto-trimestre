// ==========================================
// MÓDULO DE ADMINISTRADORES Y LIMPIEZA TOTAL
// ==========================================

const btnLimpiarBaseDatos = document.getElementById('btnLimpiarBaseDatos'); // Botón rojo limpiar base de datos
const spanCountDomiciliarios = document.getElementById('adminCountDomiciliarios'); // Contador domiciliarios
const spanCountProductos = document.getElementById('adminCountProductos'); // Contador productos
const spanCountMovimientos = document.getElementById('adminCountMovimientos'); // Contador movimientos
const spanCountOrdenes = document.getElementById('adminCountOrdenes'); // Contador órdenes

function actualizarContadoresAdmin() { // Actualiza contadores visibles en la pantalla de Administradores
    const totalDom = Array.isArray(domiciliarios) ? domiciliarios.length : 0; // Total domiciliarios en memoria
    const totalProd = Array.isArray(productos) ? productos.length : 0; // Total productos en memoria
    const totalMov = Array.isArray(movimientos) ? movimientos.length : 0; // Total movimientos en memoria
    const totalOrd = Array.isArray(ordenes) ? ordenes.length : 0; // Total órdenes en memoria

    if (spanCountDomiciliarios) spanCountDomiciliarios.textContent = String(totalDom); // Muestra total domiciliarios
    if (spanCountProductos) spanCountProductos.textContent = String(totalProd); // Muestra total productos
    if (spanCountMovimientos) spanCountMovimientos.textContent = String(totalMov); // Muestra total movimientos
    if (spanCountOrdenes) spanCountOrdenes.textContent = String(totalOrd); // Muestra total órdenes
}

function vaciarAlmacenamientoLocal() { // Elimina explícitamente las claves y limpia localStorage
    try {
        localStorage.removeItem('app_domiciliarios'); // Borra domiciliarios guardados
        localStorage.removeItem('app_productos'); // Borra productos guardados
        localStorage.removeItem('app_movimientos'); // Borra movimientos guardados
        localStorage.removeItem('app_ordenes'); // Borra órdenes guardadas
        localStorage.removeItem('app_facturas'); // Borra facturas guardadas
        localStorage.removeItem('app_tasa_cambio'); // Borra tasa guardada
        localStorage.clear(); // Vacía cualquier otra clave local asociada al origen
    } catch (error) {
        console.error('Error al limpiar localStorage:', error);
    }
}

function limpiarTodaLaBaseDeDatos() { // Solicita dos confirmaciones antes de borrar todos los datos locales
    const primeraConfirmacion = confirm(
        '⚠️ PRIMERA CONFIRMACIÓN:\n\n' +
        'Estás a punto de eliminar TODOS los datos guardados de forma local en esta aplicación ' +
        '(domiciliarios, inventario, entradas/salidas e historial de órdenes).\n\n' +
        '¿Deseas continuar?'
    );

    if (!primeraConfirmacion) {
        alert('Operación cancelada. No se eliminó ningún dato.');
        return;
    }

    const segundaConfirmacion = confirm(
        '🛑 SEGUNDA CONFIRMACIÓN (ÚLTIMA ADVERTENCIA):\n\n' +
        'Al aceptar, se borrará toda la información guardada localmente y la aplicación quedará como nueva.\n\n' +
        '¿Estás seguro de que deseas continuar?'
    );

    if (!segundaConfirmacion) {
        alert('Limpieza cancelada en la segunda confirmación. Tus datos siguen guardados.');
        return;
    }

    domiciliarios = []; // Vacía domiciliarios
    productos = []; // Vacía productos
    movimientos = []; // Vacía movimientos
    ordenes = []; // Vacía órdenes
    itemsOrdenActual = []; // Vacía ítems temporales de orden

    vaciarAlmacenamientoLocal(); // Borra datos guardados de forma local en el navegador

    if (typeof resetearFormularioDomiciliario === 'function') {
        resetearFormularioDomiciliario();
    }

    if (typeof cerrarEditorPrecioProducto === 'function') {
        cerrarEditorPrecioProducto();
    }

    if (typeof renderizarDomiciliarios === 'function') {
        renderizarDomiciliarios();
    }

    if (typeof renderizarInventario === 'function') {
        renderizarInventario();
    }

    if (typeof window.refrescarModuloOrdenes === 'function') {
        window.refrescarModuloOrdenes();
    }

    if (typeof window.refrescarModuloDashboard === 'function') {
        window.refrescarModuloDashboard();
    }

    if (typeof alternarPanelCrearOrden === 'function') {
        alternarPanelCrearOrden(false);
    }

    actualizarContadoresAdmin(); // Actualiza los contadores a 0

    alert('✅ Todos los datos guardados localmente han sido eliminados. La aplicación quedó como nueva.');
}

if (btnLimpiarBaseDatos) {
    btnLimpiarBaseDatos.addEventListener('click', function () {
        limpiarTodaLaBaseDeDatos();
    });
}

window.refrescarModuloAdmin = function () {
    actualizarContadoresAdmin();
};

actualizarContadoresAdmin();