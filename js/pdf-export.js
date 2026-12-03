// ============================================================================
// MÓDULO DE EXPORTACIÓN E IMPRESIÓN PDF: js/pdf-export.js
// Genera vistas imprimibles (ventana emergente + window.print()) para:
// 1) Guía de Paquete (105mm x 148mm ordenada por flujo logístico + SVG + logo)
// 2) Expediente de Domiciliario (A4 con datos, salud y fotos)
// 3) Relación de Despacho y Entrega (A4 con cliente, asignación, ítems y firmas)
// 4) Comprobante de Pedido / Factura / Nota de Entrega (A4 para el cliente)
// 5) Reporte de Inventario Actual (A4 filtrado o completo)
// Incluye además alias compatibles con los botones de js/ordenes.js.
// ============================================================================

/**
 * Escapa caracteres especiales para evitar romper el HTML del documento imprimible.
 * @param {*} texto
 * @returns {string}
 */
function escaparHTMLSeguro(texto) { // Sanitiza cadenas antes de interpolarlas en HTML
  return String(texto ?? '-') // Convierte null/undefined a guion por defecto
    .replace(/&/g, '&amp;') // Escapa ampersand
    .replace(/</g, '&lt;') // Escapa menor que
    .replace(/>/g, '&gt;') // Escapa mayor que
    .replace(/"/g, '&quot;') // Escapa comillas dobles
    .replace(/'/g, '&#39;'); // Escapa comilla simple
}

/**
 * Resuelve la URL absoluta del logo NexStock para ventanas emergentes.
 * @returns {string}
 */
function obtenerLogoAppURL() { // Construye la ruta completa hacia css/NexStock.png
  try { // Intenta resolver desde window.location.href
    return new URL('css/NexStock.png', window.location.href).href; // Devuelve URL absoluta
  } catch (error) { // Si falla la construcción de URL
    return 'css/NexStock.png'; // Usa ruta relativa de respaldo
  }
}

/**
 * Genera un código de barras SVG decorativo/visual a partir del código de orden.
 * @param {string} textoCodigo
 * @returns {string}
 */
function generarSVGBarcodeSimple(textoCodigo) { // Construye barras SVG según códigos ASCII del texto
  const cadena = String(textoCodigo || 'ORD-000').trim().toUpperCase(); // Normaliza código en mayúsculas
  const barras = [2, 1, 2, 1, 3, 1]; // Patrón inicial de barras/espacios

  for (let i = 0; i < cadena.length; i++) { // Recorre cada carácter del código
    const codigo = cadena.charCodeAt(i); // Obtiene código ASCII del carácter
    const b1 = (codigo % 3) + 1; // Ancho de primera barra
    const e1 = ((codigo >> 2) % 2) + 1; // Ancho de primer espacio
    const b2 = ((codigo >> 4) % 3) + 1; // Ancho de segunda barra
    const e2 = ((codigo >> 6) % 2) + 1; // Ancho de segundo espacio
    barras.push(b1, e1, b2, e2); // Agrega secuencia al arreglo
  }

  barras.push(2, 1, 3, 1, 2); // Patrón final de cierre

  let posX = 0; // Posición horizontal acumulada en viewBox
  const rectangulos = []; // Lista de elementos <rect> a renderizar

  for (let j = 0; j < barras.length; j++) { // Recorre alternando barras y espacios
    const ancho = barras[j] * 2; // Escala el ancho de cada barra/espacio
    if (j % 2 === 0) { // Índices pares dibujan barra negra
      rectangulos.push(`<rect x="${posX}" y="0" width="${ancho}" height="52" fill="#000"/>`);
    }
    posX += ancho; // Avanza cursor horizontal
  }

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${posX} 52" width="100%" height="52" preserveAspectRatio="none" aria-label="Código de barras ${escaparHTMLSeguro(cadena)}">
      ${rectangulos.join('')}
    </svg>
  `; // Retorna SVG listo para incrustar
}

/**
 * Abre una ventana emergente con estilos de impresión y dispara window.print().
 * @param {string} tituloDocumento
 * @param {string} contenidoHTML
 * @param {string} [estiloPaginaPersonalizado]
 */
function abrirVentanaImpresionPDF(tituloDocumento, contenidoHTML, estiloPaginaPersonalizado) { // Crea vista imprimible en nueva ventana
  const ventana = window.open('', '_blank', 'width=900,height=720'); // Abre ventana emergente
  if (!ventana) { // Si el navegador bloquea popups
    alert('El navegador bloqueó la ventana emergente. Permite las ventanas emergentes para generar el PDF.');
    return; // Detiene la ejecución
  }

  const cssPagina = estiloPaginaPersonalizado || `
    @page { size: A4; margin: 14mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0; padding: 0; font-size: 13px; }
    .encabezado-pdf { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #1e1e2f; padding-bottom: 10px; margin-bottom: 16px; }
    .encabezado-pdf h1 { margin: 0; font-size: 20px; color: #1e1e2f; }
    .subtitulo-pdf { color: #555; font-size: 12px; margin-top: 3px; }
    .etiqueta-pdf { background: #1e1e2f; color: #fff; padding: 5px 10px; border-radius: 4px; font-weight: bold; font-size: 12px; }
    .bloque { border: 1px solid #ccc; border-radius: 6px; padding: 12px; margin-bottom: 14px; background: #fff; }
    .bloque h2 { margin: 0 0 8px 0; font-size: 14px; color: #0056b3; border-bottom: 1px solid #e0e0e0; padding-bottom: 4px; text-transform: uppercase; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; }
    .dato { margin-bottom: 4px; }
    .dato strong { color: #222; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #ccc; padding: 7px 8px; text-align: left; font-size: 12px; }
    th { background: #1e1e2f; color: #fff; }
    .total-box { text-align: right; font-size: 16px; font-weight: bold; margin-top: 10px; color: #0f5132; }
    .grid-fotos { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px; }
    .caja-foto { border: 1px solid #bbb; border-radius: 6px; padding: 8px; text-align: center; page-break-inside: avoid; }
    .caja-foto img { max-width: 100%; max-height: 185px; object-fit: contain; border-radius: 4px; margin-top: 6px; }
    .sin-foto { color: #777; font-style: italic; padding: 20px 0; }
    .pie-firmas { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-top: 36px; text-align: center; }
    .linea-firma { border-top: 1px solid #333; padding-top: 6px; font-size: 12px; }
    .barra-no-imprimir { background: #f0f4f8; padding: 10px; text-align: right; border-bottom: 1px solid #ccc; margin-bottom: 14px; }
    .btn-print { background: #198754; color: #fff; border: none; padding: 8px 14px; border-radius: 5px; font-weight: bold; cursor: pointer; }
    @media print { .barra-no-imprimir { display: none; } }
  `; // CSS por defecto tamaño A4 para documentos y reportes

  ventana.document.open(); // Abre flujo de escritura en la ventana emergente
  ventana.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>${escaparHTMLSeguro(tituloDocumento)}</title>
      <style>${cssPagina}</style>
    </head>
    <body>
      <div class="barra-no-imprimir">
        <button class="btn-print" onclick="window.print()">🖨️ Guardar como PDF / Imprimir</button>
      </div>
      ${contenidoHTML}
      <script>
        window.onload = function () {
          setTimeout(function () { window.print(); }, 350);
        };
      <\/script>
    </body>
    </html>
  `); // Escribe HTML completo del documento
  ventana.document.close(); // Finaliza la escritura del documento
}

/**
 * Busca una orden desde window.ordenes o localStorage ('app_ordenes').
 * @param {string} idOrden
 * @returns {Object|undefined}
 */
function obtenerOrdenPorId(idOrden) { // Localiza el objeto de orden por su ID
  const listaOrdenes = Array.isArray(window.ordenes) // Usa arreglo global si existe
    ? window.ordenes
    : (JSON.parse(localStorage.getItem('app_ordenes')) || []); // Si no, lee localStorage
  return listaOrdenes.find(o => String(o.id) === String(idOrden)); // Devuelve la orden coincidente
}

/**
 * Extrae datos del cliente soportando tanto campos planos (clienteNombre) como objeto (cliente.nombre).
 * @param {Object} ord
 * @returns {{ nombre: string, cedula: string, telefono: string, ubicacion: string }}
 */
function obtenerDatosClienteOrden(ord) { // Normaliza los datos del destinatario de una orden
  return {
    nombre: ord?.clienteNombre || ord?.cliente?.nombre || '-',
    cedula: ord?.clienteCedula || ord?.cliente?.cedula || '-',
    telefono: ord?.clienteTelefono || ord?.cliente?.telefono || '-',
    ubicacion: ord?.clienteUbicacion || ord?.cliente?.ubicacion || '-'
  };
}

/**
 * Normaliza los datos del domiciliario o modalidad de retiro en sede de una orden.
 * @param {Object} ord
 * @returns {{ nombre: string, cedula: string, telefono: string, vehiculo: string, esSede: boolean }}
 */
function obtenerAsignacionOrden(ord) { // Busca datos completos en window.domiciliarios o usa los guardados en la orden
  const esSede =
    ord?.retiroEnSede === true ||
    ord?.domiciliario?.id === 'RETIRO_SEDE' ||
    ord?.domiciliarioId === '__RETIRO_EN_SEDE__' ||
    ord?.domiciliarioId === 'RETIRO_SEDE' ||
    ord?.domiciliarioId === 'retiro-en-sede' ||
    String(ord?.domiciliarioNombre || '').includes('Retiro en Sede');

  if (esSede) { // Datos estandarizados para retiro en tienda
    return {
      nombre: 'Retiro en Sede',
      cedula: 'N/A',
      telefono: 'Tienda',
      vehiculo: 'Entrega en Sede',
      esSede: true
    };
  }

  const listaDom = Array.isArray(window.domiciliarios) // Busca ficha completa del domiciliario si existe
    ? window.domiciliarios
    : (JSON.parse(localStorage.getItem('app_domiciliarios')) || []);
  const domFicha = listaDom.find(d => String(d.id) === String(ord?.domiciliarioId));

  return { // Combina datos de la ficha con respaldos de la orden
    nombre: domFicha?.nombre || ord?.domiciliario?.nombre || ord?.domiciliarioNombre || '-',
    cedula: domFicha?.cedulaCompleta || domFicha?.cedula || ord?.domiciliario?.cedula || '-',
    telefono: domFicha?.telefono || ord?.domiciliario?.telefono || '-',
    vehiculo: domFicha?.vehiculo || ord?.domiciliario?.vehiculo || '-',
    esSede: false
  };
}

// ============================================================================
// 1. ETIQUETA / GUÍA ORDENADA PARA PEGAR EN EL PAQUETE (105mm x 148mm)
// Orden lógico de lectura en ruta:
// A) Encabezado: Logo + Código de barras/N° Guía + SKUs/IDs del paquete
// B) Remitente y Modalidad/Domiciliario
// C) Destinatario (Nombre, C.I., Teléfono y Dirección de entrega)
// D) Contenido (ítems y cantidades) + Monto a Recaudar (USD y ref. Bs.)
// E) Observaciones / Estado y pie de marca
// ============================================================================
window.descargarPDFGuiaPaquete = function (idOrden) { // Genera etiqueta imprimible ordenada de guía
  const ord = obtenerOrdenPorId(idOrden); // Busca la orden solicitada
  if (!ord) { // Valida existencia de la orden
    alert('No se encontró la orden para generar la guía del paquete.');
    return;
  }

  const logoURL = obtenerLogoAppURL(); // Ruta del logo NexStock
  const numeroOrden = escaparHTMLSeguro(ord.codigo || 'ORD-000'); // Código visible de la orden
  const cliente = obtenerDatosClienteOrden(ord); // Datos normalizados del cliente
  const asignacion = obtenerAsignacionOrden(ord); // Datos normalizados del repartidor o sede

  const idsUnicos = Array.from(new Set( // Extrae códigos de producto únicos sin repetir
    (ord.items || [])
      .map(it => String(it.codigoId || '').trim())
      .filter(Boolean)
  ));

  const bloqueIdsEsquina = idsUnicos.length > 0 // Formatea bloque superior derecho con IDs de producto
    ? idsUnicos.map(id => `<div>${escaparHTMLSeguro(id)}</div>`).join('')
    : '<div>SIN-ID</div>';

  const listaContenidoHTML = (ord.items || []).length > 0 // Lista ítems y cantidades del paquete
    ? (ord.items || []).map(it =>
        `<div class="item-guia">• ${escaparHTMLSeguro(it.nombre)} (${escaparHTMLSeguro(it.cantidad)})</div>`
      ).join('')
    : '<div class="item-guia">• Sin productos registrados</div>';

  const montoUsdNum = Number(ord.total || 0); // Monto base en USD
  const montoFormateadoComa = montoUsdNum.toFixed(2).replace('.', ','); // Formato con coma decimal
  const tasaOrden = Number(ord.tasaDia || ord.tasaAplicada || ord.pago?.tasaAplicada || 0); // Tasa asociada a la orden
  const refBolivaresTexto = tasaOrden > 0 // Referencia en bolívares si hay tasa válida
    ? `<div class="ref-bs-guia">Ref: ${(montoUsdNum * tasaOrden).toFixed(2).replace('.', ',')} Bs (${tasaOrden.toFixed(2)} Bs/$)</div>`
    : '';

  const textoDomiciliario = asignacion.esSede // Texto de modalidad/domiciliario
    ? 'Retiro en Sede (Tienda)'
    : `${escaparHTMLSeguro(asignacion.nombre)} (${escaparHTMLSeguro(asignacion.vehiculo)})${asignacion.telefono && asignacion.telefono !== '-' ? ` — Tel: ${escaparHTMLSeguro(asignacion.telefono)}` : ''}`;

  const metodoPagoOrden = ord.metodoPago || ord.pago?.metodoPago || ''; // Método de pago si fue entregada
  const partesObservacion = [`Estado: ${ord.estado || 'En Ruta'}`];
  if (ord.fecha) partesObservacion.push(`Fecha: ${ord.fecha}`);
  if (metodoPagoOrden) partesObservacion.push(`Pago: ${metodoPagoOrden}`);
  if (ord.motivoCancelacion) partesObservacion.push(`Motivo: ${ord.motivoCancelacion}`);
  const textoObservaciones = partesObservacion.join(' | ');

  const estiloGuia = `
    @page { size: 105mm 148mm; margin: 4mm; }
    * { box-sizing: border-box; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      color: #000;
      margin: 0;
      padding: 8px;
      background: #f4f4f4;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .barra-no-imprimir {
      width: 100%;
      max-width: 390px;
      background: #1e1e2f;
      color: #fff;
      padding: 8px 10px;
      border-radius: 6px;
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
    }
    .btn-print {
      background: #198754;
      color: #fff;
      border: none;
      padding: 7px 12px;
      border-radius: 4px;
      font-weight: bold;
      cursor: pointer;
    }
    .etiqueta-guia {
      width: 100%;
      max-width: 390px;
      background: #fff;
      border: 2px solid #000;
      padding: 0;
    }
    .fila-superior {
      display: grid;
      grid-template-columns: 92px 1fr 84px;
      align-items: center;
      border-bottom: 2px solid #000;
      min-height: 92px;
    }
    .celda-logo {
      padding: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-right: 1.5px solid #000;
      height: 100%;
    }
    .celda-logo img {
      max-width: 78px;
      max-height: 78px;
      object-fit: contain;
    }
    .celda-barcode {
      padding: 6px 10px;
      text-align: center;
    }
    .titulo-guia-n {
      font-size: 13px;
      font-weight: bold;
      margin-bottom: 3px;
    }
    .codigo-debajo-barras {
      font-size: 13px;
      font-weight: bold;
      letter-spacing: 1px;
      margin-top: 2px;
    }
    .celda-id-producto {
      padding: 6px;
      text-align: right;
      font-weight: bold;
      font-size: 13px;
      line-height: 1.25;
      border-left: 1.5px solid #000;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      word-break: break-word;
    }
    .fila-logistica-superior {
      display: grid;
      grid-template-columns: 1fr 1.25fr;
      border-bottom: 1.5px solid #000;
    }
    .col-remitente {
      padding: 6px 9px;
      border-right: 1.5px solid #000;
    }
    .col-domiciliario {
      padding: 6px 9px;
    }
    .seccion-guia {
      border-bottom: 1.5px solid #000;
      padding: 6px 9px;
    }
    .etiqueta-campo {
      font-size: 10.5px;
      font-weight: bold;
      color: #222;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      margin-bottom: 2px;
    }
    .valor-campo {
      font-size: 13px;
      line-height: 1.3;
    }
    .destinatario-nombre {
      font-size: 15px;
      font-weight: bold;
    }
    .destinatario-meta {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      margin-top: 2px;
      font-weight: bold;
    }
    .fila-contenido-recaudar {
      display: grid;
      grid-template-columns: 1fr 130px;
      border-bottom: 1.5px solid #000;
    }
    .col-contenido {
      padding: 6px 9px;
      border-right: 1.5px solid #000;
    }
    .item-guia {
      font-size: 12.5px;
      line-height: 1.35;
    }
    .col-recaudar {
      padding: 6px 8px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: right;
    }
    .monto-recaudar {
      font-size: 16px;
      font-weight: bold;
      margin-top: 4px;
    }
    .ref-bs-guia {
      font-size: 11px;
      line-height: 1.25;
      margin-top: 4px;
      color: #222;
    }
    .pie-guia {
      text-align: center;
      font-size: 10.5px;
      font-weight: bold;
      padding: 5px 6px;
      letter-spacing: 0.3px;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .barra-no-imprimir { display: none; }
      .etiqueta-guia { max-width: 100%; }
    }
  `; // Estilos ordenados de etiqueta 105mm x 148mm

  const htmlGuia = `
    <div class="etiqueta-guia">
      <div class="fila-superior">
        <div class="celda-logo">
          <img src="${logoURL}" alt="Logo NexStock">
        </div>

        <div class="celda-barcode">
          <div class="titulo-guia-n">Guía N°</div>
          ${generarSVGBarcodeSimple(ord.codigo)}
          <div class="codigo-debajo-barras">${numeroOrden}</div>
        </div>

        <div class="celda-id-producto">
          ${bloqueIdsEsquina}
        </div>
      </div>

      <div class="fila-logistica-superior">
        <div class="col-remitente">
          <div class="etiqueta-campo">Remitente</div>
          <div class="valor-campo">NexStock — Gestión Local</div>
        </div>

        <div class="col-domiciliario">
          <div class="etiqueta-campo">Despacho / Domiciliario</div>
          <div class="valor-campo">${textoDomiciliario}</div>
        </div>
      </div>

      <div class="seccion-guia">
        <div class="etiqueta-campo">Destinatario</div>
        <div class="destinatario-nombre">${escaparHTMLSeguro(cliente.nombre)}</div>
        <div class="destinatario-meta">
          <span>C.I.: ${escaparHTMLSeguro(cliente.cedula)}</span>
          <span>Tel: ${escaparHTMLSeguro(cliente.telefono)}</span>
        </div>
      </div>

      <div class="seccion-guia">
        <div class="etiqueta-campo">Dirección de Entrega</div>
        <div class="valor-campo">${escaparHTMLSeguro(cliente.ubicacion)}</div>
      </div>

      <div class="fila-contenido-recaudar">
        <div class="col-contenido">
          <div class="etiqueta-campo">Contenido del Paquete</div>
          ${listaContenidoHTML}
        </div>
        <div class="col-recaudar">
          <div class="etiqueta-campo">A Recaudar</div>
          <div>
            <div class="monto-recaudar">(USD) ${montoFormateadoComa}</div>
            ${refBolivaresTexto}
          </div>
        </div>
      </div>

      <div class="seccion-guia">
        <div class="etiqueta-campo">Control y Observaciones</div>
        <div class="valor-campo" style="font-size:12px;">${escaparHTMLSeguro(textoObservaciones)}</div>
      </div>

      <div class="pie-guia">
        Nexstock todos los derechos reservados
      </div>
    </div>
  `; // Estructura HTML ordenada de la guía

  abrirVentanaImpresionPDF(`Guia_Paquete_${ord.codigo || 'Orden'}`, htmlGuia, estiloGuia); // Abre ventana para guardar/imprimir PDF
};

// ============================================================================
// 2. PDF EXPEDIENTE DE DOMICILIARIO CON FOTOS DE DOCUMENTOS
// ============================================================================
window.descargarPDFDomiciliario = function (idDomiciliario) { // Genera ficha A4 del domiciliario
  const listaDomiciliarios = Array.isArray(window.domiciliarios) // Usa arreglo global si está disponible
    ? window.domiciliarios
    : (JSON.parse(localStorage.getItem('app_domiciliarios')) || []); // Si no, lee localStorage
  const dom = listaDomiciliarios.find(d => String(d.id) === String(idDomiciliario)); // Busca domiciliario por ID

  if (!dom) { // Valida existencia
    alert('No se encontró el domiciliario para exportar.');
    return;
  }

  const resumenSalud = dom.enfermedadResumen || (
    dom.tieneEnfermedad === 'Sí'
      ? `Sí (${dom.detalleEnfermedad || 'No especificado'})`
      : (dom.tieneEnfermedad || 'No')
  ); // Construye resumen médico compatible con ambos esquemas

  const renderFoto = (titulo, src) => `
    <div class="caja-foto">
      <strong>${escaparHTMLSeguro(titulo)}</strong>
      ${src ? `<br><img src="${src}" alt="${escaparHTMLSeguro(titulo)}">` : `<div class="sin-foto">Sin imagen adjunta</div>`}
    </div>
  `; // Renderiza caja con imagen base64 o aviso si no hay foto

  const html = `
    <div class="encabezado-pdf">
      <div>
        <h1>Ficha y Expediente de Domiciliario</h1>
        <div class="subtitulo-pdf">Emitido el ${new Date().toLocaleString()}</div>
      </div>
      <div class="etiqueta-pdf">EXPEDIENTE</div>
    </div>

    <div class="bloque">
      <h2>1. Datos Personales y Contacto</h2>
      <div class="grid-2">
        <div class="dato"><strong>Nombre completo:</strong> ${escaparHTMLSeguro(dom.nombre)}</div>
        <div class="dato"><strong>Cédula / Documento:</strong> ${escaparHTMLSeguro(dom.cedulaCompleta || dom.cedula)}</div>
        <div class="dato"><strong>Edad:</strong> ${escaparHTMLSeguro(dom.edad)} años</div>
        <div class="dato"><strong>Teléfono:</strong> ${escaparHTMLSeguro(dom.telefono)}</div>
        <div class="dato"><strong>Correo electrónico:</strong> ${escaparHTMLSeguro(dom.correo)}</div>
      </div>
    </div>

    <div class="bloque">
      <h2>2. Vehículo, Documentación y Salud</h2>
      <div class="grid-2">
        <div class="dato"><strong>Licencia de conducir:</strong> ${escaparHTMLSeguro(dom.licencia)}</div>
        <div class="dato"><strong>Vehículo de reparto:</strong> ${escaparHTMLSeguro(dom.vehiculo)}</div>
        <div class="dato"><strong>Carnet de circulación:</strong> ${escaparHTMLSeguro(dom.carnetCirculacion)}</div>
        <div class="dato"><strong>RCV vigente:</strong> ${escaparHTMLSeguro(dom.rcv)}</div>
        <div class="dato"><strong>Condición médica:</strong> ${escaparHTMLSeguro(resumenSalud)}</div>
        <div class="dato"><strong>Certificado médico:</strong> ${escaparHTMLSeguro(dom.certMedico)}</div>
      </div>
    </div>

    <div class="bloque">
      <h2>3. Soportes Fotográficos Registrados</h2>
      <div class="grid-fotos">
        ${renderFoto('Cédula de Identidad', dom.imgCedula || dom.fotoCedula)}
        ${renderFoto('Licencia de Conducir', dom.imgLicencia || dom.fotoLicencia)}
        ${renderFoto('Carnet de Circulación', dom.imgCarnetCirculacion || dom.fotoCarnetCirculacion)}
        ${renderFoto('Póliza / RCV', dom.imgRcv || dom.fotoRcv)}
        ${renderFoto('Certificado Médico', dom.imgCertMedico || dom.fotoCertMedico)}
      </div>
    </div>

    <div class="pie-firmas">
      <div class="linea-firma">Firma del Domiciliario (${escaparHTMLSeguro(dom.nombre)})</div>
      <div class="linea-firma">Firma y Sello de Administración</div>
    </div>
  `; // HTML completo del expediente

  abrirVentanaImpresionPDF(`Ficha_${dom.nombre || 'Domiciliario'}`, html); // Abre vista para imprimir/guardar PDF
};

// ============================================================================
// 3. PDF RELACIÓN DE DESPACHO DE ORDEN (INTERNO)
// ============================================================================
window.descargarPDFRelacionDespacho = function (idOrden) { // Genera relación de despacho y entrega en A4
  const ord = obtenerOrdenPorId(idOrden); // Busca orden por ID
  if (!ord) { // Valida existencia
    alert('No se encontró la orden para generar el PDF.');
    return;
  }

  const cliente = obtenerDatosClienteOrden(ord); // Datos normalizados del cliente
  const asignacion = obtenerAsignacionOrden(ord); // Datos de domiciliario o sede
  const filasItems = (ord.items || []).map(it => {
    const subtotal = Number(it.subtotal ?? (Number(it.cantidad || 0) * Number(it.precioUnitario || 0)));
    return `
      <tr>
        <td>${escaparHTMLSeguro(it.codigoId)}</td>
        <td>${escaparHTMLSeguro(it.nombre)}</td>
        <td>$${Number(it.precioUnitario || 0).toFixed(2)}</td>
        <td>${escaparHTMLSeguro(it.cantidad)}</td>
        <td><strong>$${subtotal.toFixed(2)}</strong></td>
      </tr>
    `;
  }).join(''); // Filas de productos en la orden

  const html = `
    <div class="encabezado-pdf">
      <div>
        <h1>Relación de Despacho y Entrega</h1>
        <div class="subtitulo-pdf">Fecha de emisión: ${escaparHTMLSeguro(ord.fecha)}</div>
      </div>
      <div class="etiqueta-pdf">${escaparHTMLSeguro(ord.codigo)}</div>
    </div>

    <div class="bloque">
      <h2>1. Datos del Cliente Destinatario</h2>
      <div class="grid-2">
        <div class="dato"><strong>Cliente:</strong> ${escaparHTMLSeguro(cliente.nombre)}</div>
        <div class="dato"><strong>Cédula:</strong> ${escaparHTMLSeguro(cliente.cedula)}</div>
        <div class="dato"><strong>Teléfono:</strong> ${escaparHTMLSeguro(cliente.telefono)}</div>
        <div class="dato"><strong>Dirección de entrega:</strong> ${escaparHTMLSeguro(cliente.ubicacion)}</div>
      </div>
    </div>

    <div class="bloque">
      <h2>2. Domiciliario / Modalidad Asignada</h2>
      <div class="grid-2">
        <div class="dato"><strong>Responsable:</strong> ${escaparHTMLSeguro(asignacion.nombre)}</div>
        <div class="dato"><strong>Cédula:</strong> ${escaparHTMLSeguro(asignacion.cedula)}</div>
        <div class="dato"><strong>Teléfono:</strong> ${escaparHTMLSeguro(asignacion.telefono)}</div>
        <div class="dato"><strong>Modalidad / Vehículo:</strong> ${escaparHTMLSeguro(asignacion.vehiculo)}</div>
      </div>
    </div>

    <div class="bloque">
      <h2>3. Detalle de Productos a Entregar</h2>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Producto</th>
            <th>Precio Unit.</th>
            <th>Cantidad</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>${filasItems}</tbody>
      </table>
      <div class="total-box">TOTAL A COBRAR / ENTREGAR: $${Number(ord.total || 0).toFixed(2)}</div>
    </div>

    <div class="pie-firmas">
      <div class="linea-firma">Entregado por (Despacho / Domiciliario)</div>
      <div class="linea-firma">Recibido Conforme (Cliente: ${escaparHTMLSeguro(cliente.nombre)})</div>
    </div>
  `; // HTML de relación de despacho

  abrirVentanaImpresionPDF(`Relacion_Despacho_${ord.codigo || 'Orden'}`, html); // Abre ventana de impresión
};

// ============================================================================
// 4. PDF FACTURA / NOTA DE ENTREGA PARA EL CLIENTE
// ============================================================================
window.descargarPDFCliente = function (idOrden) { // Genera comprobante/nota de entrega para el cliente
  const ord = obtenerOrdenPorId(idOrden); // Busca orden por ID
  if (!ord) { // Valida existencia
    alert('No se encontró la orden para generar la factura del cliente.');
    return;
  }

  const cliente = obtenerDatosClienteOrden(ord); // Datos normalizados del cliente
  const asignacion = obtenerAsignacionOrden(ord); // Datos de modalidad/domiciliario
  const filasItems = (ord.items || []).map(it => {
    const subtotal = Number(it.subtotal ?? (Number(it.cantidad || 0) * Number(it.precioUnitario || 0)));
    return `
      <tr>
        <td>${escaparHTMLSeguro(it.codigoId)}</td>
        <td>${escaparHTMLSeguro(it.nombre)}</td>
        <td>${escaparHTMLSeguro(it.cantidad)}</td>
        <td>$${Number(it.precioUnitario || 0).toFixed(2)}</td>
        <td><strong>$${subtotal.toFixed(2)}</strong></td>
      </tr>
    `;
  }).join(''); // Filas de productos adquiridos

  const html = `
    <div class="encabezado-pdf">
      <div>
        <h1>Comprobante de Pedido / Nota de Entrega</h1>
        <div class="subtitulo-pdf">Fecha: ${escaparHTMLSeguro(ord.fecha)}</div>
      </div>
      <div class="etiqueta-pdf">PEDIDO ${escaparHTMLSeguro(ord.codigo)}</div>
    </div>

    <div class="bloque">
      <h2>Datos del Cliente</h2>
      <div class="grid-2">
        <div class="dato"><strong>Nombre / Razón Social:</strong> ${escaparHTMLSeguro(cliente.nombre)}</div>
        <div class="dato"><strong>Cédula / RIF:</strong> ${escaparHTMLSeguro(cliente.cedula)}</div>
        <div class="dato"><strong>Teléfono:</strong> ${escaparHTMLSeguro(cliente.telefono)}</div>
        <div class="dato"><strong>Dirección:</strong> ${escaparHTMLSeguro(cliente.ubicacion)}</div>
      </div>
    </div>

    <div class="bloque">
      <h2>Productos Adquiridos</h2>
      <table>
        <thead>
          <tr>
            <th>Código</th>
            <th>Descripción</th>
            <th>Cant.</th>
            <th>Precio Unit.</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>${filasItems}</tbody>
      </table>
      <div class="total-box">TOTAL PAGADO / A PAGAR: $${Number(ord.total || 0).toFixed(2)}</div>
    </div>

    <p style="font-size:12px;color:#555;margin-top:16px;">
      Entrega gestionada mediante: <strong>${escaparHTMLSeguro(asignacion.nombre)}</strong> (${escaparHTMLSeguro(asignacion.vehiculo)}).
      Gracias por su compra.
    </p>
  `; // HTML del comprobante del cliente

  abrirVentanaImpresionPDF(`Comprobante_Cliente_${ord.codigo || 'Orden'}`, html); // Abre ventana de impresión
};

// ============================================================================
// 5. PDF DE INVENTARIO ACTUAL (FILTRADO O COMPLETO)
// ============================================================================
window.descargarPDFInventario = function (productosPasados, filtrosPasados) { // Soporta lista pasada por parámetro o lectura directa
  let filtrados = [];

  if (Array.isArray(productosPasados)) { // Si inventario.js ya envió los productos filtrados
    filtrados = productosPasados;
  } else { // Si se invoca sin argumentos, lee productos y filtros actuales
    const listaProductos = Array.isArray(window.productos)
      ? window.productos
      : (JSON.parse(localStorage.getItem('app_productos')) || []);

    const textoBusqueda = String(
      filtrosPasados?.busqueda ?? document.getElementById('buscarInvProducto')?.value ?? ''
    ).trim().toLowerCase();
    const estadoFiltro = String(
      filtrosPasados?.estado ?? document.getElementById('filtroInvEstado')?.value ?? 'todos'
    );

    filtrados = listaProductos.filter(prod => {
      const stockNum = Number(prod.stock || 0);
      if (estadoFiltro === 'disponibles' && stockNum <= 0) return false;
      if (estadoFiltro === 'agotados' && stockNum > 0) return false;

      if (!textoBusqueda) return true;
      const cadena = `${prod.codigoId} ${prod.nombre} ${prod.proveedor} ${prod.nota || ''} ${prod.notasMalEstado || ''}`.toLowerCase();
      return cadena.includes(textoBusqueda);
    });
  }

  if (filtrados.length === 0) { // Evita generar reporte vacío
    alert('No hay productos en la vista actual para exportar a PDF.');
    return;
  }

  let valorTotalInventario = 0; // Acumula valor monetario del stock listado
  const filas = filtrados.map(prod => {
    const precio = Number(prod.precio || 0);
    const stock = Number(prod.stock || 0);
    valorTotalInventario += precio * stock;
    return `
      <tr>
        <td>${escaparHTMLSeguro(prod.codigoId)}</td>
        <td>${escaparHTMLSeguro(prod.nombre)}</td>
        <td>${escaparHTMLSeguro(prod.proveedor)}</td>
        <td>$${precio.toFixed(2)}</td>
        <td><strong>${stock}</strong></td>
        <td>${escaparHTMLSeguro(prod.nota || '-')}</td>
        <td>${escaparHTMLSeguro(prod.notasMalEstado || '-')}</td>
      </tr>
    `;
  }).join(''); // Filas de la tabla de inventario

  const html = `
    <div class="encabezado-pdf">
      <div>
        <h1>Reporte de Inventario Actual</h1>
        <div class="subtitulo-pdf">Generado el ${new Date().toLocaleString()} | Productos listados: ${filtrados.length}</div>
      </div>
      <div class="etiqueta-pdf">INVENTARIO</div>
    </div>

    <div class="bloque">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Producto</th>
            <th>Proveedor</th>
            <th>Precio Unit.</th>
            <th>Stock</th>
            <th>Nota</th>
            <th>Mal Estado</th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
      </table>
      <div class="total-box">VALOR TOTAL DEL STOCK LISTADO: $${valorTotalInventario.toFixed(2)}</div>
    </div>
  `; // HTML del reporte de inventario

  abrirVentanaImpresionPDF('Reporte_Inventario', html); // Abre ventana de impresión
};

// ============================================================================
// 6. ALIAS DE COMPATIBILIDAD PARA LOS BOTONES DE js/ordenes.js
// ============================================================================
window.descargarRelacionDespachoPDF = function (ordenesParam) { // Conecta el botón '📋 Relación de Despacho' de ordenes.js
  const primera = Array.isArray(ordenesParam) ? ordenesParam[0] : ordenesParam;
  const idObjetivo = typeof primera === 'object' ? primera?.id : primera;
  if (idObjetivo) {
    window.descargarPDFRelacionDespacho(idObjetivo);
  } else {
    alert('No se pudo identificar la orden para generar la Relación de Despacho.');
  }
};

window.descargarFacturaPDF = function (idOrden) { // Conecta el botón '🧾 Factura' de ordenes.js
  window.descargarPDFCliente(idOrden);
};

window.descargarGuiaEntregaPDF = function (idOrden) { // Conecta el botón '🚚 Guía' de ordenes.js
  window.descargarPDFGuiaPaquete(idOrden);
};