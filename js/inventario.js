// ============================================================================
// MÓDULO DE INVENTARIO: inventario.js
// Controla submenú lateral, sub-vistas (Productos / Editor), buscador y filtros
// ============================================================================

const btnToggleSubmenuInv = document.getElementById('btnToggleSubmenuInv'); // Botón principal '📦 Ver Inventario' en la barra lateral
const submenuInventario = document.getElementById('submenuInventario'); // Contenedor desplegable de subopciones de inventario
const btnInvProductos = document.getElementById('btnInvProductos'); // Subbotón '📋 Productos'
const btnInvEditor = document.getElementById('btnInvEditor'); // Subbotón '🛠️ Registrar y Movimientos'

const vistaInvProductos = document.getElementById('vistaInvProductos'); // Contenedor de buscador, filtro de stock y tabla de productos
const vistaInvEditor = document.getElementById('vistaInvEditor'); // Contenedor de registro de producto y entradas/salidas
const btnIrRegistrarProducto = document.getElementById('btnIrRegistrarProducto'); // Botón '➕ Registrar Producto' dentro de Productos

const inputBuscarInvProducto = document.getElementById('buscarInvProducto'); // Campo de texto para buscar por ID, nombre, proveedor o notas
const selectFiltroInvEstado = document.getElementById('filtroInvEstado'); // Selector para filtrar por todos, disponibles o agotados

let subvistaInventarioActiva = 'productos'; // Guarda en memoria la sub-vista activa ('productos' o 'editor')

// Abre o cierra el submenú desplegable de 'Ver Inventario'
function alternarSubmenuInventario(forzarEstado) { // Recibe booleano opcional para forzar abierto/cerrado
    if (!submenuInventario || !btnToggleSubmenuInv) return; // Sale si faltan elementos en el HTML

    const debeAbrir = typeof forzarEstado === 'boolean' // Determina si debe abrirse o alternar el estado actual
        ? forzarEstado // Usa el booleano explícito si fue enviado
        : !submenuInventario.classList.contains('abierto'); // Invierte el estado actual de la clase 'abierto'

    submenuInventario.classList.toggle('abierto', debeAbrir); // Aplica o quita la clase 'abierto' en el submenú
    btnToggleSubmenuInv.setAttribute('aria-expanded', String(debeAbrir)); // Actualiza el atributo accesible de expansión
} // Cierra alternarSubmenuInventario

// Muestra una sub-vista de inventario ('productos' o 'editor') y oculta la otra
function mostrarSubvistaInventario(nombreSubvista, enfocarRegistro) { // Recibe sub-vista destino y flag para enfocar ID
    subvistaInventarioActiva = nombreSubvista === 'editor' ? 'editor' : 'productos'; // Normaliza el nombre de la sub-vista

    if (vistaInvProductos) { // Si existe la sub-vista de Productos
        vistaInvProductos.style.display = subvistaInventarioActiva === 'productos' ? 'block' : 'none'; // Muestra u oculta Productos
    } // Cierra comprobación de vistaInvProductos

    if (vistaInvEditor) { // Si existe la sub-vista editora
        vistaInvEditor.style.display = subvistaInventarioActiva === 'editor' ? 'block' : 'none'; // Muestra u oculta Registrar y Movimientos
    } // Cierra comprobación de vistaInvEditor

    if (subvistaInventarioActiva !== 'productos' && typeof cerrarEditorPrecioProducto === 'function') { // Si sale de Productos
        cerrarEditorPrecioProducto(); // Cierra el panel de edición de precio para evitar dejarlo abierto
    } // Cierra comprobación del editor de precio

    if (btnInvProductos) { // Si existe el subbotón Productos
        btnInvProductos.classList.toggle('activa', subvistaInventarioActiva === 'productos'); // Marca activo si corresponde
    } // Cierra comprobación de btnInvProductos

    if (btnInvEditor) { // Si existe el subbotón Registrar y Movimientos
        btnInvEditor.classList.toggle('activa', subvistaInventarioActiva === 'editor'); // Marca activo si corresponde
    } // Cierra comprobación de btnInvEditor

    if (subvistaInventarioActiva === 'editor' && enfocarRegistro) { // Si se abrió el editor desde 'Registrar Producto'
        const campoCodigo = document.getElementById('prodCodigoId'); // Busca el input del ID del producto
        if (campoCodigo) campoCodigo.focus(); // Coloca el cursor listo para escribir el nuevo ID
    } // Cierra comprobación de enfoque
} // Cierra mostrarSubvistaInventario

