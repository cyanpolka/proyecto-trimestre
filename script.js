// ==========================================
// 1. ESTADO INICIAL (CARGA DESDE LOCALSTORAGE)
// ==========================================
let domiciliarios = JSON.parse(localStorage.getItem('app_domiciliarios')) || []; // Carga domiciliarios guardados
let productos = JSON.parse(localStorage.getItem('app_productos')) || []; // Carga productos guardados
let movimientos = JSON.parse(localStorage.getItem('app_movimientos')) || []; // Carga movimientos guardados

productos = productos.map(function (prod, index) { // Normaliza cada producto
    return {
        ...prod,
        id: prod.id ? String(prod.id) : String(Date.now() + index),
        codigoId: prod.codigoId || `PROD-${String(index + 1).padStart(3, '0')}`,
        nombre: prod.nombre || 'Sin nombre',
        proveedor: prod.proveedor || '-',
        precio: Number.isFinite(Number(prod.precio)) ? Number(prod.precio) : 0,
        stock: Number.isFinite(Number(prod.stock)) ? Number(prod.stock) : 0,
        nota: prod.nota || '-',
        notasMalEstado: prod.notasMalEstado || 'Ninguna'
    };
});

function obtenerLetraCedula(tipoCedula) { // Convierte tipo de documento a letra inicial
    if (tipoCedula === 'Extranjero') return 'E';
    if (tipoCedula === 'Jurídico') return 'J';
    return 'V';
}

domiciliarios = domiciliarios.map(function (dom, index) { // Normaliza cada domiciliario
    const tipoCedula = dom.tipoCedula || 'Venezolano';
    const numeroCedula = dom.numeroCedula || dom.cedula || '-';
    const cedulaCompleta = dom.cedulaCompleta || (numeroCedula !== '-' ? `${obtenerLetraCedula(tipoCedula)}-${numeroCedula}` : '-');

    return {
        ...dom,
        id: dom.id ? String(dom.id) : String(Date.now() + index),
        tipoCedula: tipoCedula,
        numeroCedula: numeroCedula,
        cedulaCompleta: cedulaCompleta,
        imgCedula: dom.imgCedula || '',
        edad: dom.edad || '-',
        correo: dom.correo || '-',
        licencia: dom.licencia || 'No especificado',
        imgLicencia: dom.imgLicencia || '',
        vehiculo: dom.vehiculo || '-',
        carnetCirculacion: dom.carnetCirculacion || 'No especificado',
        imgCarnetCirculacion: dom.imgCarnetCirculacion || '',
        rcv: dom.rcv || 'No especificado',
        imgRcv: dom.imgRcv || '',
        tieneEnfermedad: dom.tieneEnfermedad || 'No',
        detalleEnfermedad: dom.detalleEnfermedad || 'Ninguna',
        certMedico: dom.certMedico || 'No especificado',
        imgCertMedico: dom.imgCertMedico || ''
    };
});

// ==========================================
// 2. BARRA LATERAL EXTENSIBLE Y NAVEGACIÓN
// ==========================================
const btnAbrirMenuLateral = document.getElementById('btnAbrirMenuLateral'); // Botón abrir/alternar menú lateral
const btnCerrarMenuLateral = document.getElementById('btnCerrarMenuLateral'); // Botón cerrar menú lateral
const barraLateral = document.getElementById('barraLateral'); // Contenedor de la barra lateral izquierda
const overlayLateral = document.getElementById('overlayLateral'); // Fondo oscuro detrás de la barra lateral
const tituloPantallaActual = document.getElementById('tituloPantallaActual'); // Título superior de pantalla

const botonesPestana = document.querySelectorAll('.btn-pestana'); // Botones de opciones dentro del menú lateral
const secciones = document.querySelectorAll('.seccion'); // Secciones de la aplicación

function cambiarEstadoBarraLateral(abrir) { // Abre o cierra el cajón lateral izquierdo
    if (!barraLateral || !overlayLateral) return; // Evita error si falta algún elemento
    if (abrir) { // Si debe abrirse
        barraLateral.classList.add('abierta'); // Desliza barra lateral hacia adentro
        overlayLateral.classList.add('visible'); // Muestra fondo oscuro
    } else { // Si debe cerrarse
        barraLateral.classList.remove('abierta'); // Oculta barra lateral hacia la izquierda
        overlayLateral.classList.remove('visible'); // Oculta fondo oscuro
    }
}

function activarSeccion(idObjetivo, opcionesNavegacion) { // Cambia la sección activa y actualiza título/módulos
    const opts = opcionesNavegacion || {}; // Opciones adicionales
    botonesPestana.forEach(b => b.classList.remove('activa')); // Limpia marca activa de todos los botones
    secciones.forEach(s => s.classList.remove('activa')); // Oculta todas las secciones

    const seccionElegida = document.getElementById(idObjetivo); // Obtiene sección destino
    if (seccionElegida) { // Si existe
        seccionElegida.classList.add('activa'); // Muestra sección destino
    }

    if (opts.botonActivo) { // Marca el botón pulsado como activo
        opts.botonActivo.classList.add('activa');
    } else { // O busca el botón correspondiente a la sección
        const botonCorrespondiente = document.querySelector(`.btn-pestana[data-seccion="${idObjetivo}"]`);
        if (botonCorrespondiente) botonCorrespondiente.classList.add('activa');
    }

    if (opts.titulo && tituloPantallaActual) { // Actualiza título superior si se especificó
        tituloPantallaActual.textContent = opts.titulo;
        document.title = `${opts.titulo} — Gestión Local`;
    }

    if (idObjetivo === 'secOrdenes') { // Si se entra a Órdenes
        if (typeof window.refrescarModuloOrdenes === 'function') {
            window.refrescarModuloOrdenes(); // Refresca selectores e historial
        }
        if (typeof alternarPanelCrearOrden === 'function') { // Abre o cierra formulario crear orden según opción
            alternarPanelCrearOrden(Boolean(opts.abrirCrearOrden));
        }
    }

    if (idObjetivo === 'secAdministradores' && typeof window.refrescarModuloAdmin === 'function') { // Si entra a Administradores
        window.refrescarModuloAdmin(); // Refresca contadores de registros
    }
}

