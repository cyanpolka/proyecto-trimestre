// ============================================================================
// MÓDULO DASHBOARD FINANCIERO: js/dashboard.js
// Calcula ingresos en divisas ($) y bolívares (Bs.), conversión con tasa manual
// y el historial de órdenes entregadas filtrado por período o fecha.
// ============================================================================

const CLAVE_ORDENES_DASHBOARD = 'app_ordenes';
const CLAVE_TASA_DASHBOARD = 'app_tasa_cambio';
const METODOS_DIVISAS_DASHBOARD = ['Dólares', 'Zelle', 'Binance'];

const inputTasaCambio = document.getElementById('dashTasaCambio');
const btnGuardarTasa = document.getElementById('btnGuardarTasa');
const elTotalDivisas = document.getElementById('dashTotalDivisas');
const elTotalBolivares = document.getElementById('dashTotalBolivares');
const elAlCambioDolares = document.getElementById('dashAlCambioDolares');
const elTotalGeneralUsd = document.getElementById('dashTotalGeneralUsd');

const inputFechaDashboard = document.getElementById('filtroFechaDashboard');
const btnLimpiarFechaDashboard = document.getElementById('btnLimpiarFechaDashboard');
const selectPeriodoDashboard = document.getElementById('filtroPeriodoDashboard');
const elResumenPeriodoDashboard = document.getElementById('resumenPeriodoDashboard');
const tablaHistorialDashboard = document.getElementById('tablaHistorialDashboard');

/**
 * Lee y normaliza el historial de órdenes desde memoria o localStorage.
 * @returns {Array<Object>}
 */
