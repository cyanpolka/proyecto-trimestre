// ============================================================================
// MÓDULO DE DASHBOARD FINANCIERO: dashboard.js
// ============================================================================

const CLAVE_FACTURAS = 'app_facturas'; // Clave de facturas guardadas en localStorage
const CLAVE_TASA_CAMBIO = 'app_tasa_cambio'; // Clave de tasa de cambio guardada en localStorage

const inputTasaCambio = document.getElementById('dashTasaCambio'); // Input de tasa del día
const btnGuardarTasa = document.getElementById('btnGuardarTasa'); // Botón guardar tasa
const elTotalDivisas = document.getElementById('dashTotalDivisas'); // Elemento total divisas ($)
const elTotalBolivares = document.getElementById('dashTotalBolivares'); // Elemento total bolívares (Bs.)
const elAlCambioDolares = document.getElementById('dashAlCambioDolares'); // Elemento equivalente al cambio $
const elTotalGeneralUsd = document.getElementById('dashTotalGeneralUsd'); // Elemento total general en USD

function obtenerTasaGuardada() { // Lee y valida la tasa de cambio guardada en localStorage
    try { // Intenta leer localStorage
        const raw = localStorage.getItem(CLAVE_TASA_CAMBIO); // Obtiene valor crudo
        const tasa = Number(String(raw ?? '').replace(',', '.').trim()); // Normaliza coma/punto a número
        if (Number.isFinite(tasa) && tasa > 0) { // Valida que sea un número positivo
            return tasa; // Retorna tasa válida
        }
    } catch (error) { // Captura errores de acceso a localStorage
        console.error('Error al leer la tasa de cambio desde localStorage:', error); // Registra error
    }
    return 1.0; // Valor por defecto si no existe o no es válido
}

function guardarTasaEnLocalStorage(nuevaTasa) { // Guarda la tasa de cambio en localStorage
    try { // Intenta guardar en localStorage
        localStorage.setItem(CLAVE_TASA_CAMBIO, String(nuevaTasa)); // Persiste la tasa
        return true; // Indica guardado exitoso
    } catch (error) { // Captura error de guardado
        console.error('Error al guardar la tasa de cambio en localStorage:', error); // Registra error
        return false; // Indica fallo
    }
}

function obtenerFacturasDesdeLocalStorage() { // Lee el arreglo de facturas desde localStorage
    try { // Intenta leer y parsear JSON
        const raw = localStorage.getItem(CLAVE_FACTURAS); // Obtiene cadena JSON
        if (!raw) return []; // Si no hay facturas, retorna arreglo vacío
        const parsed = JSON.parse(raw); // Convierte JSON a objeto/arreglo
        return Array.isArray(parsed) ? parsed : []; // Retorna arreglo si es válido
    } catch (error) { // Captura errores de JSON o almacenamiento
        console.error('Error al leer app_facturas desde localStorage:', error); // Registra error
        return []; // Retorna arreglo vacío seguro
    }
}

function parsearMonto(valor) { // Normaliza montos aceptando coma o punto decimal
    if (typeof valor === 'number') { // Si ya es número
        return Number.isFinite(valor) ? valor : 0; // Retorna si es finito o 0
    }
    const limpio = String(valor ?? '') // Convierte a cadena segura
        .replace(/[^0-9,.-]/g, '') // Elimina símbolos de moneda o letras
        .replace(',', '.'); // Cambia coma decimal a punto
    const num = Number(limpio); // Convierte a número
    return Number.isFinite(num) ? num : 0; // Retorna número válido o 0
}

function calcularTotalesFacturas() { // Calcula acumulados en divisas (USD) y bolívares (Bs.)
    const facturas = obtenerFacturasDesdeLocalStorage(); // Obtiene facturas almacenadas
    let totalDivisasUsd = 0; // Acumulador dólares
    let totalBolivares = 0; // Acumulador bolívares

    facturas.forEach(function (factura) { // Recorre cada factura
        if (!factura || typeof factura !== 'object') return; // Ignora entradas inválidas

        if (factura.totalUsd !== undefined || factura.montoDivisas !== undefined) { // Campo explícito en USD
            totalDivisasUsd += parsearMonto(factura.totalUsd ?? factura.montoDivisas); // Suma a divisas
        }
        if (factura.totalBs !== undefined || factura.montoBolivares !== undefined) { // Campo explícito en Bs.
            totalBolivares += parsearMonto(factura.totalBs ?? factura.montoBolivares); // Suma a bolívares
        }

        const montoPrincipal = parsearMonto( // Obtiene monto principal de la factura
            factura.total ?? factura.monto ?? factura.montoTotal ?? factura.subtotal ?? 0
        );
        const etiquetaMoneda = String( // Obtiene etiqueta de moneda
            factura.moneda ?? factura.tipoMoneda ?? factura.divisa ?? factura.currency ?? ''
        ).trim().toUpperCase();

        if (montoPrincipal > 0) { // Solo acumula si el monto es positivo
            if ( // Verifica si la moneda corresponde a bolívares
                etiquetaMoneda === 'BS' ||
                etiquetaMoneda === 'VES' ||
                etiquetaMoneda === 'BOLIVARES' ||
                etiquetaMoneda === 'BOLÍVARES' ||
                etiquetaMoneda.includes('BS')
            ) {
                totalBolivares += montoPrincipal; // Acumula en bolívares
            } else if ( // Verifica si la moneda corresponde a divisas/USD
                etiquetaMoneda === 'USD' ||
                etiquetaMoneda === 'DIVISAS' ||
                etiquetaMoneda === '$' ||
                etiquetaMoneda.includes('USD') ||
                etiquetaMoneda.includes('DIVISA')
            ) {
                totalDivisasUsd += montoPrincipal; // Acumula en divisas
            }
        }
    });

    return { // Devuelve ambos totales redondeados a 2 decimales
        totalDivisasUsd: Number(totalDivisasUsd.toFixed(2)),
        totalBolivares: Number(totalBolivares.toFixed(2))
    };
}

