// ==========================================
// MÓDULO DE EXPORTACIÓN PDF (DOMICILIARIOS, DESPACHO, FACTURA E INVENTARIO)
// ==========================================

(function () {
    if (typeof window.limpiarTextoPDF !== 'function') {
        window.limpiarTextoPDF = function (texto) {
            return String(texto ?? '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/ñ/g, 'n')
                .replace(/Ñ/g, 'N')
                .replace(/[^\x20-\x7E]/g, '')
                .replace(/\\/g, '\\\\')
                .replace(/\(/g, '\\(')
                .replace(/\)/g, '\\)');
        };
    }

    if (typeof window.limpiarNombreArchivo !== 'function') {
        window.limpiarNombreArchivo = function (nombre) {
            const limpio = String(nombre || 'archivo')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-zA-Z0-9_-]+/g, '_')
                .replace(/^_+|_+$/g, '');
            return limpio || 'archivo';
        };
    }

    function formatearBolivaresPDF(montoBs) {
        if (typeof window.formatearBs === 'function') {
            return window.formatearBs(montoBs);
        }
        return (
            Number(montoBs || 0).toLocaleString('es-VE', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }) + ' Bs.'
        );
    }

    function obtenerTasaReferenciaOrden(orden) {
        const tasaPago = Number(orden?.pago?.tasaAplicada || 0);
        if (Number.isFinite(tasaPago) && tasaPago > 0) return tasaPago;

        const tasaDiaOrden = Number(orden?.tasaDia || orden?.tasaBCV || orden?.tasaAplicada || 0);
        if (Number.isFinite(tasaDiaOrden) && tasaDiaOrden > 0) return tasaDiaOrden;

        return 0;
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
        listaArreglos.forEach((arr) => {
            longitudTotal += arr.length;
        });

        const resultado = new Uint8Array(longitudTotal);
        let desplazamiento = 0;
        listaArreglos.forEach((arr) => {
            resultado.set(arr, desplazamiento);
            desplazamiento += arr.length;
        });
        return resultado;
    }

    function dispararDescargaBlobPDF(blobPDF, nombreArchivo) {
        const urlPDF = URL.createObjectURL(blobPDF);
        const enlace = document.createElement('a');
        enlace.href = urlPDF;
        enlace.download = nombreArchivo;
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);

        setTimeout(function () {
            URL.revokeObjectURL(urlPDF);
        }, 1000);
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

    window.descargarPDFDomiciliario = async function (id) {
        if (!Array.isArray(window.domiciliarios)) return;
        const dom = window.domiciliarios.find((d) => String(d.id) === String(id));
        if (!dom) return;

        const textoEnfermedad =
            dom.tieneEnfermedad === 'Sí'
                ? `Si (${dom.detalleEnfermedad || 'No especificado'})`
                : 'No';

        const [jpegCedula, jpegLicencia, jpegCarnet, jpegRcv, jpegCertMedico] = await Promise.all([
            prepararImagenParaPDF(dom.imgCedula),
            prepararImagenParaPDF(dom.imgLicencia),
            prepararImagenParaPDF(dom.imgCarnetCirculacion),
            prepararImagenParaPDF(dom.imgRcv),
            prepararImagenParaPDF(dom.imgCertMedico)
        ]);

        const [pr, pg, pb] = [0.09, 0.27, 0.53];
        const [sr, sg, sb] = [0.94, 0.97, 1.0];

        let streamPag1 = '';
        streamPag1 += `${pr} ${pg} ${pb} rg\n`;
        streamPag1 += `40 712 532 58 re\nf\n`;
        streamPag1 += `1 1 1 rg\n`;
        streamPag1 += `BT\n/F1 15 Tf\n54 742 Td\n(${window.limpiarTextoPDF('EXPEDIENTE DE DOMICILIARIO — ' + dom.nombre)}) Tj\nET\n`;
        streamPag1 += `BT\n/F1 9.5 Tf\n54 723 Td\n(${window.limpiarTextoPDF('Registrado: ' + (dom.fecha || '-') + '  |  ID: ' + dom.id)}) Tj\nET\n`;

        function dibujarTarjetaPag1(tituloTarjeta, lineas, yArriba) {
            const altoTarjeta = 26 + lineas.length * 15;
            const yAbajo = yArriba - altoTarjeta;

            streamPag1 += `${sr} ${sg} ${sb} rg\n`;
            streamPag1 += `40 ${yAbajo} 532 ${altoTarjeta} re\nf\n`;
            streamPag1 += `0.76 0.81 0.88 RG\n0.8 w\n40 ${yAbajo} 532 ${altoTarjeta} re\nS\n`;

            streamPag1 += `${pr} ${pg} ${pb} rg\n`;
            streamPag1 += `BT\n/F1 10.5 Tf\n52 ${yArriba - 16} Td\n(${window.limpiarTextoPDF(tituloTarjeta)}) Tj\nET\n`;

            streamPag1 += `0.15 0.18 0.22 rg\n`;
            let yLinea = yArriba - 32;
            lineas.forEach(function (txt) {
                streamPag1 += `BT\n/F1 9.5 Tf\n52 ${yLinea} Td\n(${window.limpiarTextoPDF(txt)}) Tj\nET\n`;
                yLinea -= 15;
            });

            return yAbajo - 12;
        }

        let cursorY1 = 692;
        cursorY1 = dibujarTarjetaPag1(
            '1. IDENTIDAD Y CONTACTO',
            [
                `Nombre completo: ${dom.nombre}   |   Edad: ${dom.edad} anos`,
                `Cedula / Documento: ${dom.cedulaCompleta} (${dom.tipoCedula})`,
                `Telefono: ${dom.telefono}   |   Correo: ${dom.correo}`
            ],
            cursorY1
        );

        cursorY1 = dibujarTarjetaPag1(
            '2. LICENCIA, VEHICULO Y DOCUMENTACION VEHICULAR',
            [
                `Licencia de conducir: ${dom.licencia}   |   Vehiculo de reparto: ${dom.vehiculo}`,
                `Carnet de circulacion: ${dom.carnetCirculacion}`,
                `RCV (Seguro de Responsabilidad Civil): ${dom.rcv}`
            ],
            cursorY1
        );

        cursorY1 = dibujarTarjetaPag1(
            '3. SALUD Y CERTIFICADO MEDICO',
            [
                `Enfermedad o condicion medica: ${textoEnfermedad}`,
                `Certificado medico vigente: ${dom.certMedico}`
            ],
            cursorY1
        );

        streamPag1 += `0.96 0.97 0.99 rg\n`;
        streamPag1 += `40 ${cursorY1 - 30} 532 30 re\nf\n`;
        streamPag1 += `0.82 0.85 0.90 RG\n0.7 w\n40 ${cursorY1 - 30} 532 30 re\nS\n`;
        streamPag1 += `0.25 0.30 0.36 rg\n`;
        streamPag1 += `BT\n/F1 9.5 Tf\n52 ${cursorY1 - 18} Td\n(${window.limpiarTextoPDF('Los soportes visuales de documentos adjuntos se muestran en la Pagina 2.')}) Tj\nET\n`;

        const tarjetasDocumentos = [
            { titulo: `1. Cedula (${dom.cedulaCompleta})`, img: jpegCedula },
            { titulo: `2. Licencia (${dom.licencia})`, img: jpegLicencia },
            { titulo: `3. Carnet Circulacion (${dom.carnetCirculacion})`, img: jpegCarnet },
            { titulo: `4. RCV (${dom.rcv})`, img: jpegRcv },
            { titulo: `5. Cert. Medico (${dom.certMedico})`, img: jpegCertMedico }
        ];

        let streamPag2 = '';
        streamPag2 += `${pr} ${pg} ${pb} rg\n`;
        streamPag2 += `40 722 532 48 re\nf\n`;
        streamPag2 += `1 1 1 rg\n`;
        streamPag2 += `BT\n/F1 14 Tf\n54 746 Td\n(${window.limpiarTextoPDF('4. SOPORTES VISUALES — ' + dom.nombre)}) Tj\nET\n`;
        streamPag2 += `BT\n/F1 9 Tf\n54 730 Td\n(${window.limpiarTextoPDF('Documentos adjuntos del expediente (' + dom.cedulaCompleta + ')')}) Tj\nET\n`;

        const anchoCaja = 256;
        const altoCaja = 175;
        const altoCabeceraDoc = 20;
        const margenIzq = 40;
        const separacionX = 276;
        const inicioY = 505;
        const pasoY = 212;

        const listaObjetosImagen = [];
        let recursosXObject = '';

        tarjetasDocumentos.forEach(function (doc, idx) {
            const col = idx % 2;
            const fila = Math.floor(idx / 2);
            const x = margenIzq + col * separacionX;
            const y = inicioY - fila * pasoY;

            streamPag2 += `0.99 0.99 1.00 rg\n`;
            streamPag2 += `${x} ${y} ${anchoCaja} ${altoCaja + altoCabeceraDoc} re\nf\n`;

            streamPag2 += `${sr} ${sg} ${sb} rg\n`;
            streamPag2 += `${x} ${y + altoCaja} ${anchoCaja} ${altoCabeceraDoc} re\nf\n`;

            streamPag2 += `0.76 0.81 0.88 RG\n0.8 w\n${x} ${y} ${anchoCaja} ${altoCaja + altoCabeceraDoc} re\nS\n`;
            streamPag2 += `${x} ${y + altoCaja} m\n${x + anchoCaja} ${y + altoCaja} l\nS\n`;

            streamPag2 += `${pr} ${pg} ${pb} rg\n`;
            streamPag2 += `BT\n/F1 9 Tf\n${x + 8} ${y + altoCaja + 6} Td\n(${window.limpiarTextoPDF(doc.titulo)}) Tj\nET\n`;

            if (doc.img) {
                const nombreRecurso = `Im${listaObjetosImagen.length + 1}`;
                listaObjetosImagen.push({
                    nombre: nombreRecurso,
                    data: doc.img
                });

                const pad = 8;
                const maxW = anchoCaja - pad * 2;
                const maxH = altoCaja - pad * 2;
                const escala = Math.min(maxW / doc.img.width, maxH / doc.img.height);
                const drawW = (doc.img.width * escala).toFixed(2);
                const drawH = (doc.img.height * escala).toFixed(2);
                const drawX = (x + (anchoCaja - drawW) / 2).toFixed(2);
                const drawY = (y + (altoCaja - drawH) / 2).toFixed(2);

                streamPag2 += `q\n${drawW} 0 0 ${drawH} ${drawX} ${drawY} cm\n/${nombreRecurso} Do\nQ\n`;
            } else {
                streamPag2 += `0.48 0.52 0.58 rg\n`;
                streamPag2 += `BT\n/F1 9.5 Tf\n${x + 76} ${y + altoCaja / 2 - 3} Td\n(Imagen no adjuntada) Tj\nET\n`;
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
        dispararDescargaBlobPDF(blobPDF, `expediente_${window.limpiarNombreArchivo(dom.nombre)}.pdf`);
    };

    function construirPDFVisual(config) {
        const [pr, pg, pb] = config.colorPrimarioRGB;
        const [sr, sg, sb] = config.colorSuaveRGB;
        const tasa = Number(config.tasaBCV || 0);

        let ops = '';

        ops += `${pr} ${pg} ${pb} rg\n`;
        ops += `40 712 532 58 re\nf\n`;

        ops += `1 1 1 rg\n`;
        ops += `BT\n/F2 15 Tf\n54 742 Td\n(${window.limpiarTextoPDF(config.titulo)}) Tj\nET\n`;
        ops += `BT\n/F1 9.5 Tf\n54 723 Td\n(${window.limpiarTextoPDF(config.subtitulo)}) Tj\nET\n`;

        let yCursor = 692;

        (config.bloques || []).forEach(function (bloque) {
            const lineas = bloque.lineas || [];
            const altoCaja = 24 + lineas.length * 14;
            const yCaja = yCursor - altoCaja;

            ops += `${sr} ${sg} ${sb} rg\n`;
            ops += `40 ${yCaja} 532 ${altoCaja} re\nf\n`;
            ops += `0.78 0.82 0.88 RG\n0.8 w\n40 ${yCaja} 532 ${altoCaja} re\nS\n`;

            ops += `${pr} ${pg} ${pb} rg\n`;
            ops += `BT\n/F2 10 Tf\n52 ${yCaja + altoCaja - 15} Td\n(${window.limpiarTextoPDF(bloque.titulo)}) Tj\nET\n`;

            ops += `0.15 0.18 0.22 rg\n`;
            let yTexto = yCaja + altoCaja - 30;
            lineas.forEach(function (txt) {
                ops += `BT\n/F1 9.5 Tf\n52 ${yTexto} Td\n(${window.limpiarTextoPDF(txt)}) Tj\nET\n`;
                yTexto -= 14;
            });

            yCursor = yCaja - 12;
        });

        const altoEncabezadoTabla = 22;
        const yCabecera = yCursor - altoEncabezadoTabla;

        ops += `${pr} ${pg} ${pb} rg\n`;
        ops += `40 ${yCabecera} 532 ${altoEncabezadoTabla} re\nf\n`;

        ops += `1 1 1 rg\n`;
        ops += `BT\n/F2 9.5 Tf\n48 ${yCabecera + 7} Td\n(COD) Tj\nET\n`;
        ops += `BT\n/F2 9.5 Tf\n105 ${yCabecera + 7} Td\n(PRODUCTO) Tj\nET\n`;
        ops += `BT\n/F2 9.5 Tf\n355 ${yCabecera + 7} Td\n(CANT.) Tj\nET\n`;
        ops += `BT\n/F2 9.5 Tf\n400 ${yCabecera + 7} Td\n(P. UNIT.) Tj\nET\n`;
        ops += `BT\n/F2 9.5 Tf\n485 ${yCabecera + 7} Td\n(SUBTOTAL) Tj\nET\n`;

        const altoFila = tasa > 0 ? 26 : 20;
        let yFila = yCabecera - altoFila;

        (config.items || []).forEach(function (item, idx) {
            if (yFila < 145) return;

            if (idx % 2 === 1) {
                ops += `0.96 0.97 0.99 rg\n`;
                ops += `40 ${yFila} 532 ${altoFila} re\nf\n`;
            }

            ops += `0.86 0.88 0.91 RG\n0.5 w\n40 ${yFila} m\n572 ${yFila} l\nS\n`;

            const nombreCorto = String(item.nombre || '').slice(0, 40);
            const precioUSD = Number(item.precioUnitario || 0);
            const subtotalUSD = Number(item.subtotal || 0);

            const precioFmt = `$${precioUSD.toFixed(2)}`;
            const subtotalFmt = `$${subtotalUSD.toFixed(2)}`;

            const precioBsFmt = tasa > 0 ? formatearBolivaresPDF(precioUSD * tasa) : '';
            const subtotalBsFmt = tasa > 0 ? formatearBolivaresPDF(subtotalUSD * tasa) : '';

            const yLinea1 = tasa > 0 ? yFila + 14 : yFila + 6;
            const yLinea2 = yFila + 4;

            ops += `0.15 0.18 0.22 rg\n`;
            ops += `BT\n/F1 9 Tf\n48 ${yLinea1} Td\n(${window.limpiarTextoPDF(item.codigoId)}) Tj\nET\n`;
            ops += `BT\n/F1 9 Tf\n105 ${yLinea1} Td\n(${window.limpiarTextoPDF(nombreCorto)}) Tj\nET\n`;
            ops += `BT\n/F1 9 Tf\n362 ${yLinea1} Td\n(${window.limpiarTextoPDF(item.cantidad)}) Tj\nET\n`;
            ops += `BT\n/F1 8.5 Tf\n400 ${yLinea1} Td\n(${window.limpiarTextoPDF(precioFmt)}) Tj\nET\n`;
            ops += `BT\n/F2 8.5 Tf\n485 ${yLinea1} Td\n(${window.limpiarTextoPDF(subtotalFmt)}) Tj\nET\n`;

            if (tasa > 0) {
                ops += `0.38 0.42 0.48 rg\n`;
                ops += `BT\n/F1 7.5 Tf\n400 ${yLinea2} Td\n(${window.limpiarTextoPDF(precioBsFmt)}) Tj\nET\n`;
                ops += `BT\n/F1 7.5 Tf\n485 ${yLinea2} Td\n(${window.limpiarTextoPDF(subtotalBsFmt)}) Tj\nET\n`;
            }

            yFila -= altoFila;
        });

        const altoCajaTotal = config.totalBsTexto ? 42 : 28;
        const yTotal = yFila - (altoCajaTotal - 10);

        ops += `${pr} ${pg} ${pb} rg\n`;
        ops += `300 ${yTotal} 272 ${altoCajaTotal} re\nf\n`;

        ops += `1 1 1 rg\n`;
        if (config.totalBsTexto) {
            ops += `BT\n/F2 10.5 Tf\n312 ${yTotal + 24} Td\n(${window.limpiarTextoPDF(config.totalEtiqueta)}: ${window.limpiarTextoPDF(config.totalValor)}) Tj\nET\n`;
            ops += `BT\n/F2 9.5 Tf\n312 ${yTotal + 9} Td\n(En Bolivares: ${window.limpiarTextoPDF(config.totalBsTexto)}) Tj\nET\n`;
        } else {
            ops += `BT\n/F2 11 Tf\n312 ${yTotal + 9} Td\n(${window.limpiarTextoPDF(config.totalEtiqueta)}: ${window.limpiarTextoPDF(config.totalValor)}) Tj\nET\n`;
        }

        let yPie = yTotal - 26;
        if (config.detallePagoTexto) {
            ops += `0.15 0.18 0.22 rg\n`;
            ops += `BT\n/F2 9.5 Tf\n45 ${yPie} Td\n(${window.limpiarTextoPDF(config.detallePagoTexto)}) Tj\nET\n`;
            yPie -= 20;
        }

        if (config.firmas) {
            ops += `0.35 0.38 0.42 rg\n`;
            ops += `BT\n/F1 9.5 Tf\n45 ${yPie} Td\n(Firma Domiciliario: _________________________) Tj\nET\n`;
            ops += `BT\n/F1 9.5 Tf\n315 ${yPie} Td\n(Recibe Conforme: _________________________) Tj\nET\n`;
            yPie -= 22;
        }

        if (config.pieNota) {
            ops += `0.30 0.35 0.40 rg\n`;
            ops += `BT\n/F2 9.5 Tf\n45 ${yPie} Td\n(${window.limpiarTextoPDF(config.pieNota)}) Tj\nET\n`;
        }

        const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
        const obj2 = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
        const obj3 = '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n';
        const obj4 = `4 0 obj\n<< /Length ${ops.length} >>\nstream\n${ops}endstream\nendobj\n`;
        const obj5 = '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
        const obj6 = '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n';

        const cabecera = '%PDF-1.4\n';
        const pos1 = cabecera.length;
        const pos2 = pos1 + obj1.length;
        const pos3 = pos2 + obj2.length;
        const pos4 = pos3 + obj3.length;
        const pos5 = pos4 + obj4.length;
        const pos6 = pos5 + obj5.length;
        const posXref = pos6 + obj6.length;

        const pad10 = (n) => String(n).padStart(10, '0');

        const xref =
            'xref\n' +
            '0 7\n' +
            '0000000000 65535 f \n' +
            `${pad10(pos1)} 00000 n \n` +
            `${pad10(pos2)} 00000 n \n` +
            `${pad10(pos3)} 00000 n \n` +
            `${pad10(pos4)} 00000 n \n` +
            `${pad10(pos5)} 00000 n \n` +
            `${pad10(pos6)} 00000 n \n`;

        const trailer =
            'trailer\n' +
            '<< /Size 7 /Root 1 0 R >>\n' +
            'startxref\n' +
            `${posXref}\n` +
            '%%EOF';

        const pdfFinal = cabecera + obj1 + obj2 + obj3 + obj4 + obj5 + obj6 + xref + trailer;
        return new Blob([pdfFinal], { type: 'application/pdf' });
    }

    window.descargarPDFRelacionDespacho = function (idOrden) {
        if (!Array.isArray(window.ordenes)) return;
        const orden = window.ordenes.find((o) => String(o.id) === String(idOrden));
        if (!orden) return;

        const telefonoCliente = orden.cliente?.telefono || '-';
        const tasaOrden = obtenerTasaReferenciaOrden(orden);
        const totalUSD = Number(orden.total || 0);
        const totalBsTexto = tasaOrden > 0 ? formatearBolivaresPDF(totalUSD * tasaOrden) : '';
        const textoTasa = tasaOrden > 0 ? `  |  Tasa del dia: ${tasaOrden.toFixed(2)} Bs./$` : '';
        const metodoMostrar = orden.pago?.metodoPago || orden.metodoPago || 'Por definir en entrega';
        const vueltoInfo =
            orden.vueltoTexto && orden.vueltoTexto !== 'No especificado'
                ? `  |  Vuelto: ${orden.vueltoTexto}`
                : '';

        const blobPDF = construirPDFVisual({
            titulo: `RELACION DE DESPACHO — ${orden.codigo}`,
            subtitulo: `Estado: ${orden.estado || 'En Ruta'}  |  Emitida: ${orden.fecha}${textoTasa}`,
            colorPrimarioRGB: [0.09, 0.27, 0.53],
            colorSuaveRGB: [0.94, 0.97, 1.0],
            bloques: [
                {
                    titulo: 'DATOS DEL CLIENTE',
                    lineas: [
                        `Nombre: ${orden.cliente?.nombre || '-'}   |   Cedula: ${orden.cliente?.cedula || '-'}`,
                        `Telefono: ${telefonoCliente}`,
                        `Direccion: ${orden.cliente?.ubicacion || '-'}`
                    ]
                },
                {
                    titulo: 'DOMICILIARIO ASIGNADO',
                    lineas: [
                        `Nombre: ${orden.domiciliario?.nombre || '-'}   |   Cedula: ${orden.domiciliario?.cedula || '-'}`,
                        `Telefono: ${orden.domiciliario?.telefono || '-'}   |   Vehiculo: ${orden.domiciliario?.vehiculo || '-'}`
                    ]
                }
            ],
            items: orden.items || [],
            totalEtiqueta: 'TOTAL ORDEN',
            totalValor: `$${totalUSD.toFixed(2)}`,
            tasaBCV: tasaOrden,
            totalBsTexto: totalBsTexto,
            detallePagoTexto: `Metodo de pago: ${metodoMostrar}${vueltoInfo}`,
            firmas: true,
            pieNota: 'Documento interno de despacho — Verifique cantidades y vuelto antes de salir a ruta.'
        });

        dispararDescargaBlobPDF(blobPDF, `relacion_despacho_${window.limpiarNombreArchivo(orden.codigo)}.pdf`);
    };

    window.descargarPDFCliente = function (idOrden) {
        if (!Array.isArray(window.ordenes)) return;
        const orden = window.ordenes.find((o) => String(o.id) === String(idOrden));
        if (!orden) return;

        const tasaOrden = obtenerTasaReferenciaOrden(orden);
        const totalUSD = Number(orden.total || 0);
        const totalBsTexto = tasaOrden > 0 ? formatearBolivaresPDF(totalUSD * tasaOrden) : '';
        const textoTasa = tasaOrden > 0 ? `  |  Tasa aplicada: ${tasaOrden.toFixed(2)} Bs./$` : '';
        const metodoMostrar = orden.pago?.metodoPago || orden.metodoPago || 'Por definir en entrega';
        const vueltoInfo =
            orden.vueltoTexto && orden.vueltoTexto !== 'No especificado'
                ? `  |  Vuelto: ${orden.vueltoTexto}`
                : '';

        const blobPDF = construirPDFVisual({
            titulo: `COMPROBANTE DE COMPRA — ${orden.codigo}`,
            subtitulo: `Fecha: ${orden.fecha}${textoTasa}`,
            colorPrimarioRGB: [0.11, 0.48, 0.27],
            colorSuaveRGB: [0.93, 0.98, 0.95],
            bloques: [
                {
                    titulo: 'INFORMACION DEL CLIENTE',
                    lineas: [
                        `Cliente: ${orden.cliente?.nombre || '-'}`,
                        `Cedula: ${orden.cliente?.cedula || '-'}`
                    ]
                }
            ],
            items: orden.items || [],
            totalEtiqueta: 'TOTAL A PAGAR',
            totalValor: `$${totalUSD.toFixed(2)}`,
            tasaBCV: tasaOrden,
            totalBsTexto: totalBsTexto,
            detallePagoTexto: `Pago: ${metodoMostrar}${vueltoInfo}`,
            firmas: false,
            pieNota: 'Gracias por su compra! Conserve este comprobante para cualquier consulta.'
        });

        dispararDescargaBlobPDF(blobPDF, `factura_cliente_${window.limpiarNombreArchivo(orden.codigo)}.pdf`);
    };

    window.descargarPDFInventario = function (listaProductos, filtros) {
        const itemsInv = Array.isArray(listaProductos) ? listaProductos : [];
        if (itemsInv.length === 0) return;

        const [pr, pg, pb] = [0.09, 0.27, 0.53];
        const [sr, sg, sb] = [0.94, 0.97, 1.0];
        const fechaReporte = new Date().toLocaleString();

        const estadoFiltro = filtros?.estado || 'todos';
        const etiquetaEstado =
            estadoFiltro === 'disponibles'
                ? 'Solo disponibles'
                : estadoFiltro === 'agotados'
                ? 'Solo agotados'
                : 'Todos los productos';
        const textoBusqueda = filtros?.busqueda ? ` | Busqueda: "${filtros.busqueda}"` : '';

        let totalUnidades = 0;
        let valorTotalInventario = 0;
        itemsInv.forEach(function (p) {
            const cant = Number(p.stock || 0);
            const precio = Number(p.precio || 0);
            totalUnidades += cant;
            valorTotalInventario += cant * precio;
        });

        let ops = '';

        ops += `${pr} ${pg} ${pb} rg\n`;
        ops += `40 712 532 58 re\nf\n`;
        ops += `1 1 1 rg\n`;
        ops += `BT\n/F2 15 Tf\n54 742 Td\n(${window.limpiarTextoPDF('REPORTE DE INVENTARIO ACTUAL')}) Tj\nET\n`;
        ops += `BT\n/F1 9.5 Tf\n54 723 Td\n(${window.limpiarTextoPDF('Emitido: ' + fechaReporte + '  |  Filtro: ' + etiquetaEstado + textoBusqueda)}) Tj\nET\n`;

        const altoTarjeta = 48;
        const yTarjeta = 692 - altoTarjeta;
        ops += `${sr} ${sg} ${sb} rg\n`;
        ops += `40 ${yTarjeta} 532 ${altoTarjeta} re\nf\n`;
        ops += `0.78 0.82 0.88 RG\n0.8 w\n40 ${yTarjeta} 532 ${altoTarjeta} re\nS\n`;
        ops += `${pr} ${pg} ${pb} rg\n`;
        ops += `BT\n/F2 10 Tf\n52 ${yTarjeta + 33} Td\n(RESUMEN DEL INVENTARIO) Tj\nET\n`;
        ops += `0.15 0.18 0.22 rg\n`;
        ops += `BT\n/F1 9.5 Tf\n52 ${yTarjeta + 16} Td\n(${window.limpiarTextoPDF(
            `Productos listados: ${itemsInv.length}   |   Unidades totales en stock: ${totalUnidades}   |   Valor total estimado: $${valorTotalInventario.toFixed(2)}`
        )}) Tj\nET\n`;

        const altoCabecera = 22;
        const yCabecera = yTarjeta - 12 - altoCabecera;
        ops += `${pr} ${pg} ${pb} rg\n`;
        ops += `40 ${yCabecera} 532 ${altoCabecera} re\nf\n`;

        ops += `1 1 1 rg\n`;
        ops += `BT\n/F2 9 Tf\n48 ${yCabecera + 7} Td\n(COD) Tj\nET\n`;
        ops += `BT\n/F2 9 Tf\n105 ${yCabecera + 7} Td\n(PRODUCTO) Tj\nET\n`;
        ops += `BT\n/F2 9 Tf\n270 ${yCabecera + 7} Td\n(PROVEEDOR) Tj\nET\n`;
        ops += `BT\n/F2 9 Tf\n390 ${yCabecera + 7} Td\n(P. UNIT.) Tj\nET\n`;
        ops += `BT\n/F2 9 Tf\n450 ${yCabecera + 7} Td\n(STOCK) Tj\nET\n`;
        ops += `BT\n/F2 9 Tf\n500 ${yCabecera + 7} Td\n(VALOR) Tj\nET\n`;

        const altoFila = 20;
        let yFila = yCabecera - altoFila;

        itemsInv.forEach(function (prod, idx) {
            if (yFila < 110) return;

            if (idx % 2 === 1) {
                ops += `0.96 0.97 0.99 rg\n`;
                ops += `40 ${yFila} 532 ${altoFila} re\nf\n`;
            }

            ops += `0.86 0.88 0.91 RG\n0.5 w\n40 ${yFila} m\n572 ${yFila} l\nS\n`;

            const cod = String(prod.codigoId || '-').slice(0, 10);
            const nombre = String(prod.nombre || '-').slice(0, 28);
            const proveedor = String(prod.proveedor || '-').slice(0, 20);
            const precio = Number(prod.precio || 0);
            const stock = Number(prod.stock || 0);
            const valor = precio * stock;

            ops += `0.15 0.18 0.22 rg\n`;
            ops += `BT\n/F1 8.5 Tf\n48 ${yFila + 6} Td\n(${window.limpiarTextoPDF(cod)}) Tj\nET\n`;
            ops += `BT\n/F1 8.5 Tf\n105 ${yFila + 6} Td\n(${window.limpiarTextoPDF(nombre)}) Tj\nET\n`;
            ops += `BT\n/F1 8.5 Tf\n270 ${yFila + 6} Td\n(${window.limpiarTextoPDF(proveedor)}) Tj\nET\n`;
            ops += `BT\n/F1 8.5 Tf\n390 ${yFila + 6} Td\n($${precio.toFixed(2)}) Tj\nET\n`;
            ops += `BT\n/F2 8.5 Tf\n455 ${yFila + 6} Td\n(${stock}) Tj\nET\n`;
            ops += `BT\n/F2 8.5 Tf\n500 ${yFila + 6} Td\n($${valor.toFixed(2)}) Tj\nET\n`;

            yFila -= altoFila;
        });

        const altoTotal = 28;
        const yTotal = yFila - 18;
        ops += `${pr} ${pg} ${pb} rg\n`;
        ops += `300 ${yTotal} 272 ${altoTotal} re\nf\n`;
        ops += `1 1 1 rg\n`;
        ops += `BT\n/F2 10.5 Tf\n312 ${yTotal + 9} Td\n(VALOR TOTAL INVENTARIO: $${valorTotalInventario.toFixed(2)}) Tj\nET\n`;

        ops += `0.30 0.35 0.40 rg\n`;
        ops += `BT\n/F2 9 Tf\n45 ${yTotal - 22} Td\n(Reporte generado desde el modulo de Inventario — Gestion Local.) Tj\nET\n`;

        const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
        const obj2 = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
        const obj3 = '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n';
        const obj4 = `4 0 obj\n<< /Length ${ops.length} >>\nstream\n${ops}endstream\nendobj\n`;
        const obj5 = '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
        const obj6 = '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n';

        const cabecera = '%PDF-1.4\n';
        const pos1 = cabecera.length;
        const pos2 = pos1 + obj1.length;
        const pos3 = pos2 + obj2.length;
        const pos4 = pos3 + obj3.length;
        const pos5 = pos4 + obj4.length;
        const pos6 = pos5 + obj5.length;
        const posXref = pos6 + obj6.length;

        const pad10 = (n) => String(n).padStart(10, '0');

        const xref =
            'xref\n' +
            '0 7\n' +
            '0000000000 65535 f \n' +
            `${pad10(pos1)} 00000 n \n` +
            `${pad10(pos2)} 00000 n \n` +
            `${pad10(pos3)} 00000 n \n` +
            `${pad10(pos4)} 00000 n \n` +
            `${pad10(pos5)} 00000 n \n` +
            `${pad10(pos6)} 00000 n \n`;

        const trailer =
            'trailer\n' +
            '<< /Size 7 /Root 1 0 R >>\n' +
            'startxref\n' +
            `${posXref}\n` +
            '%%EOF';

        const pdfFinal = cabecera + obj1 + obj2 + obj3 + obj4 + obj5 + obj6 + xref + trailer;
        const blobPDF = new Blob([pdfFinal], { type: 'application/pdf' });
        const fechaArchivo = new Date().toISOString().slice(0, 10);
        dispararDescargaBlobPDF(blobPDF, `inventario_actual_${fechaArchivo}.pdf`);
    };
})();