if (btnAbrirMenuLateral) { // Al pulsar botón de menú superior
    btnAbrirMenuLateral.addEventListener('click', function () {
        const estaAbierta = barraLateral && barraLateral.classList.contains('abierta');
        cambiarEstadoBarraLateral(!estaAbierta); // Alterna abrir/cerrar
    });
}

if (btnCerrarMenuLateral) { // Al pulsar botón cerrar en la barra lateral
    btnCerrarMenuLateral.addEventListener('click', function () {
        cambiarEstadoBarraLateral(false); // Cierra barra lateral
    });
}

if (overlayLateral) { // Al pulsar fuera de la barra lateral (sobre el fondo oscuro)
    overlayLateral.addEventListener('click', function () {
        cambiarEstadoBarraLateral(false); // Cierra barra lateral
    });
}

botonesPestana.forEach(function (boton) { // Escucha clic en cada opción de la barra lateral
    boton.addEventListener('click', function () {
        const idObjetivo = boton.getAttribute('data-seccion'); // Sección destino
        const abrirCrear = boton.getAttribute('data-abrir-crear') === 'true'; // Indica si debe desplegar Crear Orden
        const titulo = boton.getAttribute('data-titulo') || boton.textContent.trim(); // Título de pantalla

        activarSeccion(idObjetivo, { // Activa la sección solicitada
            botonActivo: boton,
            abrirCrearOrden: abrirCrear,
            titulo: titulo
        });

        cambiarEstadoBarraLateral(false); // Cierra la barra lateral tras elegir una opción
    });
});

// ==========================================
// 3. REFERENCIAS Y UTILIDADES DE IMÁGENES
// ==========================================
const formDomiciliario = document.getElementById('formDomiciliario');
const tablaDomiciliarios = document.getElementById('tablaDomiciliarios');
const inputEditandoId = document.getElementById('domEditandoId');
const tituloFormDom = document.getElementById('tituloFormDom');
const btnGuardarDom = document.getElementById('btnGuardarDom');
const btnCancelarDom = document.getElementById('btnCancelarDom');

const selectTipoCedula = document.getElementById('domTipoCedula');
const inputCedula = document.getElementById('domCedula');

const selectTieneEnfermedad = document.getElementById('domTieneEnfermedad');
const inputDetalleEnfermedad = document.getElementById('domDetalleEnfermedad');

const inputImgCedula = document.getElementById('imgCedula');
const previewCedula = document.getElementById('previewCedula');

const inputImgLicencia = document.getElementById('imgLicencia');
const previewLicencia = document.getElementById('previewLicencia');

const inputImgCarnetCirculacion = document.getElementById('imgCarnetCirculacion');
const previewCarnetCirculacion = document.getElementById('previewCarnetCirculacion');

const inputImgRcv = document.getElementById('imgRcv');
const previewRcv = document.getElementById('previewRcv');

const inputImgCertMedico = document.getElementById('imgCertMedico');
const previewCertMedico = document.getElementById('previewCertMedico');

let fotoCedulaActual = '';
let fotoLicenciaActual = '';
let fotoCarnetCirculacionActual = '';
let fotoRcvActual = '';
let fotoCertMedicoActual = '';

function leerImagenComoDataURL(inputArchivo, elementoPreview, callback) {
    const archivo = inputArchivo.files[0];

    if (!archivo) {
        callback('');
        return;
    }

    if (!archivo.type.startsWith('image/')) {
        alert('Por favor selecciona un archivo de imagen válido (JPG, PNG, etc.).');
        inputArchivo.value = '';
        callback('');
        return;
    }

    const lector = new FileReader();

    lector.onload = function (e) {
        const dataURL = e.target.result;
        elementoPreview.src = dataURL;
        elementoPreview.style.display = 'block';
        callback(dataURL);
    };

    lector.readAsDataURL(archivo);
}

inputImgCedula.addEventListener('change', function () {
    leerImagenComoDataURL(inputImgCedula, previewCedula, function (resultado) {
        fotoCedulaActual = resultado;
    });
});

inputImgLicencia.addEventListener('change', function () {
    leerImagenComoDataURL(inputImgLicencia, previewLicencia, function (resultado) {
        fotoLicenciaActual = resultado;
    });
});

inputImgCarnetCirculacion.addEventListener('change', function () {
    leerImagenComoDataURL(inputImgCarnetCirculacion, previewCarnetCirculacion, function (resultado) {
        fotoCarnetCirculacionActual = resultado;
    });
});

inputImgRcv.addEventListener('change', function () {
    leerImagenComoDataURL(inputImgRcv, previewRcv, function (resultado) {
        fotoRcvActual = resultado;
    });
});

inputImgCertMedico.addEventListener('change', function () {
    leerImagenComoDataURL(inputImgCertMedico, previewCertMedico, function (resultado) {
        fotoCertMedicoActual = resultado;
    });
});

