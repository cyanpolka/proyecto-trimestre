// ============================================================================
// 1. ESTADO INICIAL (CARGA DESDE LOCALSTORAGE)
// ============================================================================
let domiciliarios = JSON.parse(localStorage.getItem('app_domiciliarios')) || []; // Carga la lista de domiciliarios guardados
let productos = JSON.parse(localStorage.getItem('app_productos')) || []; // Carga la lista de productos del inventario
let movimientos = JSON.parse(localStorage.getItem('app_movimientos')) || []; // Carga el historial de entradas y salidas

productos = productos.map(function (prod, index) { // Normaliza cada producto para garantizar campos válidos
    return { // Devuelve el objeto normalizado del producto
        ...prod, // Conserva propiedades previas del producto
        id: prod.id ? String(prod.id) : String(Date.now() + index), // Asegura un identificador único en texto
        codigoId: prod.codigoId || `PROD-${String(index + 1).padStart(3, '0')}`, // Asigna código si faltara
        nombre: prod.nombre || 'Sin nombre', // Garantiza un nombre legible
        proveedor: prod.proveedor || '-', // Asigna guion si no tiene proveedor
        precio: Number.isFinite(Number(prod.precio)) ? Number(prod.precio) : 0, // Convierte el precio a número seguro
        stock: Number.isFinite(Number(prod.stock)) ? Number(prod.stock) : 0, // Convierte el stock a número seguro
        nota: prod.nota || '-', // Asigna guion si no tiene nota
        notasMalEstado: prod.notasMalEstado || 'Ninguna' // Valor por defecto para novedades de estado
    }; // Cierra objeto del producto
}); // Cierra map de productos

function obtenerLetraCedula(tipoCedula) { // Convierte el tipo de documento en su letra inicial (V, E o J)
    if (tipoCedula === 'Extranjero') return 'E'; // Retorna E para extranjeros
    if (tipoCedula === 'Jurídico') return 'J'; // Retorna J para personas jurídicas
    return 'V'; // Retorna V por defecto para venezolanos
} // Cierra obtenerLetraCedula

domiciliarios = domiciliarios.map(function (dom, index) { // Normaliza cada domiciliario guardado
    const tipoCedula = dom.tipoCedula || 'Venezolano'; // Tipo de documento por defecto
    const numeroCedula = dom.numeroCedula || dom.cedula || '-'; // Número de cédula limpio
    const cedulaCompleta = dom.cedulaCompleta || (numeroCedula !== '-' ? `${obtenerLetraCedula(tipoCedula)}-${numeroCedula}` : '-'); // Formato letra-número

    return { // Devuelve el objeto normalizado del domiciliario
        ...dom, // Conserva propiedades existentes
        id: dom.id ? String(dom.id) : String(Date.now() + index), // Asegura ID en formato cadena
        tipoCedula: tipoCedula, // Guarda tipo de cédula normalizado
        numeroCedula: numeroCedula, // Guarda número sin prefijo
        cedulaCompleta: cedulaCompleta, // Guarda cédula formateada
        imgCedula: dom.imgCedula || '', // Imagen base64 de cédula o vacío
        edad: dom.edad || '-', // Edad del domiciliario
        correo: dom.correo || '-', // Correo electrónico
        licencia: dom.licencia || 'No especificado', // Estado de licencia de conducir
        imgLicencia: dom.imgLicencia || '', // Imagen base64 de licencia
        vehiculo: dom.vehiculo || '-', // Tipo de vehículo asignado
        carnetCirculacion: dom.carnetCirculacion || 'No especificado', // Estado de carnet de circulación
        imgCarnetCirculacion: dom.imgCarnetCirculacion || '', // Imagen base64 de carnet
        rcv: dom.rcv || 'No especificado', // Estado de póliza RCV
        imgRcv: dom.imgRcv || '', // Imagen base64 de RCV
        tieneEnfermedad: dom.tieneEnfermedad || 'No', // Indicador de condición médica
        detalleEnfermedad: dom.detalleEnfermedad || 'Ninguna', // Detalle médico si aplica
        certMedico: dom.certMedico || 'No especificado', // Estado del certificado médico
        imgCertMedico: dom.imgCertMedico || '' // Imagen base64 del certificado médico
    }; // Cierra objeto del domiciliario
}); // Cierra map de domiciliarios

// ============================================================================
// 2. BARRA LATERAL EXTENSIBLE, NAVEGACIÓN Y CONTROL DE ACCESO POR ROL
// ============================================================================
const btnAbrirMenuLateral = document.getElementById('btnAbrirMenuLateral'); // Botón hamburguesa de la barra superior
const btnCerrarMenuLateral = document.getElementById('btnCerrarMenuLateral'); // Botón X dentro del menú lateral
const barraLateral = document.getElementById('barraLateral'); // Contenedor del cajón lateral izquierdo
const overlayLateral = document.getElementById('overlayLateral'); // Capa oscura de fondo cuando el menú está abierto
const tituloPantallaActual = document.getElementById('tituloPantallaActual'); // Título dinámico en el encabezado

const botonesPestana = document.querySelectorAll('.btn-pestana'); // Botones de navegación dentro de la barra lateral
const secciones = document.querySelectorAll('.seccion'); // Todas las vistas/módulos principales de la aplicación

function cambiarEstadoBarraLateral(abrir) { // Muestra u oculta el menú lateral y su fondo oscuro
    if (!barraLateral || !overlayLateral) return; // Sale si no existen los elementos en el DOM
    if (abrir) { // Si se solicita abrir el menú
        barraLateral.classList.add('abierta'); // Desliza el menú hacia la pantalla
        overlayLateral.classList.add('visible'); // Activa el fondo oscuro
    } else { // Si se solicita cerrar el menú
        barraLateral.classList.remove('abierta'); // Oculta el menú hacia la izquierda
        overlayLateral.classList.remove('visible'); // Oculta el fondo oscuro
    } // Cierra condicional abrir/cerrar
} // Cierra cambiarEstadoBarraLateral

function activarSeccion(idObjetivo, opcionesNavegacion) { // Cambia el módulo visible y actualiza permisos y datos
    // Impide acceder al panel de Administradores si el rol activo no es administrador
    if (idObjetivo === 'secAdministradores' && typeof window.esAdministrador === 'function' && !window.esAdministrador()) { // Valida permiso de admin
        idObjetivo = 'secOrdenes'; // Redirige a la vista segura de Órdenes
    } // Cierra validación de rol para Administradores

    if (typeof guardarSeccionActiva === 'function') { // Verifica que exista guardarSeccionActiva definida en login.js
        guardarSeccionActiva(idObjetivo); // Guarda el ID real de la sección que se va a activar
    } // Cierra comprobación de guardarSeccionActiva

    const opts = opcionesNavegacion || {}; // Inicializa objeto de opciones opcionales
    botonesPestana.forEach(b => b.classList.remove('activa')); // Quita el resaltado activo de todos los botones
    secciones.forEach(s => s.classList.remove('activa')); // Oculta todas las secciones del contenedor

    const seccionElegida = document.getElementById(idObjetivo); // Busca la sección solicitada por ID
    if (seccionElegida) { // Si la sección existe en el HTML
        seccionElegida.classList.add('activa'); // La hace visible en pantalla
    } // Cierra comprobación de seccionElegida

    if (opts.botonActivo) { // Si se pasó directamente el botón pulsado
        opts.botonActivo.classList.add('activa'); // Marca ese botón como activo
    } else { // Si se navegó por código sin botón directo
        const botonCorrespondiente = document.querySelector(`.btn-pestana[data-seccion="${idObjetivo}"]`); // Busca su botón asociado
        if (botonCorrespondiente) botonCorrespondiente.classList.add('activa'); // Marca el botón correspondiente
    } // Cierra asignación de botón activo

    if (opts.titulo && tituloPantallaActual) { // Si se definió un título para la pantalla
        tituloPantallaActual.textContent = opts.titulo; // Actualiza el encabezado superior
        document.title = `${opts.titulo} — Gestión Local`; // Actualiza el título de la pestaña del navegador
    } // Cierra actualización de título

    if (idObjetivo === 'secDashboard' && typeof window.refrescarModuloDashboard === 'function') { // Si entra al Dashboard
        window.refrescarModuloDashboard(); // Recalcula divisas, bolívares y conversión al cambio
    } // Cierra refresco de Dashboard

    if (idObjetivo === 'secOrdenes') { // Si entra al módulo de Órdenes
        if (typeof window.refrescarModuloOrdenes === 'function') { // Verifica que el módulo esté cargado
            window.refrescarModuloOrdenes(); // Actualiza selectores e historial de órdenes
        } // Cierra refresco de Órdenes
        if (typeof alternarPanelCrearOrden === 'function') { // Verifica función de despliegue del formulario
            alternarPanelCrearOrden(Boolean(opts.abrirCrearOrden)); // Abre o cierra el formulario según el botón pulsado
        } // Cierra control de panel crear orden
    } // Cierra bloque secOrdenes

    if (idObjetivo === 'secAdministradores' && typeof window.refrescarModuloAdmin === 'function') { // Si entra a Administradores
        window.refrescarModuloAdmin(); // Actualiza los contadores de registros guardados
    } // Cierra refresco de Administradores
} // Cierra activarSeccion

