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
} // Fin actualizarContadoresAdmin

function vaciarAlmacenamientoLocal() { // Elimina explícitamente las claves y limpia localStorage
    try { // Intenta borrar claves y limpiar localStorage
        localStorage.removeItem('app_domiciliarios'); // Borra domiciliarios guardados
        localStorage.removeItem('app_productos'); // Borra productos guardados
        localStorage.removeItem('app_movimientos'); // Borra movimientos guardados
        localStorage.removeItem('app_ordenes'); // Borra órdenes guardadas
        localStorage.clear(); // Vacía cualquier otra clave local asociada al origen
    } catch (error) { // Si el navegador restringe localStorage, informa sin romper la interfaz
        console.error('Error al limpiar localStorage:', error);
    }
} // Fin vaciarAlmacenamientoLocal

function limpiarTodaLaBaseDeDatos() { // Solicita dos confirmaciones antes de borrar todos los datos locales
    const primeraConfirmacion = confirm( // Primera consulta de confirmación
        '⚠️ PRIMERA CONFIRMACIÓN:\n\n' +
        'Estás a punto de eliminar TODOS los datos guardados de forma local en esta aplicación ' +
        '(domiciliarios, inventario, entradas/salidas e historial de órdenes).\n\n' +
        '¿Deseas continuar?'
    ); // Fin primer confirm

    if (!primeraConfirmacion) { // Si cancela en la primera pregunta
        alert('Operación cancelada. No se eliminó ningún dato.');
        return;
    }

    const segundaConfirmacion = confirm( // Segunda consulta de confirmación final
        '🛑 SEGUNDA CONFIRMACIÓN (ÚLTIMA ADVERTENCIA):\n\n' +
        'Al aceptar, se borrará toda la información guardada localmente y la aplicación quedará como nueva.\n\n' +
        '¿Estás seguro de que deseas continuar?'
    ); // Fin segundo confirm

    if (!segundaConfirmacion) { // Si cancela en la segunda pregunta
        alert('Limpieza cancelada en la segunda confirmación. Tus datos siguen guardados.');
        return;
    }

    // Ambas confirmaciones fueron aceptadas: vacía arreglos en memoria y borra almacenamiento local
    domiciliarios = []; // Vacía domiciliarios
    productos = []; // Vacía productos
    movimientos = []; // Vacía movimientos
    ordenes = []; // Vacía órdenes
    itemsOrdenActual = []; // Vacía ítems temporales de orden

    vaciarAlmacenamientoLocal(); // Borra datos guardados de forma local en el navegador

    if (typeof resetearFormularioDomiciliario === 'function') { // Limpia formulario de domiciliarios
        resetearFormularioDomiciliario();
    }

    if (typeof cerrarEditorPrecioProducto === 'function') { // Cierra editor de precio si estaba abierto
        cerrarEditorPrecioProducto();
    }

    if (typeof renderizarDomiciliarios === 'function') { // Redibuja tabla de domiciliarios vacía
        renderizarDomiciliarios();
    }

    if (typeof renderizarInventario === 'function') { // Redibuja inventario y movimientos vacíos
        renderizarInventario();
    }

    if (typeof window.refrescarModuloOrdenes === 'function') { // Redibuja historial y selectores de órdenes vacíos
        window.refrescarModuloOrdenes();
    }

    if (typeof alternarPanelCrearOrden === 'function') { // Cierra formulario de crear orden si estaba abierto
        alternarPanelCrearOrden(false);
    }

    actualizarContadoresAdmin(); // Actualiza los contadores a 0

    alert('✅ Todos los datos guardados localmente han sido eliminados. La aplicación quedó como nueva.'); // Confirma éxito
} // Fin limpiarTodaLaBaseDeDatos

if (btnLimpiarBaseDatos) { // Asigna evento al botón de limpiar base de datos
    btnLimpiarBaseDatos.addEventListener('click', function () {
        limpiarTodaLaBaseDeDatos();
    });
}

window.refrescarModuloAdmin = function () { // Permite actualizar contadores desde otros módulos
    actualizarContadoresAdmin();
};

actualizarContadoresAdmin(); // Carga contadores iniciales