function abrirImagenGrande(dataURL, titulo) {
    if (!dataURL) return;
    const ventana = window.open('', '_blank');
    if (ventana) {
        ventana.document.write(`
            <title>${titulo}</title>
            <body style="margin:0;background:#111;display:flex;justify-content:center;align-items:center;min-height:100vh;">
                <img src="${dataURL}" alt="${titulo}" style="max-width:95%;max-height:95vh;border-radius:8px;">
            </body>
        `);
    }
}

// ==========================================
// 4. GENERADOR DE ARCHIVO .PDF CON IMÁGENES INCRUSTADAS
// ==========================================
function limpiarTextoPDF(texto) {
    return String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ñ/g, 'n')
        .replace(/Ñ/g, 'N')
        .replace(/[^\x20-\x7E]/g, '')
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');
}

function limpiarNombreArchivo(nombre) {
    const limpio = String(nombre || 'archivo')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '');
    return limpio || 'archivo';
}

function textoABytes(texto) {
    const bytes = new Uint8Array(texto.length);
    for (let i = 0; i < texto.length; i++) {
        bytes[i] = texto.charCodeAt(i) & 0xff;
    }
    return bytes;
}

function concatenarBytes(listaArreglos) {
    let longitudTotal = 0;
    listaArreglos.forEach(arr => longitudTotal += arr.length);

    const resultado = new Uint8Array(longitudTotal);
    let desplazamiento = 0;
    listaArreglos.forEach(arr => {
        resultado.set(arr, desplazamiento);
        desplazamiento += arr.length;
    });
    return resultado;
}

function prepararImagenParaPDF(dataURL) {
    return new Promise(function (resolve) {
        if (!dataURL) {
            resolve(null);
            return;
        }

        const img = new Image();
        img.onload = function () {
            const maxAncho = 900;
            let ancho = img.width;
            let alto = img.height;

            if (ancho > maxAncho) {
                alto = Math.round((alto * maxAncho) / ancho);
                ancho = maxAncho;
            }

            const canvas = document.createElement('canvas');
            canvas.width = ancho;
            canvas.height = alto;

            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, ancho, alto);
            ctx.drawImage(img, 0, 0, ancho, alto);

            const jpegDataURL = canvas.toDataURL('image/jpeg', 0.85);
            const base64 = jpegDataURL.split(',')[1];
            const binarioStr = atob(base64);
            const bytesJPEG = new Uint8Array(binarioStr.length);

            for (let i = 0; i < binarioStr.length; i++) {
                bytesJPEG[i] = binarioStr.charCodeAt(i);
            }

            resolve({
                bytes: bytesJPEG,
                width: ancho,
                height: alto
            });
        };

        img.onerror = function () {
            resolve(null);
        };

        img.src = dataURL;
    });
}

