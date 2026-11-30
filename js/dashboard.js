// ============================================================================
// MÓDULO DE DASHBOARD FINANCIERO: dashboard.js
// ============================================================================

const CLAVE_FACTURAS = 'app_facturas'; // Clave de ingresos de órdenes entregadas en localStorage
const CLAVE_TASA_CAMBIO = 'app_tasa_cambio'; // Clave de tasa de referencia en localStorage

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
const elTablaHistorialDashboard = document.getElementById('tablaHistorialDashboard');

function obtenerTasaGuardada() {
    try {
        const raw = localStorage.getItem(CLAVE_TASA_CAMBIO);
        const tasa = Number(String(raw ?? '').replace(',', '.').trim());
        if (Number.isFinite(tasa) && tasa > 0) {
            return tasa;
        }
    } catch (error) {
        console.error('Error al leer la tasa de cambio desde localStorage:', error);
    }
    return 1.0;
}

function guardarTasaEnLocalStorage(nuevaTasa) {
    try {
        localStorage.setItem(CLAVE_TASA_CAMBIO, String(nuevaTasa));
        return true;
    } catch (error) {
        console.error('Error al guardar la tasa de cambio en localStorage:', error);
        return false;
    }
}

function obtenerFacturasDesdeLocalStorage() {
    try {
        const raw = localStorage.getItem(CLAVE_FACTURAS);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error('Error al leer app_facturas desde localStorage:', error);
        return [];
    }
}

function parsearMonto(valor) {
    if (typeof valor === 'number') {
        return Number.isFinite(valor) ? valor : 0;
    }
    const limpio = String(valor ?? '')
        .replace(/[^0-9,.-]/g, '')
        .replace(',', '.');
    const num = Number(limpio);
    return Number.isFinite(num) ? num : 0;
}

function obtenerTimestampFactura(factura) {
    if (factura && typeof factura.timestamp === 'number' && Number.isFinite(factura.timestamp)) {
        return factura.timestamp;
    }
    if (factura && factura.fecha) {
        const parsed = Date.parse(factura.fecha);
        if (!Number.isNaN(parsed)) return parsed;
    }
    return Date.now();
}

