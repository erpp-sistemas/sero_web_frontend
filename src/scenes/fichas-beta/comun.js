// S18 Fichas (beta): textos y cuentas que comparten sus vistas.
import { useCallback, useEffect, useRef } from 'react'
import { enDias } from '../../hooks/useDiasPagos'
import { fecha, guardarArchivo, numero, pesos, plural, tnum } from '../tableros/gerente/comun'
import { reciboRequest } from '../../api/fichasBeta'
import { cuandoFue, useDescarga, useLectura } from '../asignacion/comun'

export { cuandoFue, fecha, guardarArchivo, numero, pesos, plural, tnum, useDescarga, useLectura }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const nombreMes = (m) => `${MESES[Number(m.slice(5, 7)) - 1]} de ${m.slice(0, 4)}`
// Hora de México de un momento que viene en UTC.
export const enMexico = (iso) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)).map((x) => [x.type, x.value])); return `${p.day}/${p.month}/${p.year} a las ${p.hour}:${p.minute}` }
export const fichas = (n) => plural(n, 'ficha', 'fichas')
export const folio4 = (n) => String(n).padStart(4, '0')
export const folios = (e) => (e.folio_desde === e.folio_hasta ? `Folio ${folio4(e.folio_desde)}` : `Folios ${folio4(e.folio_desde)} a ${folio4(e.folio_hasta)}`)
export const porciento = (n) => `${Number(n).toLocaleString('es-MX', { maximumFractionDigits: 2 })} %`
export const FALTA = { fachada: 'foto de fachada', evidencia: 'foto de evidencia', ubicacion: 'ubicación' }
export const textoFalta = (falta) => (falta?.length ? `Falta ${falta.map((f) => FALTA[f]).join(' y ')}` : 'Lista')

// El dinero de un porcentaje: misma cuenta y mismo redondeo que el servidor (libs/fichas.js). Es la suma de las fichas, no el porcentaje de la suma.
const centavos = (n) => Math.round((Number(n) || 0) * 100) / 100
export const cobroDe = (lista, porcentaje) => lista.reduce((s, f) => {
	const h = Number((Number(f.total) * (Number(porcentaje) / 100)).toFixed(2))
	const i = Number((h * 0.16).toFixed(2))
	return { honorarios: centavos(s.honorarios + h), iva: centavos(s.iva + i), total: centavos(s.total + h + i) }
}, { honorarios: 0, iva: 0, total: 0 })
export const sumar = (lista) => ({ fichas: lista.length, pagos: lista.reduce((s, f) => s + f.pagos, 0), monto: centavos(lista.reduce((s, f) => s + f.total, 0)) })
// "25", "25.5" o "25,5" → número; null si no sirve.
export const leerPorcentaje = (t) => {
	const limpio = String(t ?? '').trim().replace(',', '.')
	const n = /^\d{1,3}(\.\d{1,2})?$/.test(limpio) ? Number(limpio) : NaN
	return n > 0 && n <= 100 ? n : null
}