async function descargarPDFDomiciliario(id) {
    const dom = domiciliarios.find(d => d.id === id);
    if (!dom) return;

    const textoEnfermedad = dom.tieneEnfermedad === 'Sí'
        ? `Si (${dom.detalleEnfermedad})`
        : 'No';

    const [jpegCedula, jpegLicencia, jpegCarnet, jpegRcv, jpegCertMedico] = await Promise.all([
        prepararImagenParaPDF(dom.imgCedula),
        prepararImagenParaPDF(dom.imgLicencia),
        prepararImagenParaPDF(dom.imgCarnetCirculacion),
        prepararImagenParaPDF(dom.imgRcv),
        prepararImagenParaPDF(dom.imgCertMedico)
    ]);

    const lineasPagina1 = [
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
    ];

    let streamPag1 = 'BT\n/F1 11 Tf\n50 745 Td\n16 TL\n';
    lineasPagina1.forEach(function (linea, idx) {
        const seguro = limpiarTextoPDF(linea);
        if (idx === 0) {
            streamPag1 += `/F1 15 Tf\n(${seguro}) Tj\n/F1 11 Tf\nT*\n`;
        } else {
            streamPag1 += `(${seguro}) Tj\nT*\n`;
        }
    });
    streamPag1 += 'ET\n';

    const tarjetasDocumentos = [
        { titulo: `1. Cedula (${dom.cedulaCompleta})`, img: jpegCedula },
        { titulo: `2. Licencia (${dom.licencia})`, img: jpegLicencia },
        { titulo: `3. Carnet Circulacion (${dom.carnetCirculacion})`, img: jpegCarnet },
        { titulo: `4. RCV (${dom.rcv})`, img: jpegRcv },
        { titulo: `5. Certificado Medico (${dom.certMedico})`, img: jpegCertMedico }
    ];

    let streamPag2 = 'BT\n/F1 14 Tf\n50 755 Td\n(4. SOPORTES VISUALES Y DOCUMENTOS ADJUNTOS) Tj\nET\n';

    const anchoCaja = 240;
    const altoCaja = 185;
    const margenIzq = 50;
    const separacionX = 270;
    const inicioY = 535;
    const pasoY = 225;

    const listaObjetosImagen = [];
    let recursosXObject = '';

    tarjetasDocumentos.forEach(function (doc, idx) {
        const col = idx % 2;
        const fila = Math.floor(idx / 2);
        const x = margenIzq + col * separacionX;
        const y = inicioY - fila * pasoY;

        const tituloSeguro = limpiarTextoPDF(doc.titulo);
        streamPag2 += `BT\n/F1 10 Tf\n${x} ${y + altoCaja + 8} Td\n(${tituloSeguro}) Tj\nET\n`;
        streamPag2 += `0.75 0.75 0.75 RG\n1 w\n${x} ${y} ${anchoCaja} ${altoCaja} re\nS\n`;

        if (doc.img) {
            const nombreRecurso = `Im${listaObjetosImagen.length + 1}`;
            listaObjetosImagen.push({
                nombre: nombreRecurso,
                data: doc.img
            });

            const pad = 6;
            const maxW = anchoCaja - pad * 2;
            const maxH = altoCaja - pad * 2;
            const escala = Math.min(maxW / doc.img.width, maxH / doc.img.height);
            const drawW = (doc.img.width * escala).toFixed(2);
            const drawH = (doc.img.height * escala).toFixed(2);
            const drawX = (x + (anchoCaja - drawW) / 2).toFixed(2);
            const drawY = (y + (altoCaja - drawH) / 2).toFixed(2);

            streamPag2 += `q\n${drawW} 0 0 ${drawH} ${drawX} ${drawY} cm\n/${nombreRecurso} Do\nQ\n`;
        } else {
            streamPag2 += `BT\n/F1 10 Tf\n${x + 65} ${y + altoCaja / 2} Td\n(Imagen no adjuntada) Tj\nET\n`;
        }
    });

    const partesBinarias = [];
    const offsets = [0];
    let byteActual = 0;

    function agregarTexto(str) {
        const bytes = textoABytes(str);
        partesBinarias.push(bytes);
        byteActual += bytes.length;
    }

    function iniciarObjeto(numObj) {
        offsets[numObj] = byteActual;
        agregarTexto(`${numObj} 0 obj\n`);
    }

    function finalizarObjeto() {
        agregarTexto('endobj\n');
    }

    listaObjetosImagen.forEach(function (item, i) {
        const objIdImg = 8 + i;
        recursosXObject += `/${item.nombre} ${objIdImg} 0 R `;
    });

    agregarTexto('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    iniciarObjeto(1);
    agregarTexto('<< /Type /Catalog /Pages 2 0 R >>\n');
    finalizarObjeto();

    iniciarObjeto(2);
    agregarTexto('<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>\n');
    finalizarObjeto();

    iniciarObjeto(3);
    agregarTexto('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >>\n');
    finalizarObjeto();

    iniciarObjeto(4);
    const dictXObject = recursosXObject ? `/XObject << ${recursosXObject}>>` : '';
    agregarTexto(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> ${dictXObject} >> >>\n`);
    finalizarObjeto();

    const bytesStream1 = textoABytes(streamPag1);
    iniciarObjeto(5);
    agregarTexto(`<< /Length ${bytesStream1.length} >>\nstream\n`);
    partesBinarias.push(bytesStream1);
    byteActual += bytesStream1.length;
    agregarTexto('\nendstream\n');
    finalizarObjeto();

    const bytesStream2 = textoABytes(streamPag2);
    iniciarObjeto(6);
    agregarTexto(`<< /Length ${bytesStream2.length} >>\nstream\n`);
    partesBinarias.push(bytesStream2);
    byteActual += bytesStream2.length;
    agregarTexto('\nendstream\n');
    finalizarObjeto();

    iniciarObjeto(7);
    agregarTexto('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\n');
    finalizarObjeto();

    listaObjetosImagen.forEach(function (item, i) {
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
    });

    const posXref = byteActual;
    const totalObjetos = 8 + listaObjetosImagen.length;
    agregarTexto(`xref\n0 ${totalObjetos}\n`);
    agregarTexto('0000000000 65535 f \n');
    for (let i = 1; i < totalObjetos; i++) {
        agregarTexto(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }

    agregarTexto(
        'trailer\n' +
        `<< /Size ${totalObjetos} /Root 1 0 R >>\n` +
        'startxref\n' +
        `${posXref}\n` +
        '%%EOF'
    );

    const pdfBinarioFinal = concatenarBytes(partesBinarias);
    const blobPDF = new Blob([pdfBinarioFinal], { type: 'application/pdf' });
    const urlPDF = URL.createObjectURL(blobPDF);

    const enlaceDescarga = document.createElement('a');
    enlaceDescarga.href = urlPDF;
    enlaceDescarga.download = `expediente_${limpiarNombreArchivo(dom.nombre)}.pdf`;
    document.body.appendChild(enlaceDescarga);
    enlaceDescarga.click();
    document.body.removeChild(enlaceDescarga);

    setTimeout(function () {
        URL.revokeObjectURL(urlPDF);
    }, 1000);
}

// ==========================================
// 5. LÓGICA DE TRABAJADORES (CREAR, EDITAR, ELIMINAR)
// ==========================================
selectTieneEnfermedad.addEventListener('change', function () {
    if (selectTieneEnfermedad.value === 'Sí') {
        inputDetalleEnfermedad.disabled = false;
        inputDetalleEnfermedad.required = true;
    } else {
        inputDetalleEnfermedad.disabled = true;
        inputDetalleEnfermedad.value = '';
        inputDetalleEnfermedad.required = false;
    }
});

formDomiciliario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const nombre = document.getElementById('domNombre').value.trim();
    const tipoCedula = selectTipoCedula.value;
    const numeroCedula = inputCedula.value.trim().replace(/^[VvEeJj]-?/i, '');
    const cedulaCompleta = `${obtenerLetraCedula(tipoCedula)}-${numeroCedula}`;
    const edad = parseInt(document.getElementById('domEdad').value, 10);
    const telefono = document.getElementById('domTelefono').value.trim();
    const correo = document.getElementById('domCorreo').value.trim();

    const licencia = document.getElementById('domLicencia').value;
    const vehiculo = document.getElementById('domVehiculo').value;
    const carnetCirculacion = document.getElementById('domCarnetCirculacion').value;
    const rcv = document.getElementById('domRcv').value;

    const tieneEnfermedad = selectTieneEnfermedad.value;
    const detalleEnfermedad = tieneEnfermedad === 'Sí'
        ? (inputDetalleEnfermedad.value.trim() || 'No especificado')
        : 'Ninguna';
    const certMedico = document.getElementById('domCertMedico').value;

    const idEnEdicion = inputEditandoId.value;

    if (idEnEdicion) {
        const indice = domiciliarios.findIndex(d => d.id === idEnEdicion);

        if (indice !== -1) {
            const anterior = domiciliarios[indice];

            domiciliarios[indice] = {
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
            };
            alert('¡Datos del domiciliario actualizados!');
        }
    } else {
        const nuevoDomiciliario = {
            id: Date.now().toString() + Math.floor(Math.random() * 1000),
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
            fecha: new Date().toLocaleString()
        };

        domiciliarios.push(nuevoDomiciliario);
        alert('¡Domiciliario registrado con éxito!');
    }

    const guardadoOk = guardarTodo();
    if (!guardadoOk) {
        if (!idEnEdicion) {
            domiciliarios.pop();
        }
        return;
    }

    resetearFormularioDomiciliario();
    renderizarDomiciliarios();
    if (typeof window.refrescarModuloOrdenes === 'function') {
        window.refrescarModuloOrdenes();
    }
    if (typeof window.refrescarModuloAdmin === 'function') {
        window.refrescarModuloAdmin();
    }
});

function iniciarEdicionDomiciliario(id) {
    const dom = domiciliarios.find(d => d.id === id);
    if (!dom) return;

    inputEditandoId.value = dom.id;
    document.getElementById('domNombre').value = dom.nombre;
    selectTipoCedula.value = dom.tipoCedula || 'Venezolano';
    inputCedula.value = dom.numeroCedula && dom.numeroCedula !== '-' ? dom.numeroCedula : '';
    document.getElementById('domEdad').value = dom.edad === '-' ? '' : dom.edad;
    document.getElementById('domTelefono').value = dom.telefono;
    document.getElementById('domCorreo').value = dom.correo === '-' ? '' : dom.correo;

    document.getElementById('domLicencia').value = dom.licencia === 'No especificado' ? '' : dom.licencia;
    document.getElementById('domVehiculo').value = dom.vehiculo === '-' ? '' : dom.vehiculo;
    document.getElementById('domCarnetCirculacion').value = dom.carnetCirculacion === 'No especificado' ? '' : dom.carnetCirculacion;
    document.getElementById('domRcv').value = dom.rcv === 'No especificado' ? '' : dom.rcv;

    selectTieneEnfermedad.value = dom.tieneEnfermedad || 'No';
    if (dom.tieneEnfermedad === 'Sí') {
        inputDetalleEnfermedad.disabled = false;
        inputDetalleEnfermedad.required = true;
        inputDetalleEnfermedad.value = dom.detalleEnfermedad === 'Ninguna' ? '' : dom.detalleEnfermedad;
    } else {
        inputDetalleEnfermedad.disabled = true;
        inputDetalleEnfermedad.required = false;
        inputDetalleEnfermedad.value = '';
    }
    document.getElementById('domCertMedico').value = dom.certMedico === 'No especificado' ? '' : dom.certMedico;

    fotoCedulaActual = '';
    fotoLicenciaActual = '';
    fotoCarnetCirculacionActual = '';
    fotoRcvActual = '';
    fotoCertMedicoActual = '';

    mostrarPreviewExistente(previewCedula, dom.imgCedula);
    mostrarPreviewExistente(previewLicencia, dom.imgLicencia);
    mostrarPreviewExistente(previewCarnetCirculacion, dom.imgCarnetCirculacion);
    mostrarPreviewExistente(previewRcv, dom.imgRcv);
    mostrarPreviewExistente(previewCertMedico, dom.imgCertMedico);

    tituloFormDom.textContent = `Editando Domiciliario: ${dom.nombre}`;
    btnGuardarDom.textContent = 'Actualizar Domiciliario';
    btnCancelarDom.style.display = 'inline-block';

    formDomiciliario.scrollIntoView({ behavior: 'smooth' });
}

function mostrarPreviewExistente(imgElemento, dataURL) {
    if (dataURL) {
        imgElemento.src = dataURL;
        imgElemento.style.display = 'block';
    } else {
        imgElemento.src = '';
        imgElemento.style.display = 'none';
    }
}

function eliminarDomiciliario(id) {
    const dom = domiciliarios.find(d => d.id === id);
    if (!dom) return;

    const confirmar = confirm(`¿Seguro que deseas eliminar a "${dom.nombre}"?`);
    if (!confirmar) return;

    domiciliarios = domiciliarios.filter(d => d.id !== id);

    if (inputEditandoId.value === id) {
        resetearFormularioDomiciliario();
    }

    guardarTodo();
    renderizarDomiciliarios();
    if (typeof window.refrescarModuloOrdenes === 'function') {
        window.refrescarModuloOrdenes();
    }
    if (typeof window.refrescarModuloAdmin === 'function') {
        window.refrescarModuloAdmin();
    }
}

function resetearFormularioDomiciliario() {
    formDomiciliario.reset();
    inputEditandoId.value = '';
    selectTipoCedula.value = 'Venezolano';
    inputDetalleEnfermedad.disabled = true;
    inputDetalleEnfermedad.required = false;

    fotoCedulaActual = '';
    fotoLicenciaActual = '';
    fotoCarnetCirculacionActual = '';
    fotoRcvActual = '';
    fotoCertMedicoActual = '';

    mostrarPreviewExistente(previewCedula, '');
    mostrarPreviewExistente(previewLicencia, '');
    mostrarPreviewExistente(previewCarnetCirculacion, '');
    mostrarPreviewExistente(previewRcv, '');
    mostrarPreviewExistente(previewCertMedico, '');

    tituloFormDom.textContent = 'Registrar Domiciliario';
    btnGuardarDom.textContent = 'Guardar Domiciliario';
    btnCancelarDom.style.display = 'none';
}

btnCancelarDom.addEventListener('click', function () {
    resetearFormularioDomiciliario();
});

function crearCeldaDocumento(estado, imagenDataURL, tituloDoc) {
    const td = document.createElement('td');
    td.textContent = estado;

    if (imagenDataURL) {
        const mini = document.createElement('img');
        mini.src = imagenDataURL;
        mini.alt = tituloDoc;
        mini.title = 'Clic para ver en grande';
        mini.className = 'miniatura-tabla';
        mini.addEventListener('click', function () {
            abrirImagenGrande(imagenDataURL, tituloDoc);
        });
        td.appendChild(mini);
    } else {
        const sinFoto = document.createElement('div');
        sinFoto.style.fontSize = '11px';
        sinFoto.style.color = '#777';
        sinFoto.textContent = '(Sin imagen)';
        td.appendChild(sinFoto);
    }

    return td;
}

function renderizarDomiciliarios() {
    tablaDomiciliarios.innerHTML = '';

    domiciliarios.forEach(function (dom) {
        const fila = document.createElement('tr');

        const textoEnfermedad = dom.tieneEnfermedad === 'Sí'
            ? `Sí (${dom.detalleEnfermedad})`
            : 'No';

        const tdIdentidad = document.createElement('td');
        tdIdentidad.innerHTML = `<strong>${dom.nombre}</strong><br>Edad: ${dom.edad} años`;

        const etiquetaCedula = `${dom.cedulaCompleta} (${dom.tipoCedula})`;
        const tdCedula = crearCeldaDocumento(etiquetaCedula, dom.imgCedula, `Cédula - ${dom.nombre}`);

        const tdContacto = document.createElement('td');
        tdContacto.innerHTML = `Tel: ${dom.telefono}<br>Correo: ${dom.correo}`;

        const tdLicencia = crearCeldaDocumento(dom.licencia, dom.imgLicencia, `Licencia - ${dom.nombre}`);

        const tdVehiculo = document.createElement('td');
        tdVehiculo.innerHTML = `
            <strong>Vehículo:</strong> ${dom.vehiculo}<br>
            <strong>Carnet circ.:</strong> ${dom.carnetCirculacion}<br>
            <strong>RCV:</strong> ${dom.rcv}
        `;
        if (dom.imgCarnetCirculacion) {
            const miniCarnet = document.createElement('img');
            miniCarnet.src = dom.imgCarnetCirculacion;
            miniCarnet.alt = `Carnet Circulación - ${dom.nombre}`;
            miniCarnet.title = 'Carnet de circulación (clic para ampliar)';
            miniCarnet.className = 'miniatura-tabla';
            miniCarnet.addEventListener('click', function () {
                abrirImagenGrande(dom.imgCarnetCirculacion, `Carnet Circulación - ${dom.nombre}`);
            });
            tdVehiculo.appendChild(miniCarnet);
        }
        if (dom.imgRcv) {
            const miniRcv = document.createElement('img');
            miniRcv.src = dom.imgRcv;
            miniRcv.alt = `RCV - ${dom.nombre}`;
            miniRcv.title = 'RCV (clic para ampliar)';
            miniRcv.className = 'miniatura-tabla';
            miniRcv.addEventListener('click', function () {
                abrirImagenGrande(dom.imgRcv, `RCV - ${dom.nombre}`);
            });
            tdVehiculo.appendChild(miniRcv);
        }

        const tdSalud = document.createElement('td');
        tdSalud.innerHTML = `
            <strong>Enfermedad:</strong> ${textoEnfermedad}<br>
            <strong>Cert. médico:</strong> ${dom.certMedico}
        `;
        if (dom.imgCertMedico) {
            const miniCert = document.createElement('img');
            miniCert.src = dom.imgCertMedico;
            miniCert.alt = `Certificado Médico - ${dom.nombre}`;
            miniCert.title = 'Certificado médico (clic para ampliar)';
            miniCert.className = 'miniatura-tabla';
            miniCert.addEventListener('click', function () {
                abrirImagenGrande(dom.imgCertMedico, `Certificado Médico - ${dom.nombre}`);
            });
            tdSalud.appendChild(miniCert);
        }

        const tdAcciones = document.createElement('td');

        const btnPDF = document.createElement('button');
        btnPDF.type = 'button';
        btnPDF.className = 'btn-pdf';
        btnPDF.textContent = '📥 Descargar PDF';
        btnPDF.addEventListener('click', function () {
            descargarPDFDomiciliario(dom.id);
        });

        const btnEditar = document.createElement('button');
        btnEditar.type = 'button';
        btnEditar.className = 'btn-editar';
        btnEditar.textContent = '✏️ Editar';
        btnEditar.addEventListener('click', function () {
            iniciarEdicionDomiciliario(dom.id);
        });

        const btnEliminar = document.createElement('button');
        btnEliminar.type = 'button';
        btnEliminar.className = 'btn-eliminar';
        btnEliminar.textContent = '🗑️ Eliminar';
        btnEliminar.addEventListener('click', function () {
            eliminarDomiciliario(dom.id);
        });

        tdAcciones.appendChild(btnPDF);
        tdAcciones.appendChild(btnEditar);
        tdAcciones.appendChild(btnEliminar);

        fila.appendChild(tdIdentidad);
        fila.appendChild(tdCedula);
        fila.appendChild(tdContacto);
        fila.appendChild(tdLicencia);
        fila.appendChild(tdVehiculo);
        fila.appendChild(tdSalud);
        fila.appendChild(tdAcciones);

        tablaDomiciliarios.appendChild(fila);
    });
}

// ==========================================
// 6. LÓGICA DE PRODUCTOS E INVENTARIO (EDICIÓN DE PRECIO EN PANTALLA)
// ==========================================
const formProducto = document.getElementById('formProducto');
const tablaStock = document.getElementById('tablaStock');
const selectMovProducto = document.getElementById('movProducto');

const panelEditarPrecio = document.getElementById('panelEditarPrecio');
const tituloEditarPrecio = document.getElementById('tituloEditarPrecio');
const inputEditPrecioProdId = document.getElementById('editPrecioProdId');
const inputNuevoPrecio = document.getElementById('inputNuevoPrecio');
const btnGuardarNuevoPrecio = document.getElementById('btnGuardarNuevoPrecio');
const btnCancelarNuevoPrecio = document.getElementById('btnCancelarNuevoPrecio');

function abrirEditorPrecioProducto(idProducto) {
    const prod = productos.find(p => String(p.id) === String(idProducto));
    if (!prod) return;

    inputEditPrecioProdId.value = prod.id;
    tituloEditarPrecio.textContent = `💲 Editando precio de: ${prod.nombre} [${prod.codigoId}]`;
    inputNuevoPrecio.value = Number(prod.precio || 0).toFixed(2);
    panelEditarPrecio.classList.add('visible');
    inputNuevoPrecio.focus();
    inputNuevoPrecio.select();
    panelEditarPrecio.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function cerrarEditorPrecioProducto() {
    inputEditPrecioProdId.value = '';
    inputNuevoPrecio.value = '';
    panelEditarPrecio.classList.remove('visible');
}

btnGuardarNuevoPrecio.addEventListener('click', function () {
    const idProd = inputEditPrecioProdId.value;
    const prod = productos.find(p => String(p.id) === String(idProd));
    if (!prod) return;

    const valorNormalizado = Number(String(inputNuevoPrecio.value).replace(',', '.').trim());
    if (!Number.isFinite(valorNormalizado) || valorNormalizado < 0) {
        alert('Ingresa un precio válido mayor o igual a 0.');
        return;
    }

    prod.precio = Number(valorNormalizado.toFixed(2));
    guardarTodo();
    cerrarEditorPrecioProducto();
    renderizarInventario();

    if (typeof window.refrescarModuloOrdenes === 'function') {
        window.refrescarModuloOrdenes();
    }
});

btnCancelarNuevoPrecio.addEventListener('click', function () {
    cerrarEditorPrecioProducto();
});

formProducto.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const codigoId = document.getElementById('prodCodigoId').value.trim();
    const nombreProd = document.getElementById('prodNombre').value.trim();
    const proveedorProd = document.getElementById('prodProveedor').value.trim();
    const precioProd = Number(String(document.getElementById('prodPrecio').value).replace(',', '.'));
    const stockInicial = parseInt(document.getElementById('prodStockInicial').value, 10) || 0;
    const notaProd = document.getElementById('prodNota').value.trim() || '-';
    const notasMalEstadoProd = document.getElementById('prodNotasMalEstado').value.trim() || 'Ninguna';

    if (!Number.isFinite(precioProd) || precioProd < 0) {
        alert('Ingresa un precio unitario válido (0 o mayor).');
        return;
    }

    const yaExisteId = productos.some(p => p.codigoId.toLowerCase() === codigoId.toLowerCase());
    if (yaExisteId) {
        alert(`Ya existe un producto registrado con el ID "${codigoId}". Usa otro ID.`);
        return;
    }

    const yaExisteNombre = productos.some(p => p.nombre.toLowerCase() === nombreProd.toLowerCase());
    if (yaExisteNombre) {
        alert('Ese producto ya existe en el inventario. Usa Entradas/Salidas para modificar su stock.');
        return;
    }

    const nuevoProducto = {
        id: Date.now().toString() + Math.floor(Math.random() * 1000),
        codigoId: codigoId,
        nombre: nombreProd,
        proveedor: proveedorProd,
        precio: Number(precioProd.toFixed(2)),
        stock: stockInicial,
        nota: notaProd,
        notasMalEstado: notasMalEstadoProd
    };

    productos.push(nuevoProducto);

    if (stockInicial > 0) {
        movimientos.unshift({
            fecha: new Date().toLocaleString(),
            producto: `${nombreProd} [${codigoId}]`,
            tipo: 'ENTRADA',
            cantidad: stockInicial,
            nota: `Stock inicial (Proveedor: ${proveedorProd} | Precio: $${nuevoProducto.precio.toFixed(2)})`
        });
    }

    guardarTodo();
    formProducto.reset();
    document.getElementById('prodPrecio').value = '0.00';
    renderizarInventario();

    if (typeof window.refrescarModuloOrdenes === 'function') {
        window.refrescarModuloOrdenes();
    }
    if (typeof window.refrescarModuloAdmin === 'function') {
        window.refrescarModuloAdmin();
    }
});

// ==========================================
// 7. LÓGICA DE ENTRADAS Y SALIDAS
// ==========================================
const formMovimiento = document.getElementById('formMovimiento');
const tablaMovimientos = document.getElementById('tablaMovimientos');

formMovimiento.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const idProducto = selectMovProducto.value;
    const tipo = document.getElementById('movTipo').value;
    const cantidad = parseInt(document.getElementById('movCantidad').value, 10);
    const nota = document.getElementById('movNota').value.trim() || '-';

    const productoEncontrado = productos.find(p => p.id === idProducto);
    if (!productoEncontrado) {
        alert('Selecciona un producto válido.');
        return;
    }

    if (tipo === 'SALIDA' && cantidad > productoEncontrado.stock) {
        alert(`Stock insuficiente. Solo hay ${productoEncontrado.stock} unidades de "${productoEncontrado.nombre}".`);
        return;
    }

    if (tipo === 'ENTRADA') {
        productoEncontrado.stock += cantidad;
    } else {
        productoEncontrado.stock -= cantidad;
    }

    movimientos.unshift({
        fecha: new Date().toLocaleString(),
        producto: `${productoEncontrado.nombre} [${productoEncontrado.codigoId}]`,
        tipo: tipo,
        cantidad: cantidad,
        nota: nota
    });

    guardarTodo();
    formMovimiento.reset();
    renderizarInventario();

    if (typeof window.refrescarModuloOrdenes === 'function') {
        window.refrescarModuloOrdenes();
    }
    if (typeof window.refrescarModuloAdmin === 'function') {
        window.refrescarModuloAdmin();
    }
});

function renderizarInventario() {
    tablaStock.innerHTML = '';
    productos.forEach(function (prod) {
        const fila = document.createElement('tr');
        const tieneMalEstado = prod.notasMalEstado && prod.notasMalEstado !== 'Ninguna';
        const contenidoMalEstado = tieneMalEstado
            ? `<span class="alerta-mal-estado">⚠️ ${prod.notasMalEstado}</span>`
            : 'Ninguna';

        const tdId = document.createElement('td');
        tdId.innerHTML = `<strong>${prod.codigoId}</strong>`;

        const tdNombre = document.createElement('td');
        tdNombre.innerHTML = `<strong>${prod.nombre}</strong>`;

        const tdProveedor = document.createElement('td');
        tdProveedor.textContent = prod.proveedor;

        const tdPrecio = document.createElement('td');
        tdPrecio.innerHTML = `<strong>$${Number(prod.precio || 0).toFixed(2)}</strong>`;

        const tdStock = document.createElement('td');
        tdStock.innerHTML = `<strong>${prod.stock}</strong>`;

        const tdNota = document.createElement('td');
        tdNota.textContent = prod.nota;

        const tdMalEstado = document.createElement('td');
        tdMalEstado.innerHTML = contenidoMalEstado;

        const tdAcciones = document.createElement('td');
        const btnPrecio = document.createElement('button');
        btnPrecio.type = 'button';
        btnPrecio.className = 'btn-editar';
        btnPrecio.textContent = '💲 Editar precio';
        btnPrecio.addEventListener('click', function () {
            abrirEditorPrecioProducto(prod.id);
        });
        tdAcciones.appendChild(btnPrecio);

        fila.appendChild(tdId);
        fila.appendChild(tdNombre);
        fila.appendChild(tdProveedor);
        fila.appendChild(tdPrecio);
        fila.appendChild(tdStock);
        fila.appendChild(tdNota);
        fila.appendChild(tdMalEstado);
        fila.appendChild(tdAcciones);

        tablaStock.appendChild(fila);
    });

    selectMovProducto.innerHTML = '';
    if (productos.length === 0) {
        selectMovProducto.innerHTML = '<option value="">Primero agrega un producto...</option>';
    } else {
        productos.forEach(function (prod) {
            const opcion = document.createElement('option');
            opcion.value = prod.id;
            opcion.textContent = `[${prod.codigoId}] ${prod.nombre} (Stock: ${prod.stock} | $${Number(prod.precio || 0).toFixed(2)})`;
            selectMovProducto.appendChild(opcion);
        });
    }

    tablaMovimientos.innerHTML = '';
    movimientos.forEach(function (mov) {
        const fila = document.createElement('tr');
        const claseTipo = mov.tipo === 'ENTRADA' ? 'entrada' : 'salida';
        fila.innerHTML = `
            <td>${mov.fecha}</td>
            <td>${mov.producto}</td>
            <td class="${claseTipo}">${mov.tipo}</td>
            <td>${mov.cantidad}</td>
            <td>${mov.nota}</td>
        `;
        tablaMovimientos.appendChild(fila);
    });
}

// ==========================================
// 8. GUARDADO EN LOCALSTORAGE
// ==========================================
function guardarTodo() {
    try {
        localStorage.setItem('app_domiciliarios', JSON.stringify(domiciliarios));
        localStorage.setItem('app_productos', JSON.stringify(productos));
        localStorage.setItem('app_movimientos', JSON.stringify(movimientos));
        return true;
    } catch (error) {
        alert('No se pudo guardar en memoria local: las imágenes son muy pesadas para localStorage. Prueba con imágenes más ligeras.');
        return false;
    }
}

renderizarDomiciliarios();
renderizarInventario();