function formatearFechaISO(fechaObj) {
    const anio = fechaObj.getFullYear();
    const mes = String(fechaObj.getMonth() + 1).padStart(2, '0');
    const dia = String(fechaObj.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
}

function coincideConFechaCalendario(factura, fechaISOSeleccionada) {
    if (!fechaISOSeleccionada) return true;
    const fechaItem = new Date(obtenerTimestampFactura(factura));
    return formatearFechaISO(fechaItem) === fechaISOSeleccionada;
}

function estaDentroDePeriodo(factura, periodo) {
    if (!periodo || periodo === 'todo') return true;

    const ts = obtenerTimestampFactura(factura);
    const fechaItem = new Date(ts);
    const ahora = new Date();

    if (periodo === 'dia') {
        return (
            fechaItem.getFullYear() === ahora.getFullYear() &&
            fechaItem.getMonth() === ahora.getMonth() &&
            fechaItem.getDate() === ahora.getDate()
        );
    }

    if (periodo === 'ano') {
        return fechaItem.getFullYear() === ahora.getFullYear();
    }

    if (periodo === 'mes') {
        return (
            fechaItem.getFullYear() === ahora.getFullYear() &&
            fechaItem.getMonth() === ahora.getMonth()
        );
    }

    if (periodo === 'semana') {
        const inicioSemana = new Date(ahora);
        const diaSemana = ahora.getDay();
        const diffLunes = diaSemana === 0 ? 6 : diaSemana - 1;
        inicioSemana.setDate(ahora.getDate() - diffLunes);
        inicioSemana.setHours(0, 0, 0, 0);
        return ts >= inicioSemana.getTime();
    }

    return true;
}

function resumirArregloFacturas(listaFacturas) {
    let totalDivisasUsd = 0;
    let totalBolivares = 0;

    listaFacturas.forEach(function (factura) {
        if (!factura || typeof factura !== 'object') return;

        if (factura.totalUsd !== undefined || factura.montoDivisas !== undefined) {
            totalDivisasUsd += parsearMonto(factura.totalUsd ?? factura.montoDivisas);
        }
        if (factura.totalBs !== undefined || factura.montoBolivares !== undefined) {
            totalBolivares += parsearMonto(factura.totalBs ?? factura.montoBolivares);
        }

        const montoPrincipal = parsearMonto(
            factura.total ?? factura.monto ?? factura.montoTotal ?? factura.subtotal ?? 0
        );
        const etiquetaMoneda = String(
            factura.moneda ?? factura.tipoMoneda ?? factura.divisa ?? factura.currency ?? ''
        ).trim().toUpperCase();

        if (montoPrincipal > 0 && factura.totalUsd === undefined && factura.totalBs === undefined) {
            if (etiquetaMoneda === 'BS' || etiquetaMoneda === 'VES' || etiquetaMoneda.includes('BS')) {
                totalBolivares += montoPrincipal;
            } else if (etiquetaMoneda === 'USD' || etiquetaMoneda === 'DIVISAS' || etiquetaMoneda === '$' || etiquetaMoneda.includes('USD')) {
                totalDivisasUsd += montoPrincipal;
            }
        }
    });

    return {
        totalDivisasUsd: Number(totalDivisasUsd.toFixed(2)),
        totalBolivares: Number(totalBolivares.toFixed(2))
    };
}

function renderizarHistorialPeriodoDashboard(facturas, periodo, tasa, fechaCalendario) {
    const filtradas = fechaCalendario
        ? facturas.filter(f => coincideConFechaCalendario(f, fechaCalendario))
        : facturas.filter(f => estaDentroDePeriodo(f, periodo));

    const resumenPeriodo = resumirArregloFacturas(filtradas);
    const equivPeriodoUsd = tasa > 0 ? resumenPeriodo.totalBolivares / tasa : 0;
    const cantidadOrdenes = filtradas.length;

    if (elResumenPeriodoDashboard) {
        const etiquetaFiltro = fechaCalendario
            ? `el día <strong>${fechaCalendario}</strong>`
            : 'el período seleccionado';
        elResumenPeriodoDashboard.innerHTML =
            `Órdenes entregadas en ${etiquetaFiltro}: <strong>${cantidadOrdenes}</strong> | ` +
            `Recaudado: <strong>${resumenPeriodo.totalDivisasUsd.toFixed(2)}$</strong> en divisas + ` +
            `<strong>${resumenPeriodo.totalBolivares.toFixed(2)} Bs</strong> ` +
            `(<strong>${equivPeriodoUsd.toFixed(2)}$</strong> al cambio)`;
    }

    if (!elTablaHistorialDashboard) return;
    elTablaHistorialDashboard.innerHTML = '';

    if (filtradas.length === 0) {
        const filaVacia = document.createElement('tr');
        filaVacia.innerHTML = '<td colspan="7" style="text-align:center;color:#666;">No hay órdenes entregadas registradas en esta fecha o período.</td>';
        elTablaHistorialDashboard.appendChild(filaVacia);
        return;
    }

    filtradas.slice().reverse().forEach(function (fact) {
        const fila = document.createElement('tr');
        const esBs = fact.moneda === 'BS' || (fact.totalBs !== undefined && Number(fact.totalBs) > 0);
        const montoMostrar = esBs
            ? `<strong>${parsearMonto(fact.totalBs ?? fact.monto).toFixed(2)} Bs</strong>`
            : `<strong>${parsearMonto(fact.totalUsd ?? fact.monto).toFixed(2)}$</strong>`;
        const tasaMostrar = fact.tasaAplicada ? `${Number(fact.tasaAplicada).toFixed(2)} Bs/$` : '-';

        const tdFecha = document.createElement('td');
        tdFecha.textContent = fact.fecha || '-';

        const tdOrden = document.createElement('td');
        tdOrden.textContent = fact.codigo || fact.id || '-';

        const tdCliente = document.createElement('td');
        tdCliente.textContent = fact.cliente || '-';

        const tdMetodo = document.createElement('td');
        tdMetodo.textContent = fact.metodoPago || '-';

        const tdTasa = document.createElement('td');
        tdTasa.textContent = tasaMostrar;

        const tdMonto = document.createElement('td');
        tdMonto.innerHTML = montoMostrar;

        const tdComp = document.createElement('td');
        if (fact.comprobante) {
            const mini = document.createElement('img');
            mini.src = fact.comprobante;
            mini.alt = `Comprobante ${fact.codigo || ''}`;
            mini.title = 'Clic para ampliar comprobante';
            mini.className = 'miniatura-tabla';
            mini.addEventListener('click', function () {
                if (typeof abrirImagenGrande === 'function') {
                    abrirImagenGrande(fact.comprobante, `Comprobante ${fact.codigo || ''}`);
                }
            });
            tdComp.appendChild(mini);
        } else {
            tdComp.textContent = '-';
        }

        fila.appendChild(tdFecha);
        fila.appendChild(tdOrden);
        fila.appendChild(tdCliente);
        fila.appendChild(tdMetodo);
        fila.appendChild(tdTasa);
        fila.appendChild(tdMonto);
        fila.appendChild(tdComp);

        elTablaHistorialDashboard.appendChild(fila);
    });
}

function sincronizarInputTasa() {
    if (!inputTasaCambio) return;
    const tasaActual = obtenerTasaGuardada();
    inputTasaCambio.value = tasaActual.toFixed(2);
}

function renderizarDashboard() {
    const tasa = obtenerTasaGuardada();
    const facturas = obtenerFacturasDesdeLocalStorage();
    const { totalDivisasUsd, totalBolivares } = resumirArregloFacturas(facturas);

    const equivalenteDolares = tasa > 0 ? totalBolivares / tasa : 0;
    const totalGeneralUsd = totalDivisasUsd + equivalenteDolares;

    if (inputTasaCambio && document.activeElement !== inputTasaCambio) {
        inputTasaCambio.value = tasa.toFixed(2);
    }
    if (elTotalDivisas) {
        elTotalDivisas.textContent = `${totalDivisasUsd.toFixed(2)}$`;
    }
    if (elTotalBolivares) {
        elTotalBolivares.textContent = `${totalBolivares.toFixed(2)} Bs`;
    }
    if (elAlCambioDolares) {
        elAlCambioDolares.textContent = `${equivalenteDolares.toFixed(2)}$`;
    }
    if (elTotalGeneralUsd) {
        elTotalGeneralUsd.textContent = `${totalGeneralUsd.toFixed(2)}$`;
    }

    const fechaCalendario = inputFechaDashboard ? inputFechaDashboard.value : '';
    if (btnLimpiarFechaDashboard) {
        btnLimpiarFechaDashboard.style.display = fechaCalendario ? 'inline-block' : 'none';
    }
    if (selectPeriodoDashboard) {
        selectPeriodoDashboard.disabled = Boolean(fechaCalendario);
    }

    const periodoActual = selectPeriodoDashboard ? selectPeriodoDashboard.value : 'todo';
    renderizarHistorialPeriodoDashboard(facturas, periodoActual, tasa, fechaCalendario);
}

function manejarGuardarTasa() {
    if (!inputTasaCambio) return;
    const valorIngresado = Number(String(inputTasaCambio.value).replace(',', '.').trim());
    if (!Number.isFinite(valorIngresado) || valorIngresado <= 0) {
        alert('Ingresa una tasa de cambio válida mayor a 0 (Bs. por cada 1$).');
        inputTasaCambio.focus();
        return;
    }

    const tasaRedondeada = Number(valorIngresado.toFixed(2));
    if (guardarTasaEnLocalStorage(tasaRedondeada)) {
        inputTasaCambio.value = tasaRedondeada.toFixed(2);
        renderizarDashboard();
        alert(`✅ Tasa guardada a ${tasaRedondeada.toFixed(2)} Bs. / $`);
    }
}

if (btnGuardarTasa) {
    btnGuardarTasa.addEventListener('click', manejarGuardarTasa);
}

if (inputTasaCambio) {
    inputTasaCambio.addEventListener('keydown', function (evento) {
        if (evento.key === 'Enter') {
            evento.preventDefault();
            manejarGuardarTasa();
        }
    });
}

if (inputFechaDashboard) {
    inputFechaDashboard.addEventListener('change', function () {
        renderizarDashboard();
    });
}

if (btnLimpiarFechaDashboard) {
    btnLimpiarFechaDashboard.addEventListener('click', function () {
        if (inputFechaDashboard) inputFechaDashboard.value = '';
        renderizarDashboard();
    });
}

if (selectPeriodoDashboard) {
    selectPeriodoDashboard.addEventListener('change', function () {
        renderizarDashboard();
    });
}

window.addEventListener('storage', function (evento) {
    if (evento.key === CLAVE_FACTURAS || evento.key === CLAVE_TASA_CAMBIO || evento.key === null) {
        renderizarDashboard();
    }
});

window.refrescarModuloDashboard = function () {
    renderizarDashboard();
};

sincronizarInputTasa();
renderizarDashboard();