if (btnAbrirMenuLateral) { // Escucha clic en el botón de menú superior
    btnAbrirMenuLateral.addEventListener('click', function () { // Define manejador del clic
        const estaAbierta = barraLateral && barraLateral.classList.contains('abierta'); // Verifica estado actual
        cambiarEstadoBarraLateral(!estaAbierta); // Alterna entre abrir y cerrar
    }); // Cierra listener
} // Cierra comprobación de btnAbrirMenuLateral

if (btnCerrarMenuLateral) { // Escucha clic en el botón cerrar del menú lateral
    btnCerrarMenuLateral.addEventListener('click', function () { // Define manejador del clic
        cambiarEstadoBarraLateral(false); // Cierra el menú lateral
    }); // Cierra listener
} // Cierra comprobación de btnCerrarMenuLateral

if (overlayLateral) { // Escucha clic fuera del menú (sobre la capa oscura)
    overlayLateral.addEventListener('click', function () { // Define manejador del clic
        cambiarEstadoBarraLateral(false); // Cierra el menú lateral
    }); // Cierra listener
} // Cierra comprobación de overlayLateral

botonesPestana.forEach(function (boton) { // Asigna navegación a cada opción del menú lateral
    boton.addEventListener('click', function () { // Escucha clic en el botón de pestaña
        const idObjetivo = boton.getAttribute('data-seccion'); // Obtiene el ID de la sección destino
        const abrirCrear = boton.getAttribute('data-abrir-crear') === 'true'; // Verifica si debe abrir Crear Orden
        const titulo = boton.getAttribute('data-titulo') || boton.textContent.trim(); // Obtiene el título de la vista

        activarSeccion(idObjetivo, { // Activa la sección seleccionada
            botonActivo: boton, // Pasa el botón pulsado
            abrirCrearOrden: abrirCrear, // Indica si despliega formulario de orden
            titulo: titulo // Pasa el título correspondiente
        }); // Cierra activarSeccion

        cambiarEstadoBarraLateral(false); // Cierra el cajón lateral después de navegar
    }); // Cierra listener
}); // Cierra forEach de botonesPestana

// ============================================================================
// 3. REFERENCIAS Y UTILIDADES DE IMÁGENES
// ============================================================================
const formDomiciliario = document.getElementById('formDomiciliario'); // Formulario de registro/edición de domiciliario
const tablaDomiciliarios = document.getElementById('tablaDomiciliarios'); // Cuerpo de tabla de domiciliarios
const inputEditandoId = document.getElementById('domEditandoId'); // Campo oculto con ID en edición
const tituloFormDom = document.getElementById('tituloFormDom'); // Título del formulario de domiciliarios
const btnGuardarDom = document.getElementById('btnGuardarDom'); // Botón guardar/actualizar domiciliario
const btnCancelarDom = document.getElementById('btnCancelarDom'); // Botón cancelar edición

const selectTipoCedula = document.getElementById('domTipoCedula'); // Selector de nacionalidad/tipo V, E, J
const inputCedula = document.getElementById('domCedula'); // Campo numérico de cédula

const selectTieneEnfermedad = document.getElementById('domTieneEnfermedad'); // Selector Sí/No enfermedad
const inputDetalleEnfermedad = document.getElementById('domDetalleEnfermedad'); // Campo texto detalle enfermedad

const inputImgCedula = document.getElementById('imgCedula'); // Input archivo imagen de cédula
const previewCedula = document.getElementById('previewCedula'); // Vista previa de cédula

const inputImgLicencia = document.getElementById('imgLicencia'); // Input archivo imagen de licencia
const previewLicencia = document.getElementById('previewLicencia'); // Vista previa de licencia

const inputImgCarnetCirculacion = document.getElementById('imgCarnetCirculacion'); // Input archivo carnet circulación
const previewCarnetCirculacion = document.getElementById('previewCarnetCirculacion'); // Vista previa carnet circulación

const inputImgRcv = document.getElementById('imgRcv'); // Input archivo RCV
const previewRcv = document.getElementById('previewRcv'); // Vista previa RCV

const inputImgCertMedico = document.getElementById('imgCertMedico'); // Input archivo certificado médico
const previewCertMedico = document.getElementById('previewCertMedico'); // Vista previa certificado médico

let fotoCedulaActual = ''; // Almacena temporalmente el DataURL de la cédula cargada
let fotoLicenciaActual = ''; // Almacena temporalmente el DataURL de la licencia cargada
let fotoCarnetCirculacionActual = ''; // Almacena temporalmente el DataURL del carnet cargado
let fotoRcvActual = ''; // Almacena temporalmente el DataURL del RCV cargado
let fotoCertMedicoActual = ''; // Almacena temporalmente el DataURL del certificado médico cargado

function leerImagenComoDataURL(inputArchivo, elementoPreview, callback) { // Convierte un archivo de imagen en Base64 DataURL
    const archivo = inputArchivo.files[0]; // Obtiene el primer archivo seleccionado

    if (!archivo) { // Si no se seleccionó ningún archivo
        callback(''); // Devuelve cadena vacía
        return; // Termina ejecución
    } // Cierra comprobación de archivo vacío

    if (!archivo.type.startsWith('image/')) { // Valida que el MIME sea de imagen
        alert('Por favor selecciona un archivo de imagen válido (JPG, PNG, etc.).'); // Muestra alerta al usuario
        inputArchivo.value = ''; // Limpia el input de archivo
        callback(''); // Devuelve cadena vacía
        return; // Termina ejecución
    } // Cierra validación de tipo imagen

    const lector = new FileReader(); // Crea instancia de FileReader para leer el archivo local

    lector.onload = function (e) { // Cuando finaliza la lectura del archivo
        const dataURL = e.target.result; // Extrae la cadena DataURL resultante
        elementoPreview.src = dataURL; // Asigna la imagen a la miniatura de vista previa
        elementoPreview.style.display = 'block'; // Hace visible la miniatura
        callback(dataURL); // Entrega el DataURL a la función receptora
    }; // Cierra lector.onload

    lector.readAsDataURL(archivo); // Inicia la lectura como DataURL
} // Cierra leerImagenComoDataURL

inputImgCedula.addEventListener('change', function () { // Detecta selección de foto de cédula
    leerImagenComoDataURL(inputImgCedula, previewCedula, function (resultado) { // Lee archivo de cédula
        fotoCedulaActual = resultado; // Guarda DataURL de cédula
    }); // Cierra callback
}); // Cierra listener

inputImgLicencia.addEventListener('change', function () { // Detecta selección de foto de licencia
    leerImagenComoDataURL(inputImgLicencia, previewLicencia, function (resultado) { // Lee archivo de licencia
        fotoLicenciaActual = resultado; // Guarda DataURL de licencia
    }); // Cierra callback
}); // Cierra listener

inputImgCarnetCirculacion.addEventListener('change', function () { // Detecta selección de foto de carnet
    leerImagenComoDataURL(inputImgCarnetCirculacion, previewCarnetCirculacion, function (resultado) { // Lee archivo de carnet
        fotoCarnetCirculacionActual = resultado; // Guarda DataURL de carnet
    }); // Cierra callback
}); // Cierra listener

inputImgRcv.addEventListener('change', function () { // Detecta selección de foto de RCV
    leerImagenComoDataURL(inputImgRcv, previewRcv, function (resultado) { // Lee archivo de RCV
        fotoRcvActual = resultado; // Guarda DataURL de RCV
    }); // Cierra callback
}); // Cierra listener

inputImgCertMedico.addEventListener('change', function () { // Detecta selección de foto de certificado médico
    leerImagenComoDataURL(inputImgCertMedico, previewCertMedico, function (resultado) { // Lee archivo de certificado
        fotoCertMedicoActual = resultado; // Guarda DataURL de certificado médico
    }); // Cierra callback
}); // Cierra listener

function abrirImagenGrande(dataURL, titulo) { // Abre una imagen en una nueva pestaña a tamaño completo
    if (!dataURL) return; // Sale si no hay imagen disponible
    const ventana = window.open('', '_blank'); // Abre una pestaña en blanco
    if (ventana) { // Si el navegador permitió abrir la pestaña
        ventana.document.write( // Escribe visor oscuro centrado con la imagen
            '<title>' + titulo + '</title>' +
            '<body style="margin:0;background:#111;display:flex;justify-content:center;align-items:center;min-height:100vh;">' +
            '<img src="' + dataURL + '" alt="' + titulo + '" style="max-width:95%;max-height:95vh;border-radius:8px;">' +
            '</body>'
        ); // Cierra document.write
    } // Cierra comprobación de ventana
} // Cierra abrirImagenGrande

