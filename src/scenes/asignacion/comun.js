// S15 Asignación (beta): textos y utilidades que comparten sus vistas.
import { useCallback, useEffect, useRef, useState } from 'react'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { fecha, guardarArchivo, errorDescarga, numero, plural } from '../tableros/gerente/comun'

export { fecha, numero, plural }
export const SIN_TOCAR = [15, 30, 60, 90]
export const SIN_TOCAR_INICIAL = 30
export const cuandoFue = (t) => (t ? `${fecha(t)} a las ${t.slice(11, 16)}` : '')
export const cuentas = (n) => plural(n, 'cuenta', 'cuentas')

// Por qué no se le pueden asignar cuentas a alguien que todavía tiene.
export const ESTADO_PERSONA = {
	inactivo: { texto: 'Dada de baja', detalle: 'Ya no trabaja aquí: reasigna o quita sus cuentas.' },
	prueba: { texto: 'Cuenta de prueba', detalle: 'No es una persona real.' },
	sistema: { texto: 'Cuenta de sistema', detalle: 'No es una persona.' },
	sin_proceso: { texto: 'Sin este servicio', detalle: 'No tiene ningún proceso de este servicio.' },
}
export const OPERACION = { asignar: 'Asignar', reasignar: 'Reasignar', quitar: 'Quitar', deshacer: 'Deshacer' }
export const ESTADO_LOTE = {
	vista_previa: { tipo: 'info', texto: 'Sin aplicar' },
	vencida: { tipo: 'neutro', texto: 'Sin aplicar, vencida' },
	aplicada: { tipo: 'exito', texto: 'Aplicada' },
	deshecha: { tipo: 'neutro', texto: 'Deshecha' },
	deshecha_parcial: { tipo: 'advertencia', texto: 'Deshecha en parte' },
}

// Lee algo del servidor. `clave` null = todavía no. Lo anterior se deja (atenuado) mientras llega lo nuevo, si `base` no cambió.
export const useLectura = (clave, pedir, { base = '', falla = 'No se pudo cargar.' } = {}) => {
	const [estado, setEstado] = useState({})
	const ahora = useRef({})
	ahora.current = { clave, pedir }
	const cargar = useCallback(() => {
		if (!clave) return
		setEstado((e) => ({ ...e, error: null }))
		ahora.current.pedir()
			.then(({ data }) => { if (ahora.current.clave === clave) setEstado({ clave, base, data }) })
			.catch((e) => { if (ahora.current.clave === clave) setEstado((p) => ({ ...p, error: { clave, status: e?.response?.status ?? 0, codigo: e?.response?.data?.codigo, mensaje: mensajeDeError(e, falla) } })) })
	}, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(cargar, [cargar])
	return { data: estado.base === base ? estado.data ?? null : null, actual: Boolean(clave) && estado.clave === clave, error: estado.error?.clave === clave ? estado.error : null, recargar: cargar }
}

// Baja un Excel y dice si falló: { bajando, error, bajar(pedir, nombre) }.
export const useDescarga = () => {
	const [estado, setEstado] = useState({ bajando: false, error: '' })
	const bajar = async (pedir, nombre) => {
		setEstado({ bajando: true, error: '' })
		try {
			guardarArchivo(await pedir(), nombre)
			setEstado({ bajando: false, error: '' })
		} catch (e) {
			setEstado({ bajando: false, error: await errorDescarga(e) })
		}
	}
	return { ...estado, bajar }
}

// Excel vacío con la columna de cuenta como texto (si no, Excel vuelve fecha cuentas como 3004-1-1) y las listas para elegir.
const FILAS_PLANTILLA = 5000
export const bajarPlantilla = async ({ gestores, tareas }) => {
	const { default: ExcelJS } = await import('exceljs')
	const libro = new ExcelJS.Workbook()
	const hoja = libro.addWorksheet('Asignar', { views: [{ state: 'frozen', ySplit: 1 }] })
	hoja.columns = [{ header: 'cuenta', key: 'cuenta', width: 24, style: { numFmt: '@' } }, { header: 'usuario', key: 'usuario', width: 36 }, { header: 'tarea', key: 'tarea', width: 44 }]
	hoja.getRow(1).font = { bold: true }
	const listas = libro.addWorksheet('Usuarios y tareas')
	listas.columns = [{ header: 'usuario', width: 36 }, { header: 'Nombre', width: 36 }, { header: '', width: 4 }, { header: 'tarea', width: 44 }]
	listas.getRow(1).font = { bold: true }
	for (let i = 0; i < Math.max(gestores.length, tareas.length); i++) listas.addRow([gestores[i]?.usuario ?? null, gestores[i]?.nombre ?? null, null, tareas[i]?.nombre ?? null])
	for (let i = 2; i <= FILAS_PLANTILLA + 1; i++) hoja.getCell(`A${i}`).numFmt = '@'
	if (gestores.length) hoja.dataValidations.add(`B2:B${FILAS_PLANTILLA + 1}`, { type: 'list', allowBlank: true, formulae: [`'Usuarios y tareas'!$A$2:$A$${gestores.length + 1}`] })
	if (tareas.length) hoja.dataValidations.add(`C2:C${FILAS_PLANTILLA + 1}`, { type: 'list', allowBlank: true, formulae: [`'Usuarios y tareas'!$D$2:$D$${tareas.length + 1}`] })
	guardarArchivo({ data: new Blob([await libro.xlsx.writeBuffer()]) }, 'plantilla-asignar.xlsx')
}