export const ESTADO_PRUEBA = { generando: ['info', 'Haciendo los PDF'], lista: ['exito', 'Terminada'], detenida: ['neutro', 'Detenida'] }
export const AVISO = { sin_domicilio: 'Sin domicilio: saldrá “0”', sin_posicion: 'Sin posición: saldrá sin mapa' }
export const enLista = (l) => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`)
export const nombresDe = (ids, procesos) => ids.map((id) => procesos.find((p) => p.id_proceso === id)?.nombre_proceso ?? `Proceso ${id}`)
// Lo que se eligió, en una frase: siempre igual en el mes, la prueba, el resumen y la entrega.
// Sin porcentaje: quien lo lee no ve lo que se cobra.
export const conQue = (dias, porcentaje, procesos) => `Con ${enDias(dias)} después de la visita${porcentaje === undefined ? '' : `, ${porciento(porcentaje)}`} y ${procesos.length === 1 ? 'el proceso' : 'los procesos'} ${enLista(procesos)}`
// Con qué calidad de foto salen las fichas de una entrega o de una prueba. Lo hecho antes de guardarla es la ligera.
const CALIDAD = { A: 'alta', B: 'ligera', C: 'media' }
export const nombreCalidad = (letra) => CALIDAD[letra ?? 'B']
export const textoCalidad = (letra) => `Calidad de las fotos: ${nombreCalidad(letra)}.`
// Con qué versión del formato se hizo (al comparar). Lo hecho antes de guardarla no dice nada.
export const textoFormato = (version) => (version ? ` Formato: versión ${version}.` : '')
// Al regresar de completar una cuenta (con el botón o con Atrás), se vuelve a leer solo si algo cambió.
export const useAlRegresar = (abierta, alRegresar) => {
	const estado = useRef({ antes: false, cambio: false })
	const ahora = useRef(alRegresar)
	ahora.current = alRegresar
	useEffect(() => {
		const e = estado.current
		if (e.antes && !abierta && e.cambio) { e.cambio = false; ahora.current() }
		e.antes = Boolean(abierta)
	}, [abierta])
	return useCallback(() => { estado.current.cambio = true }, [])
}
export const ultimoDia = (mes) => { const [a, m] = mes.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10) }
export const DATO = {
	propietario: 'Propietario', calle: 'Dirección', valor_catastral: 'Valor catastral', periodo: 'Periodo', tarea_gestionada: 'Tarea', gestor: 'Gestor', fecha_gestion: 'Fecha de la visita', pagos: 'Pagos',
	fecha_pago: 'Fecha del pago', descripcion: 'Descripción del pago', total: 'Monto pagado', honorarios: 'Honorarios', iva: 'IVA', fachada: 'Foto de fachada', evidencia: 'Foto de evidencia', posicion: 'Posición en el mapa',
}
const DINERO = ['total', 'honorarios', 'iva']
export const valorDe = (campo, v) => (v === null || v === undefined || v === '' ? (['fachada', 'evidencia'].includes(campo) ? 'Sin foto' : 'Nada') : DINERO.includes(campo) ? pesos(v) : ['fecha_gestion', 'fecha_pago'].includes(campo) ? cuandoFue(v) : ['fachada', 'evidencia'].includes(campo) ? nombreFoto(v) : String(v))
// De una foto se dice de cuándo es; el nombre del archivo no le sirve a nadie.
const nombreFoto = (v) => {
	const m = /(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}):\d{2}\.\d{3}Z/.exec(v)
	if (m) return `Foto del ${fecha(m[1])} a las ${m[2]}`
	return /^https?:/.test(v) ? `Foto de ${new URL(v).hostname}` : 'Otra foto'
}

// Cuánto falta, al ritmo que lleva desde que se abrió la pantalla. Solo se dice si son muchas y ya se midió un minuto.
export const cuantoFalta = (inicio, { listas, haciendo }, ahora = Date.now()) => {
	const minutos = inicio ? (ahora - inicio.t) / 60000 : 0
	if (haciendo < 300 || minutos < 1 || listas <= inicio.listas) return ''
	const faltan = Math.ceil((haciendo * minutos) / (listas - inicio.listas))
	const [n, uno, varios] = faltan < 60 ? [faltan, 'minuto', 'minutos'] : [Math.round(faltan / 60), 'hora', 'horas']
	return ` Terminan en cerca de ${plural(n, uno, varios)}.`
}

// Vuelve a preguntar mientras `activo`: cada 2 segundos, o cada 10 si faltan muchas (`cada`). `alLeer` recibe la respuesta.
export const useAvance = (activo, pedir, alLeer, cada = 2000) => {
	const ahora = useRef({})
	ahora.current = { pedir, alLeer, cada }
	useEffect(() => {
		if (!activo) return undefined
		let vivo = true
		let espera
		const otra = () => { espera = setTimeout(async () => {
			try { const { data } = await ahora.current.pedir(); if (vivo) ahora.current.alLeer(data) } catch { /* se intenta otra vez */ }
			if (vivo) otra()
		}, ahora.current.cada) }
		otra()
		return () => { vivo = false; clearTimeout(espera) }
	}, [activo])
}

// Ver una ficha a la vez (VerFicha.jsx): las que ya se hicieron, cuenta → { pidiendo, direccion, vista, falta, revisada, marca, sinMapa, error, yaNo }. Viven en Mes: siguen ahí al volver de corregir una.
export const soltar = (hechas, cuenta) => {
	const v = hechas.get(cuenta)
	v?.pidiendo?.abort()
	if (v?.direccion) URL.revokeObjectURL(v.direccion)
	hechas.delete(cuenta)
}
export const soltarTodas = (hechas) => [...hechas.keys()].forEach((c) => soltar(hechas, c))

// Qué fichas de una entrega ya recibió el municipio y cuáles están firmadas.
export const useRecibo = (id, clave, activo = true) => useLectura(activo && `recibo|${id}|${clave}`, () => reciboRequest(id), { base: `recibo|${id}`, falla: 'No se pudo leer qué fichas ya se entregaron.' })
export const contar = (lista) => ({ entregadas: lista.filter((f) => f.entregada).length, firmadas: lista.filter((f) => f.firmada).length, entregada_el: lista.reduce((m, f) => (f.entregada && (!m || f.entregada > m) ? f.entregada : m), null) })

// Por cuenta o por folio, entre las fichas que ya están en la pantalla.
export const buscarEn = (lista, texto) => {
	const t = texto.trim().toUpperCase()
	return t ? lista.filter((f) => f.cuenta.toUpperCase().includes(t) || (f.consecutivo !== null && folio4(f.consecutivo).includes(t))) : lista
}