// Filtra el arreglo 'productos' según texto de búsqueda y estado de stock
function filtrarProductosInventario(textoBusqueda, estadoStock) { // Recibe consulta y filtro ('todos', 'disponibles', 'agotados')
    const consulta = String(textoBusqueda || '').trim().toLowerCase(); // Normaliza el texto buscado a minúsculas
    const estado = estadoStock || 'todos'; // Aplica 'todos' por defecto si no hay selección

    if (!Array.isArray(productos)) return []; // Devuelve arreglo vacío si 'productos' aún no está disponible

    return productos.filter(function (prod) { // Evalúa cada producto para determinar si permanece en el resultado
        const stockActual = Number(prod.stock || 0); // Convierte el stock a número seguro

        if (estado === 'disponibles' && stockActual <= 0) { // Excluye agotados cuando se filtra por disponibles
            return false; // Descarta producto sin stock
        } // Cierra filtro disponibles

        if (estado === 'agotados' && stockActual > 0) { // Excluye disponibles cuando se filtra por agotados
            return false; // Descarta producto con stock positivo
        } // Cierra filtro agotados

        if (!consulta) return true; // Si no hay texto escrito en el buscador, conserva el producto

        const textoBuscable = [ // Concatena campos relevantes para buscar por coincidencia parcial
            prod.codigoId, // Código del producto
            prod.nombre, // Nombre del producto
            prod.proveedor, // Nombre del proveedor
            prod.nota, // Nota general
            prod.notasMalEstado // Observaciones de mal estado
        ]
            .join(' ') // Une todos los campos separados por espacio
            .toLowerCase(); // Convierte a minúsculas para búsqueda insensible a mayúsculas

        return textoBuscable.includes(consulta); // Retorna true si la consulta aparece en el texto del producto
    }); // Cierra filter
} // Cierra filtrarProductosInventario

