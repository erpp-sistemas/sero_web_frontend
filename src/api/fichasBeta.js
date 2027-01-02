// S18 Fichas (beta): /fichas-beta/*. Los días y los procesos son de cada mes, iguales para todos: los sabe el servidor. Generar está apagado hasta que un
// Superadmin lo enciende.
import axios from './axios'

const LARGO = 180000
const de = ({ idPlaza, idServicio }, mas = {}) => ({ place_id: idPlaza, service_id: idServicio, ...mas })
const delMes = (ctx, { mes, dias, procesos }) => de(ctx, { mes, dias, procesos: procesos.join(',') })
const ficha = (id, cuenta, parte = '') => `/fichas-beta/entregas/${id}/fichas/${encodeURIComponent(cuenta)}${parte}`
const DE_UN_ZIP = 30 * 60000 // una parte puede pesar 280 MB: con internet lento tarda varios minutos
const archivo = (params) => ({ params, responseType: 'blob', timeout: LARGO })

export const mesesRequest = (ctx) => axios.get('/fichas-beta/meses', { params: de(ctx) })
export const mesRequest = (ctx, mes) => axios.get('/fichas-beta/mes', { params: de(ctx, { mes }), timeout: LARGO })
export const eleccionRequest = (ctx, mes) => axios.get('/fichas-beta/mes/eleccion', { params: de(ctx, { mes }) })
// Qué fichas habría con otros días o procesos (no guarda nada), y cambiarlos para todos.
export const conOtrosRequest = (ctx, filtros) => axios.get('/fichas-beta/mes/con-otros', { params: delMes(ctx, filtros), timeout: LARGO })
export const cambiarEleccionRequest = (ctx, filtros) => axios.put('/fichas-beta/mes/eleccion', delMes(ctx, filtros))
export const sinDomicilioRequest = (ctx, mes) => axios.get('/fichas-beta/mes/sin-domicilio', archivo(de(ctx, { mes })))
export const avisarListasRequest = (ctx, mes) => axios.post('/fichas-beta/mes/avisar', de(ctx, { mes }))
export const leerInterruptorRequest = (ctx) => axios.get('/fichas-beta/interruptor', { params: de(ctx) })
export const interruptorRequest = (ctx, cuerpo) => axios.put('/fichas-beta/interruptor', de(ctx, cuerpo))

// La hoja para revisar la impresora, sin ninguna entrega: con la calidad que tendría la siguiente de ese mes.
export const pruebaImpresionAntesRequest = (ctx, mes) => axios.get('/fichas-beta/prueba-impresion', archivo(de(ctx, { mes })))
// Cómo se ve la ficha. Una versión no se edita: se guarda otra. La vista previa no guarda nada.
export const formatoRequest = (ctx) => axios.get('/fichas-beta/formato', { params: de(ctx) })
export const cuentasFormatoRequest = (ctx, mes) => axios.get('/fichas-beta/formato/cuentas', { params: de(ctx, { mes }), timeout: LARGO })
export const vistaPreviaRequest = (ctx, mes, cuenta, opciones) => axios.post('/fichas-beta/formato/vista-previa', de(ctx, { mes, cuenta, opciones }), { timeout: LARGO })
export const guardarFormatoRequest = (ctx, cuerpo) => axios.post('/fichas-beta/formato', de(ctx, cuerpo))
export const anularFormatoRequest = (ctx, id, motivo) => axios.post(`/fichas-beta/formato/${id}/anular`, de(ctx, { motivo }))

// Revisar: una ficha como va a salir. vista = la huella de lo que se vio; si la ficha ya cambió, no se marca.
export const verFichaRequest = (ctx, mes, cuenta, signal) => axios.get('/fichas-beta/mes/ficha', { params: de(ctx, { mes, cuenta }), timeout: LARGO, signal })
export const seVeBienRequest = (ctx, mes, cuenta, vista) => axios.post('/fichas-beta/mes/ficha/bien', de(ctx, { mes, cuenta, vista }), { timeout: LARGO })
export const quitarRevisionRequest = (ctx, mes, cuenta) => axios.post('/fichas-beta/mes/ficha/quitar-revision', de(ctx, { mes, cuenta }), { timeout: LARGO })
// Cómo van a quedar las fichas del mes: todas en PDF, con la marca PRUEBA.
export const prepararRequest = (ctx, mes) => axios.post('/fichas-beta/pruebas/preparar', de(ctx, { mes }), { timeout: LARGO })
// Comparar con el sistema anterior (solo Superadmin): aquí sí se eligen los días.
export const probarRequest = (ctx, filtros, cuerpo) => axios.post('/fichas-beta/pruebas', { ...delMes(ctx, filtros), ...cuerpo }, { timeout: LARGO })
export const pruebasRequest = (ctx) => axios.get('/fichas-beta/pruebas', { params: ctx ? de(ctx) : undefined })
export const pruebaRequest = (id) => axios.get(`/fichas-beta/pruebas/${id}`)
export const avancePruebaRequest = (id) => axios.get(`/fichas-beta/pruebas/${id}/avance`)
export const detenerPruebaRequest = (id) => axios.post(`/fichas-beta/pruebas/${id}/detener`)
export const reintentarPruebaRequest = (id) => axios.post(`/fichas-beta/pruebas/${id}/reintentar`, {}, { timeout: LARGO })
export const pdfPruebaRequest = (id, cuenta) => axios.get(`/fichas-beta/pruebas/${id}/pdf/${encodeURIComponent(cuenta)}`, archivo())
export const zipPruebaRequest = (id, parte) => axios.get(`/fichas-beta/pruebas/${id}/zip`, { ...archivo({ parte }), timeout: DE_UN_ZIP })
export const excelPruebaRequest = (id) => axios.get(`/fichas-beta/pruebas/${id}/excel`, archivo())