// ============================================================================
// 4. GENERADOR DE ARCHIVO .PDF CON IMÁGENES INCRUSTADAS
// ============================================================================
function limpiarTextoPDF(texto) { // Limpia tildes y caracteres especiales para compatibilidad PDF Type1
    return String(texto ?? '') // Convierte a texto seguro
        .normalize('NFD') // Descompone caracteres acentuados
        .replace(/[\u0300-\u036f]/g, '') // Elimina marcas diacríticas
        .replace(/ñ/g, 'n') // Reemplaza eñe minúscula
        .replace(/Ñ/g, 'N') // Reemplaza eñe mayúscula
        .replace(/[^\x20-\x7E]/g, '') // Filtra caracteres fuera de ASCII imprimible
        .replace(/\\/g, '\\\\') // Escapa barras invertidas
        .replace(/\(/g, '\\(') // Escapa paréntesis de apertura
        .replace(/\)/g, '\\)'); // Escapa paréntesis de cierre
} // Cierra limpiarTextoPDF

function limpiarNombreArchivo(nombre) { // Genera un nombre de archivo seguro sin espacios ni símbolos
    const limpio = String(nombre || 'archivo') // Convierte a cadena base
        .normalize('NFD') // Descompone tildes
        .replace(/[\u0300-\u036f]/g, '') // Elimina marcas diacríticas
        .replace(/[^a-zA-Z0-9_-]+/g, '_') // Sustituye caracteres no válidos por guion bajo
        .replace(/^_+|_+$/g, ''); // Elimina guiones bajos al inicio y al final
    return limpio || 'archivo'; // Retorna nombre limpio o respaldo
} // Cierra limpiarNombreArchivo

function textoABytes(texto) { // Convierte una cadena ASCII en arreglo de bytes Uint8Array
    const bytes = new Uint8Array(texto.length); // Reserva buffer del tamaño del texto
    for (let i = 0; i < texto.length; i++) { // Recorre cada carácter
        bytes[i] = texto.charCodeAt(i) & 0xff; // Escribe el byte correspondiente
    } // Cierra bucle for
    return bytes; // Devuelve el arreglo binario
} // Cierra textoABytes

function concatenarBytes(listaArreglos) { // Une múltiples Uint8Array en un único buffer binario
    let longitudTotal = 0; // Acumulador de longitud total
    listaArreglos.forEach(arr => longitudTotal += arr.length); // Suma tamaños individuales

    const resultado = new Uint8Array(longitudTotal); // Crea buffer final
    let desplazamiento = 0; // Puntero de escritura
    listaArreglos.forEach(arr => { // Recorre cada fragmento
        resultado.set(arr, desplazamiento); // Copia bytes en la posición actual
        desplazamiento += arr.length; // Avanza el puntero
    }); // Cierra forEach
    return resultado; // Devuelve el archivo binario ensamblado
} // Cierra concatenarBytes

function prepararImagenParaPDF(dataURL) { // Convierte y redimensiona una imagen a JPEG binario para incrustar en PDF
    return new Promise(function (resolve) { // Devuelve promesa asíncrona
        if (!dataURL) { // Si no hay DataURL
            resolve(null); // Resuelve nulo
            return; // Finaliza
        } // Cierra comprobación

        const img = new Image(); // Crea elemento de imagen en memoria
        img.onload = function () { // Cuando la imagen carga
            const maxAncho = 900; // Ancho máximo permitido para optimizar peso
            let ancho = img.width; // Ancho original
            let alto = img.height; // Alto original

            if (ancho > maxAncho) { // Si excede el ancho máximo
                alto = Math.round((alto * maxAncho) / ancho); // Escala alto proporcionalmente
                ancho = maxAncho; // Ajusta ancho al máximo
            } // Cierra escalado

            const canvas = document.createElement('canvas'); // Crea lienzo temporal
            canvas.width = ancho; // Define ancho del canvas
            canvas.height = alto; // Define alto del canvas

            const ctx = canvas.getContext('2d'); // Obtiene contexto 2D
            ctx.fillStyle = '#FFFFFF'; // Fondo blanco para transparencias PNG
            ctx.fillRect(0, 0, ancho, alto); // Pinta fondo blanco
            ctx.drawImage(img, 0, 0, ancho, alto); // Dibuja la imagen escalada

            const jpegDataURL = canvas.toDataURL('image/jpeg', 0.85); // Exporta como JPEG calidad 85%
            const base64 = jpegDataURL.split(',')[1]; // Extrae la porción Base64
            const binarioStr = atob(base64); // Decodifica Base64 a cadena binaria
            const bytesJPEG = new Uint8Array(binarioStr.length); // Crea buffer de bytes

            for (let i = 0; i < binarioStr.length; i++) { // Recorre cada byte decodificado
                bytesJPEG[i] = binarioStr.charCodeAt(i); // Almacena byte en Uint8Array
            } // Cierra bucle for

            resolve({ // Devuelve objeto con datos binarios y dimensiones
                bytes: bytesJPEG,
                width: ancho,
                height: alto
            }); // Cierra resolve
        }; // Cierra img.onload

        img.onerror = function () { // Si ocurre error al cargar la imagen
            resolve(null); // Resuelve nulo sin detener el PDF
        }; // Cierra img.onerror

        img.src = dataURL; // Dispara la carga de la imagen
    }); // Cierra Promise
} // Cierra prepararImagenParaPDF