function leerOrdenesDashboard() {
  if (Array.isArray(window.ordenes)) {
    return window.ordenes;
  }
  try {
    const raw = localStorage.getItem(CLAVE_ORDENES_DASHBOARD);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

/**
 * Obtiene la tasa de referencia manual (Bs. por cada $1) almacenada en localStorage.
 * @returns {number}
 */
function obtenerTasaGuardadaDashboard() {
  const raw = localStorage.getItem(CLAVE_TASA_DASHBOARD);
  const valor = Number(String(raw ?? '').replace(',', '.').trim());
  return Number.isFinite(valor) && valor > 0 ? valor : 1.0;
}

/**
 * Guarda la tasa manual ingresada en el Dashboard y recalcula totales.
 * @param {boolean} [mostrarAviso=true]
 * @returns {boolean}
 */
function guardarTasaDashboard(mostrarAviso = true) {
  if (!inputTasaCambio) return false;
  const valor = Number(String(inputTasaCambio.value).replace(',', '.').trim());
  if (!Number.isFinite(valor) || valor <= 0) {
    if (mostrarAviso) {
      alert('Ingresa una tasa de cambio válida mayor que 0.');
    }
    return false;
  }

  const tasaNormalizada = Number(valor.toFixed(2));
  localStorage.setItem(CLAVE_TASA_DASHBOARD, tasaNormalizada.toFixed(2));
  inputTasaCambio.value = tasaNormalizada.toFixed(2);
  renderizarDashboard();

  if (mostrarAviso) {
    alert(`Tasa de referencia guardada: ${tasaNormalizada.toFixed(2)} Bs. por cada $1.`);
  }
  return true;
}

/**
 * Intenta convertir un texto de fecha/hora a una instancia Date válida.
 * @param {string} valorFecha
 * @returns {Date|null}
 */
function parsearFechaOrdenDashboard(valorFecha) {
  if (!valorFecha) return null;
  const directa = new Date(valorFecha);
  if (!Number.isNaN(directa.getTime())) {
    return directa;
  }

  const partes = String(valorFecha).trim().split(/[,\s]+/);
  if (partes.length >= 1 && partes[0].includes('/')) {
    const p = partes[0].split('/');
    if (p.length === 3) {
      const dia = parseInt(p[0], 10);
      const mes = parseInt(p[1], 10) - 1;
      const anio = parseInt(p[2], 10);
      const reconstruida = new Date(anio, mes, dia);
      if (!Number.isNaN(reconstruida.getTime())) {
        return reconstruida;
      }
    }
  }
  return null;
}

/**
 * Formatea una fecha como clave YYYY-MM-DD en hora local.
 * @param {Date} fecha
 * @returns {string}
 */
function formatearClaveDiaLocal(fecha) {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Filtra las órdenes entregadas según una fecha exacta o un período predefinido.
 * @param {Array<Object>} ordenesEntregadas
 * @returns {Array<Object>}
 */
function filtrarOrdenesEntregadasDashboard(ordenesEntregadas) {
  const fechaExacta = inputFechaDashboard ? String(inputFechaDashboard.value || '').trim() : '';
  const periodo = selectPeriodoDashboard ? selectPeriodoDashboard.value : 'todo';

  if (fechaExacta) {
    return ordenesEntregadas.filter(function (orden) {
      const fechaObj = parsearFechaOrdenDashboard(orden.fechaEntrega || orden.fecha);
      return fechaObj ? formatearClaveDiaLocal(fechaObj) === fechaExacta : false;
    });
  }

  if (periodo === 'todo') {
    return ordenesEntregadas;
  }

  const ahora = new Date();
  const claveHoy = formatearClaveDiaLocal(ahora);
  const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());

  return ordenesEntregadas.filter(function (orden) {
    const fechaObj = parsearFechaOrdenDashboard(orden.fechaEntrega || orden.fecha);
    if (!fechaObj) return false;

    if (periodo === 'dia') {
      return formatearClaveDiaLocal(fechaObj) === claveHoy;
    }

    if (periodo === 'semana') {
      const diaSemana = (inicioHoy.getDay() + 6) % 7;
      const inicioSemana = new Date(inicioHoy);
      inicioSemana.setDate(inicioHoy.getDate() - diaSemana);
      return fechaObj >= inicioSemana;
    }

    if (periodo === 'mes') {
      return (
        fechaObj.getFullYear() === ahora.getFullYear() &&
        fechaObj.getMonth() === ahora.getMonth()
      );
    }

    if (periodo === 'ano') {
      return fechaObj.getFullYear() === ahora.getFullYear();
    }

    return true;
  });
}

/**
 * Calcula los totales en divisas, bolívares y equivalencia en USD para un conjunto de órdenes.
 * @param {Array<Object>} listaOrdenes
 * @param {number} tasaReferencia
 * @returns {Object}
 */
function calcularMetricasDashboard(listaOrdenes, tasaReferencia) {
  let totalDivisas = 0;
  let totalBolivares = 0;
  let bolivaresConvertidosUsd = 0;

  listaOrdenes.forEach(function (orden) {
    const metodo = String(orden.metodoPago || '').trim();
    const totalBase = Number(orden.total || 0);

    if (METODOS_DIVISAS_DASHBOARD.includes(metodo)) {
      const montoUsd = Number.isFinite(Number(orden.montoRecaudadoUsd))
        ? Number(orden.montoRecaudadoUsd)
        : totalBase;
      totalDivisas += montoUsd;
    } else {
      const tasaAplicada = Number(orden.tasaAplicada) > 0
        ? Number(orden.tasaAplicada)
        : tasaReferencia;
      const montoBs = Number.isFinite(Number(orden.montoRecaudadoBs))
        ? Number(orden.montoRecaudadoBs)
        : Number((totalBase * tasaAplicada).toFixed(2));

      totalBolivares += montoBs;
      bolivaresConvertidosUsd += tasaAplicada > 0 ? montoBs / tasaAplicada : 0;
    }
  });

  const totalGeneralUsd = totalDivisas + bolivaresConvertidosUsd;

  return {
    totalDivisas: Number(totalDivisas.toFixed(2)),
    totalBolivares: Number(totalBolivares.toFixed(2)),
    bolivaresConvertidosUsd: Number(bolivaresConvertidosUsd.toFixed(2)),
    totalGeneralUsd: Number(totalGeneralUsd.toFixed(2))
  };
}

/**
 * Renderiza tarjetas KPI, resumen del período y tabla de historial de entregas.
 */
function renderizarDashboard() {
  const tasaReferencia = obtenerTasaGuardadaDashboard();
  if (inputTasaCambio && document.activeElement !== inputTasaCambio) {
    inputTasaCambio.value = tasaReferencia.toFixed(2);
  }

  const tieneFechaActiva = Boolean(inputFechaDashboard && inputFechaDashboard.value);
  if (btnLimpiarFechaDashboard) {
    btnLimpiarFechaDashboard.style.display = tieneFechaActiva ? 'inline-block' : 'none';
  }
  if (selectPeriodoDashboard) {
    selectPeriodoDashboard.disabled = tieneFechaActiva;
  }

  const todasLasOrdenes = leerOrdenesDashboard();
  const entregadas = todasLasOrdenes.filter(o => o.estado === 'Entregada');
  const filtradas = filtrarOrdenesEntregadasDashboard(entregadas);
  const metricas = calcularMetricasDashboard(filtradas, tasaReferencia);

  if (elTotalDivisas) {
    elTotalDivisas.textContent = `${metricas.totalDivisas.toFixed(2)}$`;
  }
  if (elTotalBolivares) {
    elTotalBolivares.textContent = `${metricas.totalBolivares.toFixed(2)} Bs`;
  }
  if (elAlCambioDolares) {
    elAlCambioDolares.textContent = `${metricas.bolivaresConvertidosUsd.toFixed(2)}$`;
  }
  if (elTotalGeneralUsd) {
    elTotalGeneralUsd.textContent = `${metricas.totalGeneralUsd.toFixed(2)}$`;
  }

  if (elResumenPeriodoDashboard) {
    elResumenPeriodoDashboard.innerHTML =
      `Órdenes entregadas en el filtro: <strong>${filtradas.length}</strong> | ` +
      `Recaudado: <strong>${metricas.totalDivisas.toFixed(2)}$</strong> en divisas + ` +
      `<strong>${metricas.totalBolivares.toFixed(2)} Bs</strong> ` +
      `(<strong>${metricas.bolivaresConvertidosUsd.toFixed(2)}$</strong> al cambio)`;
  }

  if (!tablaHistorialDashboard) return;
  tablaHistorialDashboard.innerHTML = '';

  if (filtradas.length === 0) {
    tablaHistorialDashboard.innerHTML =
      '<tr><td colspan="7" style="text-align:center;color:#94a3b8;">No hay órdenes entregadas que coincidan con el filtro seleccionado.</td></tr>';
    return;
  }

  filtradas.forEach(function (orden) {
    const fila = document.createElement('tr');
    const metodo = orden.metodoPago || 'No especificado';
    const esDivisa = METODOS_DIVISAS_DASHBOARD.includes(metodo);
    const tasaAplicada = Number(orden.tasaAplicada) > 0 ? Number(orden.tasaAplicada) : tasaReferencia;

    const montoTexto = esDivisa
      ? `<strong>$${Number(orden.montoRecaudadoUsd ?? orden.total ?? 0).toFixed(2)}</strong>`
      : `<strong>${Number(orden.montoRecaudadoBs ?? 0).toFixed(2)} Bs</strong><br><small style="color:#93c5fd;">(~$${(Number(orden.montoRecaudadoBs ?? 0) / tasaAplicada).toFixed(2)})</small>`;

    const tasaTexto = esDivisa ? 'N/A (Divisa)' : `${tasaAplicada.toFixed(2)} Bs/$`;

    fila.innerHTML = `
      <td>${orden.fechaEntrega || orden.fecha || '-'}</td>
      <td><strong>${orden.codigo || '-'}</strong></td>
      <td>${orden.clienteNombre || '-'}</td>
      <td>${metodo}</td>
      <td>${tasaTexto}</td>
      <td>${montoTexto}</td>
    `;

    const tdComprobante = document.createElement('td');
    if (orden.comprobanteImg) {
      const mini = document.createElement('img');
      mini.src = orden.comprobanteImg;
      mini.alt = `Comprobante ${orden.codigo || ''}`;
      mini.title = 'Clic para ampliar comprobante';
      mini.className = 'miniatura-tabla';
      mini.addEventListener('click', function () {
        if (typeof abrirImagenGrande === 'function') {
          abrirImagenGrande(orden.comprobanteImg, `Comprobante - ${orden.codigo || 'Orden'}`);
        }
      });
      tdComprobante.appendChild(mini);
    } else {
      tdComprobante.innerHTML = '<small style="color:#94a3b8;">Sin imagen</small>';
    }

    fila.appendChild(tdComprobante);
    tablaHistorialDashboard.appendChild(fila);
  });
}

if (btnGuardarTasa) {
  btnGuardarTasa.addEventListener('click', function () {
    guardarTasaDashboard(true);
  });
}

if (inputTasaCambio) {
  inputTasaCambio.addEventListener('change', function () {
    const val = Number(String(inputTasaCambio.value).replace(',', '.').trim());
    if (Number.isFinite(val) && val > 0) {
      localStorage.setItem(CLAVE_TASA_DASHBOARD, val.toFixed(2));
      renderizarDashboard();
    }
  });
}

if (inputFechaDashboard) {
  inputFechaDashboard.addEventListener('change', renderizarDashboard);
}

if (btnLimpiarFechaDashboard) {
  btnLimpiarFechaDashboard.addEventListener('click', function () {
    if (inputFechaDashboard) inputFechaDashboard.value = '';
    renderizarDashboard();
  });
}

if (selectPeriodoDashboard) {
  selectPeriodoDashboard.addEventListener('change', renderizarDashboard);
}

window.refrescarModuloDashboard = renderizarDashboard;
renderizarDashboard();