// Dibuja la tabla de productos filtrados y sincroniza el módulo de movimientos
function renderizarInventario() { // Declara la función principal de renderizado del inventario
    if (!tablaStock) return; // Sale si no existe la tabla de stock en el DOM

    const adminActivo = typeof window.esAdministrador === 'function' ? window.esAdministrador() : true; // Verifica permisos de administrador
    const textoActual = inputBuscarInvProducto ? inputBuscarInvProducto.value : ''; // Lee texto actual del buscador
    const estadoActual = selectFiltroInvEstado ? selectFiltroInvEstado.value : 'todos'; // Lee estado actual del filtro
    const productosFiltrados = filtrarProductosInventario(textoActual, estadoActual); // Obtiene lista filtrada

    tablaStock.innerHTML = ''; // Limpia filas anteriores antes de redibujar

    if (productosFiltrados.length === 0) { // Si no hay coincidencias con los filtros actuales
        const filaVacia = document.createElement('tr'); // Crea fila de aviso
        filaVacia.innerHTML = '<td colspan="8" style="text-align:center;color:#666;">No hay productos que coincidan con el filtro o búsqueda.</td>'; // Mensaje descriptivo
        tablaStock.appendChild(filaVacia); // Inserta fila en la tabla
    } else { // Si hay al menos un producto que coincide
        productosFiltrados.forEach(function (prod) { // Recorre cada producto filtrado
            const fila = document.createElement('tr'); // Crea fila para el producto
            const stockNum = Number(prod.stock || 0); // Stock numérico del producto
            const tieneMalEstado = prod.notasMalEstado && prod.notasMalEstado !== 'Ninguna'; // Verifica si tiene nota de mal estado
            const contenidoMalEstado = tieneMalEstado // Formatea celda de mal estado con alerta o 'Ninguna'
                ? `<span class="alerta-mal-estado">⚠️ ${prod.notasMalEstado}</span>` // Etiqueta de alerta
                : 'Ninguna'; // Texto neutro cuando no hay novedad

            const etiquetaEstadoStock = stockNum <= 0 // Indica visualmente si está agotado o disponible
                ? '<br><span class="alerta-mal-estado">Agotado</span>' // Etiqueta de agotado
                : '<br><small style="color:#1e7e34;font-weight:bold;">Disponible</small>'; // Etiqueta de disponible

            const tdId = document.createElement('td'); // Celda ID del producto
            tdId.innerHTML = `<strong>${prod.codigoId}</strong>`; // Muestra código en negrita

            const tdNombre = document.createElement('td'); // Celda nombre del producto
            tdNombre.innerHTML = `<strong>${prod.nombre}</strong>`; // Muestra nombre en negrita

            const tdProveedor = document.createElement('td'); // Celda proveedor
            tdProveedor.textContent = prod.proveedor; // Asigna texto del proveedor de forma segura

            const tdPrecio = document.createElement('td'); // Celda precio unitario
            tdPrecio.innerHTML = `<strong>$${Number(prod.precio || 0).toFixed(2)}</strong>`; // Muestra precio formateado a 2 decimales

            const tdStock = document.createElement('td'); // Celda stock disponible y estado
            tdStock.innerHTML = `<strong>${stockNum}</strong>${etiquetaEstadoStock}`; // Muestra cantidad y estado

            const tdNota = document.createElement('td'); // Celda nota del producto
            tdNota.textContent = prod.nota; // Asigna nota de forma segura

            const tdMalEstado = document.createElement('td'); // Celda notas en mal estado
            tdMalEstado.innerHTML = contenidoMalEstado; // Inserta estado de mal estado

            const tdAcciones = document.createElement('td'); // Celda acciones según rol
            if (adminActivo) { // Solo administradores pueden editar precios
                const btnPrecio = document.createElement('button'); // Crea botón editar precio
                btnPrecio.type = 'button'; // Evita envío accidental de formulario
                btnPrecio.className = 'btn-editar'; // Aplica estilo de botón de edición
                btnPrecio.textContent = '💲 Editar precio'; // Etiqueta visible del botón
                btnPrecio.addEventListener('click', function () { // Escucha clic para abrir panel de precio
                    abrirEditorPrecioProducto(prod.id); // Abre el editor de precio para este producto
                }); // Cierra listener del botón
                tdAcciones.appendChild(btnPrecio); // Agrega botón a la celda
            } else { // Usuarios no administradores solo ven lectura
                tdAcciones.textContent = 'Solo lectura'; // Indica restricción por rol
            } // Cierra comprobación de adminActivo

            fila.appendChild(tdId); // Agrega celda ID a la fila
            fila.appendChild(tdNombre); // Agrega celda nombre a la fila
            fila.appendChild(tdProveedor); // Agrega celda proveedor a la fila
            fila.appendChild(tdPrecio); // Agrega celda precio a la fila
            fila.appendChild(tdStock); // Agrega celda stock a la fila
            fila.appendChild(tdNota); // Agrega celda nota a la fila
            fila.appendChild(tdMalEstado); // Agrega celda mal estado a la fila
            fila.appendChild(tdAcciones); // Agrega celda acciones a la fila

            tablaStock.appendChild(fila); // Agrega fila completa a la tabla
        }); // Cierra forEach
    } // Cierra else de productosFiltrados

    if (typeof window.sincronizarMovimientosInventario === 'function') { // Si existe la función en script.js
        window.sincronizarMovimientosInventario(); // Actualiza selector e historial de movimientos sin sobrescribir filtros
    } // Cierra comprobación
} // Cierra renderizarInventario

// Al hacer clic en 'Ver Inventario', solo abre o cierra el submenú lateral sin cambiar de vista
if (btnToggleSubmenuInv) { // Verifica existencia del botón en el DOM
    btnToggleSubmenuInv.addEventListener('click', function (evento) { // Escucha clic en 'Ver Inventario'
        evento.preventDefault(); // Evita comportamiento por defecto
        alternarSubmenuInventario(); // Alterna el despliegue de las subopciones
    }); // Cierra listener
} // Cierra comprobación de btnToggleSubmenuInv