async function descargarPDFDomiciliario(id) { // Construye y descarga el expediente PDF de 2 páginas de un domiciliario
    const dom = domiciliarios.find(d => d.id === id); // Busca el domiciliario por ID
    if (!dom) return; // Sale si no existe

    const textoEnfermedad = dom.tieneEnfermedad === 'Sí' // Formatea condición médica
        ? `Si (${dom.detalleEnfermedad})`
        : 'No';

    const [jpegCedula, jpegLicencia, jpegCarnet, jpegRcv, jpegCertMedico] = await Promise.all([ // Prepara todas las imágenes en paralelo
        prepararImagenParaPDF(dom.imgCedula),
        prepararImagenParaPDF(dom.imgLicencia),
        prepararImagenParaPDF(dom.imgCarnetCirculacion),
        prepararImagenParaPDF(dom.imgRcv),
        prepararImagenParaPDF(dom.imgCertMedico)
    ]); // Cierra Promise.all

    const lineasPagina1 = [ // Líneas de texto de la página 1 (datos del expediente)
        'EXPEDIENTE DE TRABAJADOR (DOMICILIARIO)',
        '==================================================================',
        `Fecha de registro: ${dom.fecha || '-'}`,
        `ID interno: ${dom.id}`,
        '',
        '1. IDENTIDAD Y CONTACTO',
        `Nombre completo: ${dom.nombre}`,
        `Cedula: ${dom.cedulaCompleta} (${dom.tipoCedula})`,
        `Edad: ${dom.edad} anos`,
        `Telefono: ${dom.telefono}`,
        `Correo electronico: ${dom.correo}`,
        '',
        '2. LICENCIA, VEHICULO Y DOCUMENTACION VEHICULAR',
        `Licencia de conducir: ${dom.licencia}`,
        `Vehiculo de reparto: ${dom.vehiculo}`,
        `Carnet de circulacion: ${dom.carnetCirculacion}`,
        `RCV (Seguro de Responsabilidad Civil): ${dom.rcv}`,
        '',
        '3. SALUD Y CERTIFICADO MEDICO',
        `Enfermedad o condicion medica: ${textoEnfermedad}`,
        `Certificado medico: ${dom.certMedico}`,
        '',
        '------------------------------------------------------------------',
        'Nota: Los soportes visuales adjuntos se muestran en la Pagina 2.'
    ]; // Cierra lineasPagina1

    let streamPag1 = 'BT\n/F1 11 Tf\n50 745 Td\n16 TL\n'; // Inicia bloque de texto PDF en página 1
    lineasPagina1.forEach(function (linea, idx) { // Recorre cada línea
        const seguro = limpiarTextoPDF(linea); // Limpia texto para PDF
        if (idx === 0) { // Título principal en fuente mayor
            streamPag1 += `/F1 15 Tf\n(${seguro}) Tj\n/F1 11 Tf\nT*\n`;
        } else { // Líneas normales
            streamPag1 += `(${seguro}) Tj\nT*\n`;
        } // Cierra condicional de título
    }); // Cierra forEach
    streamPag1 += 'ET\n'; // Cierra bloque de texto de página 1

    const tarjetasDocumentos = [ // Lista de recuadros de imágenes para página 2
        { titulo: `1. Cedula (${dom.cedulaCompleta})`, img: jpegCedula },
        { titulo: `2. Licencia (${dom.licencia})`, img: jpegLicencia },
        { titulo: `3. Carnet Circulacion (${dom.carnetCirculacion})`, img: jpegCarnet },
        { titulo: `4. RCV (${dom.rcv})`, img: jpegRcv },
        { titulo: `5. Certificado Medico (${dom.certMedico})`, img: jpegCertMedico }
    ]; // Cierra tarjetasDocumentos

    let streamPag2 = 'BT\n/F1 14 Tf\n50 755 Td\n(4. SOPORTES VISUALES Y DOCUMENTOS ADJUNTOS) Tj\nET\n'; // Encabezado página 2

    const anchoCaja = 240; // Ancho de cada marco de documento
    const altoCaja = 185; // Alto de cada marco de documento
    const margenIzq = 50; // Margen izquierdo de la cuadrícula
    const separacionX = 270; // Distancia horizontal entre columnas
    const inicioY = 535; // Posición vertical superior
    const pasoY = 225; // Distancia vertical entre filas

    const listaObjetosImagen = []; // Almacena imágenes que se incrustarán como XObject
    let recursosXObject = ''; // Diccionario de referencias XObject

    tarjetasDocumentos.forEach(function (doc, idx) { // Posiciona cada documento en cuadrícula 2x3
        const col = idx % 2; // Columna 0 o 1
        const fila = Math.floor(idx / 2); // Fila 0, 1 o 2
        const x = margenIzq + col * separacionX; // Coordenada X
        const y = inicioY - fila * pasoY; // Coordenada Y

        const tituloSeguro = limpiarTextoPDF(doc.titulo); // Título limpio del recuadro
        streamPag2 += `BT\n/F1 10 Tf\n${x} ${y + altoCaja + 8} Td\n(${tituloSeguro}) Tj\nET\n`; // Dibuja etiqueta sobre el marco
        streamPag2 += `0.75 0.75 0.75 RG\n1 w\n${x} ${y} ${anchoCaja} ${altoCaja} re\nS\n`; // Dibuja borde gris del marco

        if (doc.img) { // Si existe imagen adjunta
            const nombreRecurso = `Im${listaObjetosImagen.length + 1}`; // Nombre interno Im1, Im2...
            listaObjetosImagen.push({ // Registra objeto de imagen
                nombre: nombreRecurso,
                data: doc.img
            }); // Cierra push

            const pad = 6; // Margen interno dentro del marco
            const maxW = anchoCaja - pad * 2; // Ancho útil
            const maxH = altoCaja - pad * 2; // Alto útil
            const escala = Math.min(maxW / doc.img.width, maxH / doc.img.height); // Escala proporcional sin deformar
            const drawW = (doc.img.width * escala).toFixed(2); // Ancho final dibujado
            const drawH = (doc.img.height * escala).toFixed(2); // Alto final dibujado
            const drawX = (x + (anchoCaja - drawW) / 2).toFixed(2); // Centra horizontalmente
            const drawY = (y + (altoCaja - drawH) / 2).toFixed(2); // Centra verticalmente

            streamPag2 += `q\n${drawW} 0 0 ${drawH} ${drawX} ${drawY} cm\n/${nombreRecurso} Do\nQ\n`; // Inserta imagen en el stream
        } else { // Si no se adjuntó imagen
            streamPag2 += `BT\n/F1 10 Tf\n${x + 65} ${y + altoCaja / 2} Td\n(Imagen no adjuntada) Tj\nET\n`; // Texto informativo
        } // Cierra condicional de imagen
    }); // Cierra forEach de tarjetasDocumentos

    const partesBinarias = []; // Lista de fragmentos binarios del PDF
    const offsets = [0]; // Tabla de desplazamientos en bytes para xref
    let byteActual = 0; // Contador de bytes acumulados

    function agregarTexto(str) { // Añade texto ASCII al PDF
        const bytes = textoABytes(str); // Convierte a bytes
        partesBinarias.push(bytes); // Agrega al arreglo
        byteActual += bytes.length; // Incrementa contador de bytes
    } // Cierra agregarTexto

    function iniciarObjeto(numObj) { // Registra inicio de un objeto PDF numerado
        offsets[numObj] = byteActual; // Guarda posición exacta en bytes
        agregarTexto(`${numObj} 0 obj\n`); // Escribe cabecera de objeto
    } // Cierra iniciarObjeto

    function finalizarObjeto() { // Cierra un objeto PDF
        agregarTexto('endobj\n'); // Escribe cierre endobj
    } // Cierra finalizarObjeto

    listaObjetosImagen.forEach(function (item, i) { // Construye referencias de recursos XObject
        const objIdImg = 8 + i; // IDs de imagen comienzan en objeto 8
        recursosXObject += `/${item.nombre} ${objIdImg} 0 R `; // Añade referencia
    }); // Cierra forEach

    agregarTexto('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'); // Cabecera estándar PDF 1.4 con marca binaria

    iniciarObjeto(1); // Objeto 1: Catálogo raíz
    agregarTexto('<< /Type /Catalog /Pages 2 0 R >>\n');
    finalizarObjeto();

    iniciarObjeto(2); // Objeto 2: Árbol de páginas (2 páginas)
    agregarTexto('<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>\n');
    finalizarObjeto();

    iniciarObjeto(3); // Objeto 3: Definición de Página 1
    agregarTexto('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >>\n');
    finalizarObjeto();

    iniciarObjeto(4); // Objeto 4: Definición de Página 2 con imágenes XObject
    const dictXObject = recursosXObject ? `/XObject << ${recursosXObject}>>` : '';
    agregarTexto(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> ${dictXObject} >> >>\n`);
    finalizarObjeto();

    const bytesStream1 = textoABytes(streamPag1); // Objeto 5: Contenido de Página 1
    iniciarObjeto(5);
    agregarTexto(`<< /Length ${bytesStream1.length} >>\nstream\n`);
    partesBinarias.push(bytesStream1);
    byteActual += bytesStream1.length;
    agregarTexto('\nendstream\n');
    finalizarObjeto();

    const bytesStream2 = textoABytes(streamPag2); // Objeto 6: Contenido de Página 2
    iniciarObjeto(6);
    agregarTexto(`<< /Length ${bytesStream2.length} >>\nstream\n`);
    partesBinarias.push(bytesStream2);
    byteActual += bytesStream2.length;
    agregarTexto('\nendstream\n');
    finalizarObjeto();

    iniciarObjeto(7); // Objeto 7: Tipografía base Helvetica
    agregarTexto('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\n');
    finalizarObjeto();

    listaObjetosImagen.forEach(function (item, i) { // Objetos 8+: Flujos binarios JPEG incrustados
        const objIdImg = 8 + i;
        iniciarObjeto(objIdImg);
        agregarTexto(
            `<< /Type /XObject /Subtype /Image /Width ${item.data.width} /Height ${item.data.height} ` +
            `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${item.data.bytes.length} >>\nstream\n`
        );
        partesBinarias.push(item.data.bytes);
        byteActual += item.data.bytes.length;
        agregarTexto('\nendstream\n');
        finalizarObjeto();
    }); // Cierra forEach de imágenes

    const posXref = byteActual; // Guarda posición de inicio de la tabla xref
    const totalObjetos = 8 + listaObjetosImagen.length; // Total de objetos generados
    agregarTexto(`xref\n0 ${totalObjetos}\n`); // Cabecera xref
    agregarTexto('0000000000 65535 f \n'); // Entrada libre 0
    for (let i = 1; i < totalObjetos; i++) { // Escribe offset de cada objeto
        agregarTexto(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    } // Cierra bucle xref

    agregarTexto( // Escribe trailer y marcador final EOF
        'trailer\n' +
        `<< /Size ${totalObjetos} /Root 1 0 R >>\n` +
        'startxref\n' +
        `${posXref}\n` +
        '%%EOF'
    ); // Cierra trailer

    const pdfBinarioFinal = concatenarBytes(partesBinarias); // Ensambla el PDF binario completo
    const blobPDF = new Blob([pdfBinarioFinal], { type: 'application/pdf' }); // Crea Blob PDF
    const urlPDF = URL.createObjectURL(blobPDF); // Genera URL temporal descargable

    const enlaceDescarga = document.createElement('a'); // Crea enlace <a> invisible
    enlaceDescarga.href = urlPDF; // Asigna URL del PDF
    enlaceDescarga.download = `expediente_${limpiarNombreArchivo(dom.nombre)}.pdf`; // Define nombre de descarga
    document.body.appendChild(enlaceDescarga); // Añade enlace al DOM
    enlaceDescarga.click(); // Dispara descarga automática
    document.body.removeChild(enlaceDescarga); // Elimina enlace temporal

    setTimeout(function () { // Libera memoria tras 1 segundo
        URL.revokeObjectURL(urlPDF); // Revoca URL temporal
    }, 1000); // Cierra setTimeout
} // Cierra descargarPDFDomiciliario

// ============================================================================
// 5. LÓGICA DE TRABAJADORES (CREAR, EDITAR, ELIMINAR)
// ============================================================================
selectTieneEnfermedad.addEventListener('change', function () { // Habilita detalle médico solo si responde Sí
    if (selectTieneEnfermedad.value === 'Sí') { // Si selecciona Sí
        inputDetalleEnfermedad.disabled = false; // Habilita campo de texto
        inputDetalleEnfermedad.required = true; // Lo vuelve obligatorio
    } else { // Si selecciona No o vacío
        inputDetalleEnfermedad.disabled = true; // Deshabilita campo
        inputDetalleEnfermedad.value = ''; // Limpia contenido previo
        inputDetalleEnfermedad.required = false; // Quita obligatoriedad
    } // Cierra condicional
}); // Cierra listener

formDomiciliario.addEventListener('submit', function (evento) { // Guarda o actualiza un domiciliario
    evento.preventDefault(); // Evita recarga de página

    const nombre = document.getElementById('domNombre').value.trim(); // Lee nombre completo
    const tipoCedula = selectTipoCedula.value; // Lee tipo de cédula (Venezolano, Extranjero, Jurídico)
    const numeroCedula = inputCedula.value.trim().replace(/^[VvEeJj]-?/i, ''); // Limpia prefijo si el usuario lo escribió
    const cedulaCompleta = `${obtenerLetraCedula(tipoCedula)}-${numeroCedula}`; // Construye cédula formateada
    const edad = parseInt(document.getElementById('domEdad').value, 10); // Lee edad numérica
    const telefono = document.getElementById('domTelefono').value.trim(); // Lee teléfono
    const correo = document.getElementById('domCorreo').value.trim(); // Lee correo electrónico

    const licencia = document.getElementById('domLicencia').value; // Lee estado de licencia
    const vehiculo = document.getElementById('domVehiculo').value; // Lee tipo de vehículo
    const carnetCirculacion = document.getElementById('domCarnetCirculacion').value; // Lee estado de carnet
    const rcv = document.getElementById('domRcv').value; // Lee estado de RCV

    const tieneEnfermedad = selectTieneEnfermedad.value; // Lee indicador de enfermedad
    const detalleEnfermedad = tieneEnfermedad === 'Sí' // Lee descripción si padece enfermedad
        ? (inputDetalleEnfermedad.value.trim() || 'No especificado')
        : 'Ninguna';
    const certMedico = document.getElementById('domCertMedico').value; // Lee estado de certificado médico

    const idEnEdicion = inputEditandoId.value; // Verifica si se está editando un registro existente

    if (idEnEdicion) { // Modo actualización
        const indice = domiciliarios.findIndex(d => d.id === idEnEdicion); // Localiza índice en el arreglo

        if (indice !== -1) { // Si encontró el registro
            const anterior = domiciliarios[indice]; // Toma datos anteriores para conservar fotos no reemplazadas

            domiciliarios[indice] = { // Actualiza registro en memoria
                ...anterior,
                nombre: nombre,
                tipoCedula: tipoCedula,
                numeroCedula: numeroCedula,
                cedulaCompleta: cedulaCompleta,
                imgCedula: fotoCedulaActual || anterior.imgCedula || '',
                edad: edad,
                telefono: telefono,
                correo: correo,
                licencia: licencia,
                imgLicencia: fotoLicenciaActual || anterior.imgLicencia || '',
                vehiculo: vehiculo,
                carnetCirculacion: carnetCirculacion,
                imgCarnetCirculacion: fotoCarnetCirculacionActual || anterior.imgCarnetCirculacion || '',
                rcv: rcv,
                imgRcv: fotoRcvActual || anterior.imgRcv || '',
                tieneEnfermedad: tieneEnfermedad,
                detalleEnfermedad: detalleEnfermedad,
                certMedico: certMedico,
                imgCertMedico: fotoCertMedicoActual || anterior.imgCertMedico || ''
            }; // Cierra actualización
            alert('¡Datos del domiciliario actualizados!'); // Confirma actualización
        } // Cierra comprobación de índice
    } else { // Modo creación
        const nuevoDomiciliario = { // Construye objeto del nuevo trabajador
            id: Date.now().toString() + Math.floor(Math.random() * 1000), // Genera ID único
            nombre: nombre,
            tipoCedula: tipoCedula,
            numeroCedula: numeroCedula,
            cedulaCompleta: cedulaCompleta,
            imgCedula: fotoCedulaActual,
            edad: edad,
            telefono: telefono,
            correo: correo,
            licencia: licencia,
            imgLicencia: fotoLicenciaActual,
            vehiculo: vehiculo,
            carnetCirculacion: carnetCirculacion,
            imgCarnetCirculacion: fotoCarnetCirculacionActual,
            rcv: rcv,
            imgRcv: fotoRcvActual,
            tieneEnfermedad: tieneEnfermedad,
            detalleEnfermedad: detalleEnfermedad,
            certMedico: certMedico,
            imgCertMedico: fotoCertMedicoActual,
            fecha: new Date().toLocaleString() // Registra fecha y hora de alta
        }; // Cierra nuevoDomiciliario

        domiciliarios.push(nuevoDomiciliario); // Agrega al arreglo en memoria
        alert('¡Domiciliario registrado con éxito!'); // Confirma registro
    } // Cierra modo creación

    const guardadoOk = guardarTodo(); // Persiste en localStorage
    if (!guardadoOk) { // Si falló por límite de almacenamiento
        if (!idEnEdicion) { // Si era nuevo registro
            domiciliarios.pop(); // Revierte inserción en memoria
        } // Cierra reversión
        return; // Detiene flujo
    } // Cierra comprobación de guardadoOk

    resetearFormularioDomiciliario(); // Limpia campos y vistas previas
    renderizarDomiciliarios(); // Redibuja tabla de domiciliarios
    if (typeof window.refrescarModuloOrdenes === 'function') { // Actualiza selectores en Órdenes
        window.refrescarModuloOrdenes();
    } // Cierra refresco Órdenes
    if (typeof window.refrescarModuloAdmin === 'function') { // Actualiza contadores en Administradores
        window.refrescarModuloAdmin();
    } // Cierra refresco Admin
}); // Cierra submit de formDomiciliario

function iniciarEdicionDomiciliario(id) { // Carga los datos de un domiciliario en el formulario para editarlo
    if (typeof window.esAdministrador === 'function' && !window.esAdministrador()) { // Bloquea edición si no es administrador
        alert('Solo un Administrador puede editar domiciliarios.'); // Avisa del permiso restringido
        return; // Cancela la edición
    } // Cierra comprobación de rol

    const dom = domiciliarios.find(d => d.id === id); // Busca domiciliario por ID
    if (!dom) return; // Sale si no existe

    inputEditandoId.value = dom.id; // Guarda ID en campo oculto
    document.getElementById('domNombre').value = dom.nombre; // Carga nombre
    selectTipoCedula.value = dom.tipoCedula || 'Venezolano'; // Carga tipo de cédula
    inputCedula.value = dom.numeroCedula && dom.numeroCedula !== '-' ? dom.numeroCedula : ''; // Carga número de cédula
    document.getElementById('domEdad').value = dom.edad === '-' ? '' : dom.edad; // Carga edad
    document.getElementById('domTelefono').value = dom.telefono; // Carga teléfono
    document.getElementById('domCorreo').value = dom.correo === '-' ? '' : dom.correo; // Carga correo

    document.getElementById('domLicencia').value = dom.licencia === 'No especificado' ? '' : dom.licencia; // Carga licencia
    document.getElementById('domVehiculo').value = dom.vehiculo === '-' ? '' : dom.vehiculo; // Carga vehículo
    document.getElementById('domCarnetCirculacion').value = dom.carnetCirculacion === 'No especificado' ? '' : dom.carnetCirculacion; // Carga carnet
    document.getElementById('domRcv').value = dom.rcv === 'No especificado' ? '' : dom.rcv; // Carga RCV

    selectTieneEnfermedad.value = dom.tieneEnfermedad || 'No'; // Carga indicador de enfermedad
    if (dom.tieneEnfermedad === 'Sí') { // Si tenía enfermedad registrada
        inputDetalleEnfermedad.disabled = false; // Habilita campo detalle
        inputDetalleEnfermedad.required = true; // Lo marca obligatorio
        inputDetalleEnfermedad.value = dom.detalleEnfermedad === 'Ninguna' ? '' : dom.detalleEnfermedad; // Carga descripción
    } else { // Si no tenía enfermedad
        inputDetalleEnfermedad.disabled = true; // Bloquea campo detalle
        inputDetalleEnfermedad.required = false; // Quita obligatoriedad
        inputDetalleEnfermedad.value = ''; // Limpia texto
    } // Cierra condicional enfermedad
    document.getElementById('domCertMedico').value = dom.certMedico === 'No especificado' ? '' : dom.certMedico; // Carga certificado médico

    fotoCedulaActual = ''; // Reinicia buffer temporal de nueva foto de cédula
    fotoLicenciaActual = ''; // Reinicia buffer temporal de nueva foto de licencia
    fotoCarnetCirculacionActual = ''; // Reinicia buffer temporal de nueva foto de carnet
    fotoRcvActual = ''; // Reinicia buffer temporal de nueva foto de RCV
    fotoCertMedicoActual = ''; // Reinicia buffer temporal de nueva foto de certificado

    mostrarPreviewExistente(previewCedula, dom.imgCedula); // Muestra foto guardada de cédula si existe
    mostrarPreviewExistente(previewLicencia, dom.imgLicencia); // Muestra foto guardada de licencia si existe
    mostrarPreviewExistente(previewCarnetCirculacion, dom.imgCarnetCirculacion); // Muestra foto guardada de carnet si existe
    mostrarPreviewExistente(previewRcv, dom.imgRcv); // Muestra foto guardada de RCV si existe
    mostrarPreviewExistente(previewCertMedico, dom.imgCertMedico); // Muestra foto guardada de certificado si existe

    tituloFormDom.textContent = `Editando Domiciliario: ${dom.nombre}`; // Cambia título del formulario
    btnGuardarDom.textContent = 'Actualizar Domiciliario'; // Cambia texto del botón principal
    btnCancelarDom.style.display = 'inline-block'; // Muestra botón cancelar edición

    formDomiciliario.scrollIntoView({ behavior: 'smooth' }); // Desplaza suavemente hacia el formulario
} // Cierra iniciarEdicionDomiciliario

function mostrarPreviewExistente(imgElemento, dataURL) { // Muestra u oculta una miniatura según exista DataURL
    if (dataURL) { // Si hay imagen
        imgElemento.src = dataURL; // Asigna fuente
        imgElemento.style.display = 'block'; // Muestra miniatura
    } else { // Si no hay imagen
        imgElemento.src = ''; // Limpia fuente
        imgElemento.style.display = 'none'; // Oculta miniatura
    } // Cierra condicional
} // Cierra mostrarPreviewExistente

function eliminarDomiciliario(id) { // Elimina un domiciliario previa confirmación y validación de rol
    if (typeof window.esAdministrador === 'function' && !window.esAdministrador()) { // Bloquea ejecución si no es administrador
        alert('Solo un Administrador puede eliminar domiciliarios.'); // Avisa del permiso restringido
        return; // Cancela la eliminación
    } // Cierra comprobación de rol

    const dom = domiciliarios.find(d => d.id === id); // Busca registro
    if (!dom) return; // Sale si no existe

    const confirmar = confirm(`¿Seguro que deseas eliminar a "${dom.nombre}"?`); // Solicita confirmación
    if (!confirmar) return; // Cancela si el usuario rechaza

    domiciliarios = domiciliarios.filter(d => d.id !== id); // Filtra y elimina el domiciliario

    if (inputEditandoId.value === id) { // Si se estaba editando ese mismo registro
        resetearFormularioDomiciliario(); // Limpia el formulario
    } // Cierra comprobación de edición activa

    guardarTodo(); // Guarda cambios en localStorage
    renderizarDomiciliarios(); // Actualiza tabla en pantalla
    if (typeof window.refrescarModuloOrdenes === 'function') { // Actualiza selectores en Órdenes
        window.refrescarModuloOrdenes();
    } // Cierra refresco Órdenes
    if (typeof window.refrescarModuloAdmin === 'function') { // Actualiza contadores en Administradores
        window.refrescarModuloAdmin();
    } // Cierra refresco Admin
} // Cierra eliminarDomiciliario

function resetearFormularioDomiciliario() { // Restaura el formulario de domiciliarios a su estado inicial
    formDomiciliario.reset(); // Limpia todos los inputs del formulario
    inputEditandoId.value = ''; // Limpia ID de edición
    selectTipoCedula.value = 'Venezolano'; // Restaura tipo de cédula por defecto
    inputDetalleEnfermedad.disabled = true; // Bloquea detalle de enfermedad
    inputDetalleEnfermedad.required = false; // Quita obligatoriedad

    fotoCedulaActual = ''; // Limpia foto temporal cédula
    fotoLicenciaActual = ''; // Limpia foto temporal licencia
    fotoCarnetCirculacionActual = ''; // Limpia foto temporal carnet
    fotoRcvActual = ''; // Limpia foto temporal RCV
    fotoCertMedicoActual = ''; // Limpia foto temporal certificado

    mostrarPreviewExistente(previewCedula, ''); // Oculta vista previa cédula
    mostrarPreviewExistente(previewLicencia, ''); // Oculta vista previa licencia
    mostrarPreviewExistente(previewCarnetCirculacion, ''); // Oculta vista previa carnet
    mostrarPreviewExistente(previewRcv, ''); // Oculta vista previa RCV
    mostrarPreviewExistente(previewCertMedico, ''); // Oculta vista previa certificado

    tituloFormDom.textContent = 'Registrar Domiciliario'; // Restaura título original
    btnGuardarDom.textContent = 'Guardar Domiciliario'; // Restaura texto del botón guardar
    btnCancelarDom.style.display = 'none'; // Oculta botón cancelar edición
} // Cierra resetearFormularioDomiciliario

btnCancelarDom.addEventListener('click', function () { // Cancela modo edición al pulsar el botón gris
    resetearFormularioDomiciliario(); // Restaura formulario
}); // Cierra listener

function crearCeldaDocumento(estado, imagenDataURL, tituloDoc) { // Construye celda de tabla con estado y miniatura ampliable
    const td = document.createElement('td'); // Crea celda <td>
    td.textContent = estado; // Muestra estado textual

    if (imagenDataURL) { // Si tiene imagen adjunta
        const mini = document.createElement('img'); // Crea miniatura <img>
        mini.src = imagenDataURL; // Asigna imagen
        mini.alt = tituloDoc; // Texto alternativo
        mini.title = 'Clic para ver en grande'; // Ayuda visual
        mini.className = 'miniatura-tabla'; // Clase de estilo miniatura
        mini.addEventListener('click', function () { // Abre imagen grande al hacer clic
            abrirImagenGrande(imagenDataURL, tituloDoc);
        }); // Cierra listener
        td.appendChild(mini); // Inserta miniatura en la celda
    } else { // Si no tiene imagen adjunta
        const sinFoto = document.createElement('div'); // Crea etiqueta informativa
        sinFoto.style.fontSize = '11px'; // Tamaño discreto
        sinFoto.style.color = '#777'; // Color gris suave
        sinFoto.textContent = '(Sin imagen)'; // Texto informativo
        td.appendChild(sinFoto); // Inserta aviso en la celda
    } // Cierra condicional

    return td; // Devuelve la celda construida
} // Cierra crearCeldaDocumento

function renderizarDomiciliarios() { // Dibuja la tabla completa de domiciliarios y aplica permisos de rol
    tablaDomiciliarios.innerHTML = ''; // Limpia contenido previo de la tabla
    const adminActivo = typeof window.esAdministrador === 'function' ? window.esAdministrador() : true; // Verifica si el rol activo es administrador

    domiciliarios.forEach(function (dom) { // Recorre cada domiciliario registrado
        const fila = document.createElement('tr'); // Crea fila <tr>

        const textoEnfermedad = dom.tieneEnfermedad === 'Sí' // Formatea estado de salud
            ? `Sí (${dom.detalleEnfermedad})`
            : 'No';

        const tdIdentidad = document.createElement('td'); // Celda nombre y edad
        tdIdentidad.innerHTML = `<strong>${dom.nombre}</strong><br>Edad: ${dom.edad} años`;

        const etiquetaCedula = `${dom.cedulaCompleta} (${dom.tipoCedula})`; // Etiqueta cédula
        const tdCedula = crearCeldaDocumento(etiquetaCedula, dom.imgCedula, `Cédula - ${dom.nombre}`); // Celda cédula con foto

        const tdContacto = document.createElement('td'); // Celda teléfono y correo
        tdContacto.innerHTML = `Tel: ${dom.telefono}<br>Correo: ${dom.correo}`;

        const tdLicencia = crearCeldaDocumento(dom.licencia, dom.imgLicencia, `Licencia - ${dom.nombre}`); // Celda licencia con foto

        const tdVehiculo = document.createElement('td'); // Celda vehículo, carnet y RCV
        tdVehiculo.innerHTML = `
            <strong>Vehículo:</strong> ${dom.vehiculo}<br>
            <strong>Carnet circ.:</strong> ${dom.carnetCirculacion}<br>
            <strong>RCV:</strong> ${dom.rcv}
        `;
        if (dom.imgCarnetCirculacion) { // Añade miniatura de carnet de circulación si existe
            const miniCarnet = document.createElement('img');
            miniCarnet.src = dom.imgCarnetCirculacion;
            miniCarnet.alt = `Carnet Circulación - ${dom.nombre}`;
            miniCarnet.title = 'Carnet de circulación (clic para ampliar)';
            miniCarnet.className = 'miniatura-tabla';
            miniCarnet.addEventListener('click', function () {
                abrirImagenGrande(dom.imgCarnetCirculacion, `Carnet Circulación - ${dom.nombre}`);
            }); // Cierra listener
            tdVehiculo.appendChild(miniCarnet);
        } // Cierra miniatura carnet
        if (dom.imgRcv) { // Añade miniatura de RCV si existe
            const miniRcv = document.createElement('img');
            miniRcv.src = dom.imgRcv;
            miniRcv.alt = `RCV - ${dom.nombre}`;
            miniRcv.title = 'RCV (clic para ampliar)';
            miniRcv.className = 'miniatura-tabla';
            miniRcv.addEventListener('click', function () {
                abrirImagenGrande(dom.imgRcv, `RCV - ${dom.nombre}`);
            }); // Cierra listener
            tdVehiculo.appendChild(miniRcv);
        } // Cierra miniatura RCV

        const tdSalud = document.createElement('td'); // Celda salud y certificado médico
        tdSalud.innerHTML = `
            <strong>Enfermedad:</strong> ${textoEnfermedad}<br>
            <strong>Cert. médico:</strong> ${dom.certMedico}
        `;
        if (dom.imgCertMedico) { // Añade miniatura de certificado médico si existe
            const miniCert = document.createElement('img');
            miniCert.src = dom.imgCertMedico;
            miniCert.alt = `Certificado Médico - ${dom.nombre}`;
            miniCert.title = 'Certificado médico (clic para ampliar)';
            miniCert.className = 'miniatura-tabla';
            miniCert.addEventListener('click', function () {
                abrirImagenGrande(dom.imgCertMedico, `Certificado Médico - ${dom.nombre}`);
            }); // Cierra listener
            tdSalud.appendChild(miniCert);
        } // Cierra miniatura certificado

        const tdAcciones = document.createElement('td'); // Celda de botones de acción

        const btnPDF = document.createElement('button'); // Botón descargar PDF disponible para todos los roles
        btnPDF.type = 'button';
        btnPDF.className = 'btn-pdf';
        btnPDF.textContent = '📥 Descargar PDF';
        btnPDF.addEventListener('click', function () {
            descargarPDFDomiciliario(dom.id);
        }); // Cierra listener
        tdAcciones.appendChild(btnPDF);

        if (adminActivo) { // Solo muestra botones Editar y Eliminar si el rol activo es Administrador
            const btnEditar = document.createElement('button'); // Botón editar domiciliario
            btnEditar.type = 'button';
            btnEditar.className = 'btn-editar';
            btnEditar.textContent = '✏️ Editar';
            btnEditar.addEventListener('click', function () {
                iniciarEdicionDomiciliario(dom.id);
            }); // Cierra listener

            const btnEliminar = document.createElement('button'); // Botón eliminar domiciliario
            btnEliminar.type = 'button';
            btnEliminar.className = 'btn-eliminar';
            btnEliminar.textContent = '🗑️ Eliminar';
            btnEliminar.addEventListener('click', function () {
                eliminarDomiciliario(dom.id);
            }); // Cierra listener

            tdAcciones.appendChild(btnEditar); // Añade botón editar
            tdAcciones.appendChild(btnEliminar); // Añade botón eliminar
        } // Cierra comprobación adminActivo

        fila.appendChild(tdIdentidad); // Inserta celda identidad
        fila.appendChild(tdCedula); // Inserta celda cédula
        fila.appendChild(tdContacto); // Inserta celda contacto
        fila.appendChild(tdLicencia); // Inserta celda licencia
        fila.appendChild(tdVehiculo); // Inserta celda vehículo
        fila.appendChild(tdSalud); // Inserta celda salud
        fila.appendChild(tdAcciones); // Inserta celda acciones

        tablaDomiciliarios.appendChild(fila); // Agrega fila a la tabla
    }); // Cierra forEach
} // Cierra renderizarDomiciliarios

// ============================================================================
// 6. LÓGICA DE PRODUCTOS E INVENTARIO (EDICIÓN DE PRECIO EN PANTALLA)
// ============================================================================
const formProducto = document.getElementById('formProducto'); // Formulario para registrar nuevo producto
const tablaStock = document.getElementById('tablaStock'); // Cuerpo de tabla de stock actual (usado por inventario.js)
const selectMovProducto = document.getElementById('movProducto'); // Selector de producto en movimientos

const panelEditarPrecio = document.getElementById('panelEditarPrecio'); // Panel desplegable de edición de precio
const tituloEditarPrecio = document.getElementById('tituloEditarPrecio'); // Título del editor de precio
const inputEditPrecioProdId = document.getElementById('editPrecioProdId'); // Input oculto con ID del producto
const inputNuevoPrecio = document.getElementById('inputNuevoPrecio'); // Campo numérico para nuevo precio
const btnGuardarNuevoPrecio = document.getElementById('btnGuardarNuevoPrecio'); // Botón guardar nuevo precio
const btnCancelarNuevoPrecio = document.getElementById('btnCancelarNuevoPrecio'); // Botón cancelar edición de precio

function abrirEditorPrecioProducto(idProducto) { // Muestra el panel de edición de precio para un producto
    const prod = productos.find(p => String(p.id) === String(idProducto)); // Busca el producto por ID
    if (!prod) return; // Sale si no existe

    inputEditPrecioProdId.value = prod.id; // Guarda ID en campo oculto
    tituloEditarPrecio.textContent = `💲 Editando precio de: ${prod.nombre} [${prod.codigoId}]`; // Muestra nombre y código
    inputNuevoPrecio.value = Number(prod.precio || 0).toFixed(2); // Carga precio actual formateado
    panelEditarPrecio.classList.add('visible'); // Hace visible el panel amarillo
    inputNuevoPrecio.focus(); // Enfoca el campo numérico
    inputNuevoPrecio.select(); // Selecciona el valor para facilitar edición rápida
    panelEditarPrecio.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); // Desplaza suavemente al panel
} // Cierra abrirEditorPrecioProducto

function cerrarEditorPrecioProducto() { // Oculta y limpia el panel de edición de precio
    inputEditPrecioProdId.value = ''; // Limpia ID
    inputNuevoPrecio.value = ''; // Limpia campo de precio
    panelEditarPrecio.classList.remove('visible'); // Oculta panel
} // Cierra cerrarEditorPrecioProducto

btnGuardarNuevoPrecio.addEventListener('click', function () { // Guarda el nuevo precio unitario del producto
    const idProd = inputEditPrecioProdId.value; // Obtiene ID del producto
    const prod = productos.find(p => String(p.id) === String(idProd)); // Busca producto en memoria
    if (!prod) return; // Sale si no existe

    const valorNormalizado = Number(String(inputNuevoPrecio.value).replace(',', '.').trim()); // Normaliza decimal
    if (!Number.isFinite(valorNormalizado) || valorNormalizado < 0) { // Valida número mayor o igual a 0
        alert('Ingresa un precio válido mayor o igual a 0.'); // Muestra alerta
        return; // Detiene guardado
    } // Cierra validación

    prod.precio = Number(valorNormalizado.toFixed(2)); // Asigna nuevo precio redondeado a 2 decimales
    guardarTodo(); // Persiste en localStorage
    cerrarEditorPrecioProducto(); // Cierra panel editor
    if (typeof renderizarInventario === 'function') { // Verifica que exista renderizarInventario en inventario.js
        renderizarInventario(); // Redibuja tabla filtrable de inventario y sincroniza movimientos
    } // Cierra comprobación

    if (typeof window.refrescarModuloOrdenes === 'function') { // Actualiza precios en el selector de Órdenes
        window.refrescarModuloOrdenes();
    } // Cierra refresco Órdenes
}); // Cierra listener

btnCancelarNuevoPrecio.addEventListener('click', function () { // Cierra el editor de precio sin guardar
    cerrarEditorPrecioProducto(); // Cierra panel
}); // Cierra listener

formProducto.addEventListener('submit', function (evento) { // Registra un nuevo producto en el inventario
    evento.preventDefault(); // Evita recarga de página

    const codigoId = document.getElementById('prodCodigoId').value.trim(); // Lee código ID
    const nombreProd = document.getElementById('prodNombre').value.trim(); // Lee nombre del producto
    const proveedorProd = document.getElementById('prodProveedor').value.trim(); // Lee proveedor
    const precioProd = Number(String(document.getElementById('prodPrecio').value).replace(',', '.')); // Lee precio unitario
    const stockInicial = parseInt(document.getElementById('prodStockInicial').value, 10) || 0; // Lee stock inicial
    const notaProd = document.getElementById('prodNota').value.trim() || '-'; // Lee nota general
    const notasMalEstadoProd = document.getElementById('prodNotasMalEstado').value.trim() || 'Ninguna'; // Lee novedades

    if (!Number.isFinite(precioProd) || precioProd < 0) { // Valida precio positivo o cero
        alert('Ingresa un precio unitario válido (0 o mayor).'); // Alerta de validación
        return; // Detiene flujo
    } // Cierra validación precio

    const yaExisteId = productos.some(p => p.codigoId.toLowerCase() === codigoId.toLowerCase()); // Verifica código duplicado
    if (yaExisteId) { // Si el código ya existe
        alert(`Ya existe un producto registrado con el ID "${codigoId}". Usa otro ID.`); // Alerta duplicado
        return; // Detiene flujo
    } // Cierra validación ID

    const yaExisteNombre = productos.some(p => p.nombre.toLowerCase() === nombreProd.toLowerCase()); // Verifica nombre duplicado
    if (yaExisteNombre) { // Si el nombre ya existe
        alert('Ese producto ya existe en el inventario. Usa Entradas/Salidas para modificar su stock.'); // Alerta duplicado
        return; // Detiene flujo
    } // Cierra validación nombre

    const nuevoProducto = { // Crea objeto del nuevo producto
        id: Date.now().toString() + Math.floor(Math.random() * 1000), // ID único
        codigoId: codigoId,
        nombre: nombreProd,
        proveedor: proveedorProd,
        precio: Number(precioProd.toFixed(2)),
        stock: stockInicial,
        nota: notaProd,
        notasMalEstado: notasMalEstadoProd
    }; // Cierra nuevoProducto

    productos.push(nuevoProducto); // Agrega producto al inventario

    if (stockInicial > 0) { // Si ingresa con stock mayor a 0, registra movimiento inicial de ENTRADA
        movimientos.unshift({ // Inserta movimiento al inicio del historial
            fecha: new Date().toLocaleString(),
            producto: `${nombreProd} [${codigoId}]`,
            tipo: 'ENTRADA',
            cantidad: stockInicial,
            nota: `Stock inicial (Proveedor: ${proveedorProd} | Precio: $${nuevoProducto.precio.toFixed(2)})`
        }); // Cierra unshift
    } // Cierra stockInicial > 0

    guardarTodo(); // Guarda inventario y movimientos
    formProducto.reset(); // Limpia formulario
    document.getElementById('prodPrecio').value = '0.00'; // Restaura valor inicial del precio
    if (typeof renderizarInventario === 'function') { // Verifica que exista renderizarInventario en inventario.js
        renderizarInventario(); // Actualiza tabla filtrada de stock y sincroniza movimientos
    } // Cierra comprobación

    if (typeof window.refrescarModuloOrdenes === 'function') { // Actualiza selector de productos en Órdenes
        window.refrescarModuloOrdenes();
    } // Cierra refresco Órdenes
    if (typeof window.refrescarModuloAdmin === 'function') { // Actualiza contadores en Administradores
        window.refrescarModuloAdmin();
    } // Cierra refresco Admin
}); // Cierra submit de formProducto

// ============================================================================
// 7. LÓGICA DE ENTRADAS Y SALIDAS Y SINCRONIZACIÓN DE MOVIMIENTOS
// ============================================================================
const formMovimiento = document.getElementById('formMovimiento'); // Formulario de entradas y salidas
const tablaMovimientos = document.getElementById('tablaMovimientos'); // Tabla historial de movimientos

formMovimiento.addEventListener('submit', function (evento) { // Procesa un movimiento de entrada o salida
    evento.preventDefault(); // Evita recarga de página

    const idProducto = selectMovProducto.value; // Obtiene ID del producto seleccionado
    const tipo = document.getElementById('movTipo').value; // Obtiene tipo ENTRADA o SALIDA
    const cantidad = parseInt(document.getElementById('movCantidad').value, 10); // Obtiene cantidad entera
    const nota = document.getElementById('movNota').value.trim() || '-'; // Obtiene motivo o nota

    const productoEncontrado = productos.find(p => p.id === idProducto); // Busca producto en memoria
    if (!productoEncontrado) { // Si no se eligió un producto válido
        alert('Selecciona un producto válido.'); // Alerta
        return; // Detiene flujo
    } // Cierra validación producto

    if (tipo === 'SALIDA' && cantidad > productoEncontrado.stock) { // Verifica disponibilidad antes de descontar
        alert(`Stock insuficiente. Solo hay ${productoEncontrado.stock} unidades de "${productoEncontrado.nombre}".`); // Alerta stock
        return; // Detiene flujo
    } // Cierra validación stock

    if (tipo === 'ENTRADA') { // Suma unidades al stock
        productoEncontrado.stock += cantidad;
    } else { // Resta unidades del stock
        productoEncontrado.stock -= cantidad;
    } // Cierra actualización de stock

    movimientos.unshift({ // Inserta registro al inicio del historial
        fecha: new Date().toLocaleString(),
        producto: `${productoEncontrado.nombre} [${productoEncontrado.codigoId}]`,
        tipo: tipo,
        cantidad: cantidad,
        nota: nota
    }); // Cierra unshift

    guardarTodo(); // Persiste cambios en localStorage
    formMovimiento.reset(); // Limpia formulario
    if (typeof renderizarInventario === 'function') { // Verifica que exista renderizarInventario en inventario.js
        renderizarInventario(); // Actualiza tabla filtrada de stock y sincroniza movimientos
    } // Cierra comprobación

    if (typeof window.refrescarModuloOrdenes === 'function') { // Actualiza stock disponible en Órdenes
        window.refrescarModuloOrdenes();
    } // Cierra refresco Órdenes
    if (typeof window.refrescarModuloAdmin === 'function') { // Actualiza contador de movimientos en Admin
        window.refrescarModuloAdmin();
    } // Cierra refresco Admin
}); // Cierra submit de formMovimiento

function sincronizarMovimientosInventario() { // Actualiza selector de productos e historial de movimientos sin tocar la tabla filtrable
    if (selectMovProducto) { // Verifica existencia del selector de movimientos
        selectMovProducto.innerHTML = ''; // Limpia selector de productos de movimientos
        if (productos.length === 0) { // Si no hay productos registrados
            selectMovProducto.innerHTML = '<option value="">Primero agrega un producto...</option>';
        } else { // Llena opciones con código, nombre, stock y precio
            productos.forEach(function (prod) { // Recorre cada producto
                const opcion = document.createElement('option');
                opcion.value = prod.id;
                opcion.textContent = `[${prod.codigoId}] ${prod.nombre} (Stock: ${prod.stock} | $${Number(prod.precio || 0).toFixed(2)})`;
                selectMovProducto.appendChild(opcion);
            }); // Cierra forEach
        } // Cierra else
    } // Cierra comprobación selectMovProducto

    if (tablaMovimientos) { // Verifica existencia de la tabla de movimientos
        tablaMovimientos.innerHTML = ''; // Limpia tabla de historial de movimientos
        movimientos.forEach(function (mov) { // Renderiza cada movimiento registrado
            const fila = document.createElement('tr');
            const claseTipo = mov.tipo === 'ENTRADA' ? 'entrada' : 'salida'; // Asigna color verde o rojo
            fila.innerHTML = `
                <td>${mov.fecha}</td>
                <td>${mov.producto}</td>
                <td class="${claseTipo}">${mov.tipo}</td>
                <td>${mov.cantidad}</td>
                <td>${mov.nota}</td>
            `;
            tablaMovimientos.appendChild(fila); // Agrega fila al historial
        }); // Cierra forEach
    } // Cierra comprobación tablaMovimientos
} // Cierra sincronizarMovimientosInventario

window.sincronizarMovimientosInventario = sincronizarMovimientosInventario; // Expone sincronización para inventario.js

// ============================================================================
// 8. GUARDADO EN LOCALSTORAGE
// ============================================================================
function guardarTodo() { // Persiste domiciliarios, productos y movimientos en el navegador
    try { // Intenta escribir en localStorage
        localStorage.setItem('app_domiciliarios', JSON.stringify(domiciliarios)); // Guarda domiciliarios
        localStorage.setItem('app_productos', JSON.stringify(productos)); // Guarda productos
        localStorage.setItem('app_movimientos', JSON.stringify(movimientos)); // Guarda movimientos
        return true; // Indica éxito
    } catch (error) { // Captura error de cuota excedida por imágenes pesadas
        alert('No se pudo guardar en memoria local: las imágenes son muy pesadas para localStorage. Prueba con imágenes más ligeras.');
        return false; // Indica fallo
    } // Cierra catch
} // Cierra guardarTodo

renderizarDomiciliarios(); // Dibuja tabla inicial de domiciliarios al cargar
sincronizarMovimientosInventario(); // Sincroniza selector e historial inicial de movimientos