export const generarRequest = (ctx, mes, cuerpo) => axios.post('/fichas-beta/entregas', de(ctx, { mes, ...cuerpo }), { timeout: LARGO })
export const entregasRequest = (ctx) => axios.get('/fichas-beta/entregas', { params: de(ctx) })
export const entregaRequest = (id) => axios.get(`/fichas-beta/entregas/${id}`)
export const avanceEntregaRequest = (id) => axios.get(`/fichas-beta/entregas/${id}/avance`)
export const cambiosEntregaRequest = (id) => axios.get(`/fichas-beta/entregas/${id}/cambios`, { timeout: LARGO })
export const reintentarRequest = (id, cuenta) => axios.post(`/fichas-beta/entregas/${id}/reintentar`, cuenta ? { cuenta } : {}, { timeout: LARGO })
// Cerrada no se cambia: reabrir ('reapertura') o cancelar ('cancelacion') se pide y lo decide otra persona.
export const pedirRequest = (id, tipo, motivo) => axios.post(`/fichas-beta/entregas/${id}/solicitudes`, { tipo, motivo })
export const aprobarRequest = (id, respuesta) => axios.post(`/fichas-beta/entregas/${id}/solicitudes/aprobar`, { respuesta })
export const rechazarRequest = (id, respuesta) => axios.post(`/fichas-beta/entregas/${id}/solicitudes/rechazar`, { respuesta })
export const retirarRequest = (id) => axios.post(`/fichas-beta/entregas/${id}/solicitudes/retirar`)
// De mil en mil: es lo que se puede apartar de una vez sin detener a los demás.
export const corregirRequest = async (id, cuentas) => {
	for (let i = 0; i < cuentas.length; i += 1000) await axios.post(`/fichas-beta/entregas/${id}/corregir`, { cuentas: cuentas.slice(i, i + 1000) }, { timeout: LARGO })
}
export const cerrarRequest = (id) => axios.post(`/fichas-beta/entregas/${id}/cerrar`)
export const zipEntregaRequest = (id, parte) => axios.get(`/fichas-beta/entregas/${id}/zip`, { ...archivo({ parte }), timeout: DE_UN_ZIP })
// Lo que se entrega impreso: las fichas de una parte en un solo PDF, y su hoja de control.
export const imprimirEntregaRequest = (id, parte) => axios.get(`/fichas-beta/entregas/${id}/imprimir`, { ...archivo({ parte }), timeout: DE_UN_ZIP })
export const controlEntregaRequest = (id, parte) => axios.get(`/fichas-beta/entregas/${id}/control`, archivo({ parte }))
// La hoja para revisar la impresora. No lleva datos de la entrega, solo su calidad de foto.
export const pruebaImpresionRequest = (id) => axios.get(`/fichas-beta/entregas/${id}/prueba-impresion`, archivo())
export const excelEntregaRequest = (id) => axios.get(`/fichas-beta/entregas/${id}/excel`, archivo())
export const versionesRequest = (id, cuenta) => axios.get(ficha(id, cuenta, '/versiones'))
export const pdfFichaRequest = (id, cuenta, version) => axios.get(ficha(id, cuenta, '/pdf'), archivo(version ? { version } : undefined))
// Qué fichas ya recibió el municipio y cuáles ya están firmadas. Deshacer: un movimiento completo ({ evento }) o una ficha ({ cuenta, tipo }).
export const reciboRequest = (id) => axios.get(`/fichas-beta/entregas/${id}/recibo`)
export const marcarRequest = (id, cuerpo) => axios.post(`/fichas-beta/entregas/${id}/recibo`, cuerpo)
export const deshacerMarcaRequest = (id, cuerpo) => axios.post(`/fichas-beta/entregas/${id}/recibo/deshacer`, cuerpo)
// Los meses que se entregaron antes de esta pantalla: sus fichas tal como se guardaron.
export const mesAnteriorRequest = (ctx, mes) => axios.get(`/fichas-beta/anteriores/${mes}`, { params: de(ctx), timeout: LARGO })
// anterior: sin nada es la última que se generó; 1 es la de antes, 2 la de antes de esa…
export const pdfAnteriorRequest = (ctx, mes, cuenta, anterior) => axios.get(`/fichas-beta/anteriores/${mes}/pdf/${encodeURIComponent(cuenta)}`, archivo(de(ctx, anterior ? { anterior } : {})))
export const zipAnteriorRequest = (ctx, mes, parte) => axios.get(`/fichas-beta/anteriores/${mes}/zip`, { ...archivo(de(ctx, { parte })), timeout: DE_UN_ZIP })