// Al hacer clic en 'Productos', activa la sección de inventario y muestra la sub-vista de stock
if (btnInvProductos) { // Verifica existencia del subbotón Productos
    btnInvProductos.addEventListener('click', function () { // Escucha clic en 'Productos'
        const titulo = '📦 Inventario — Productos'; // Título correspondiente a esta sub-vista
        if (typeof activarSeccion === 'function') { // Verifica que exista activarSeccion
            activarSeccion('secInventario', { // Activa la sección y persiste la vista
                botonActivo: btnInvProductos, // Resalta subbotón activo
                titulo: titulo // Actualiza encabezado y título de pestaña
            }); // Cierra activarSeccion
        } else if (tituloPantallaActual) { // Respaldo si activarSeccion no estuviera disponible
            tituloPantallaActual.textContent = titulo; // Actualiza barra superior
            document.title = `${titulo} — Gestión Local`; // Actualiza título del navegador
        } // Cierra comprobación
        mostrarSubvistaInventario('productos', false); // Muestra el listado filtrable de productos
        renderizarInventario(); // Redibuja la tabla con filtros vigentes
        if (typeof cambiarEstadoBarraLateral === 'function') { // Si existe control de barra lateral
            cambiarEstadoBarraLateral(false); // Cierra el menú lateral tras seleccionar
        } // Cierra comprobación
    }); // Cierra listener
} // Cierra comprobación de btnInvProductos

// Al hacer clic en 'Registrar y Movimientos', activa la sección de inventario y abre el editor
if (btnInvEditor) { // Verifica existencia del subbotón Registrar y Movimientos
    btnInvEditor.addEventListener('click', function () { // Escucha clic en 'Registrar y Movimientos'
        const titulo = '🛠️ Inventario — Registrar y Movimientos'; // Título correspondiente al modo editor
        if (typeof activarSeccion === 'function') { // Verifica que exista activarSeccion
            activarSeccion('secInventario', { // Activa la sección y persiste la vista
                botonActivo: btnInvEditor, // Resalta subbotón activo
                titulo: titulo // Actualiza encabezado y título de pestaña
            }); // Cierra activarSeccion
        } else if (tituloPantallaActual) { // Respaldo si activarSeccion no estuviera disponible
            tituloPantallaActual.textContent = titulo; // Actualiza barra superior
            document.title = `${titulo} — Gestión Local`; // Actualiza título del navegador
        } // Cierra comprobación
        mostrarSubvistaInventario('editor', false); // Muestra formularios de producto y movimientos
        if (typeof cambiarEstadoBarraLateral === 'function') { // Si existe control de barra lateral
            cambiarEstadoBarraLateral(false); // Cierra el menú lateral tras seleccionar
        } // Cierra comprobación
    }); // Cierra listener
} // Cierra comprobación de btnInvEditor

// Al pulsar 'Registrar Producto' desde la vista de stock, abre el submenú, cambia a editor y enfoca el ID
if (btnIrRegistrarProducto) { // Verifica existencia del botón en el DOM
    btnIrRegistrarProducto.addEventListener('click', function () { // Escucha clic en 'Registrar Producto'
        const titulo = '🛠️ Inventario — Registrar y Movimientos'; // Título del modo editor
        alternarSubmenuInventario(true); // Despliega el submenú de inventario
        mostrarSubvistaInventario('editor', true); // Cambia a la sub-vista editora y enfoca el código ID
        if (tituloPantallaActual) { // Si existe el título de la barra superior
            tituloPantallaActual.textContent = titulo; // Actualiza el encabezado
            document.title = `${titulo} — Gestión Local`; // Actualiza el título de la pestaña
        } // Cierra comprobación
    }); // Cierra listener
} // Cierra comprobación de btnIrRegistrarProducto

// Refiltra la tabla cada vez que el usuario escribe o borra en el buscador
if (inputBuscarInvProducto) { // Verifica existencia del campo de búsqueda
    inputBuscarInvProducto.addEventListener('input', function () { // Escucha cambios en el texto buscado
        renderizarInventario(); // Vuelve a filtrar y dibujar la tabla
    }); // Cierra listener
} // Cierra comprobación de inputBuscarInvProducto

// Refiltra la tabla cada vez que cambia el selector de estado de stock
if (selectFiltroInvEstado) { // Verifica existencia del selector de estado
    selectFiltroInvEstado.addEventListener('change', function () { // Escucha cambio de opción de filtro
        renderizarInventario(); // Vuelve a filtrar y dibujar la tabla
    }); // Cierra listener
} // Cierra comprobación de selectFiltroInvEstado

window.mostrarSubvistaInventario = mostrarSubvistaInventario; // Expone mostrarSubvistaInventario en window
window.alternarSubmenuInventario = alternarSubmenuInventario; // Expone alternarSubmenuInventario en window
window.renderizarTablaStockInventario = renderizarInventario; // Mantiene alias global de compatibilidad

mostrarSubvistaInventario('productos', false); // Deja visible inicialmente la sub-vista de Productos
renderizarInventario(); // Dibuja el estado inicial de la tabla de stock