function sincronizarInputTasa() { // Sincroniza el campo de tasa con el valor guardado
    if (!inputTasaCambio) return; // Evita error si no existe el input
    const tasaActual = obtenerTasaGuardada(); // Lee tasa guardada
    inputTasaCambio.value = tasaActual.toFixed(2); // Muestra con 2 decimales
}

function renderizarDashboard() { // Recalcula y actualiza los textos del Dashboard
    const tasa = obtenerTasaGuardada(); // Obtiene tasa activa
    const { totalDivisasUsd, totalBolivares } = calcularTotalesFacturas(); // Calcula totales

    const equivalenteDolares = tasa > 0 ? totalBolivares / tasa : 0; // Convierte Bs. a $
    const totalGeneralUsd = totalDivisasUsd + equivalenteDolares; // Suma total consolidado en $

    if (inputTasaCambio && document.activeElement !== inputTasaCambio) { // Actualiza input si no está enfocado
        inputTasaCambio.value = tasa.toFixed(2);
    }

    if (elTotalDivisas) { // Actualiza texto total divisas
        elTotalDivisas.textContent = `${totalDivisasUsd.toFixed(2)}$`;
    }

    if (elTotalBolivares) { // Actualiza texto total bolívares
        elTotalBolivares.textContent = `${totalBolivares.toFixed(2)} Bs`;
    }

    if (elAlCambioDolares) { // Actualiza texto al cambio $
        elAlCambioDolares.textContent = `${equivalenteDolares.toFixed(2)}$`;
    }

    if (elTotalGeneralUsd) { // Actualiza total general en $
        elTotalGeneralUsd.textContent = `${totalGeneralUsd.toFixed(2)}$`;
    }
}

function manejarGuardarTasa() { // Valida y guarda la nueva tasa ingresada
    if (!inputTasaCambio) return; // Evita error si falta input

    const valorIngresado = Number(String(inputTasaCambio.value).replace(',', '.').trim()); // Lee valor numérico
    if (!Number.isFinite(valorIngresado) || valorIngresado <= 0) { // Valida mayor a 0
        alert('Ingresa una tasa de cambio válida mayor a 0 (Bs. por cada 1$).'); // Avisa error
        inputTasaCambio.focus(); // Enfoca input
        return;
    }

    const tasaRedondeada = Number(valorIngresado.toFixed(2)); // Redondea a 2 decimales
    if (guardarTasaEnLocalStorage(tasaRedondeada)) { // Guarda en localStorage
        inputTasaCambio.value = tasaRedondeada.toFixed(2); // Actualiza input
        renderizarDashboard(); // Recalcula cifras
        alert(`✅ Tasa actualizada a ${tasaRedondeada.toFixed(2)} Bs. / $`); // Confirma
    }
}

if (btnGuardarTasa) { // Asigna evento clic al botón Guardar Tasa
    btnGuardarTasa.addEventListener('click', manejarGuardarTasa);
}

if (inputTasaCambio) { // Permite guardar tasa presionando Enter
    inputTasaCambio.addEventListener('keydown', function (evento) {
        if (evento.key === 'Enter') {
            evento.preventDefault();
            manejarGuardarTasa();
        }
    });
}

window.addEventListener('storage', function (evento) { // Escucha cambios en localStorage desde otras pestañas
    if (evento.key === CLAVE_FACTURAS || evento.key === CLAVE_TASA_CAMBIO || evento.key === null) {
        renderizarDashboard();
    }
});

window.refrescarModuloDashboard = function () { // Expone función de refresco para otros módulos
    renderizarDashboard();
};

sincronizarInputTasa(); // Carga tasa inicial en el input
renderizarDashboard(); // Renderiza valores iniciales del Dashboard