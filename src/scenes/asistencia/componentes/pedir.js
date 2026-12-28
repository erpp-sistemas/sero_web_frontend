// S22-b: "¿Qué le pasó a Alma el martes 17?". De lo que pasó salen las horas que se piden: solo las necesarias, con lo registrado ya lleno.
// Funciones puras (tests/pedir.test.mjs). Se envían solo las horas que cambian; el servidor guarda el registro original.
import { CAMPOS } from './utilidades.js'

const COMIDA = ['comida_inicio', 'comida_fin']
const PUNTAS = ['entrada', 'salida']
export const corta = (t) => (t ? t.slice(11, 16) : '')

// Las respuestas que tienen sentido con lo que hay ese día. Primero las de lo que falta.
//   campos: las horas que se muestran; piden: las que hay que llenar; elige: primero se dice cuál está mal.
export const respuestas = (vigente, porOtro) => {
	const falta = (c) => !vigente[c]
	const olvido = porOtro ? 'Se le olvidó checar' : 'Se me olvidó checar'
	const comida = COMIDA.filter(falta)
	const lista = []
	if (falta('entrada') && falta('salida')) lista.push({ clave: 'puntas', texto: `${olvido} la entrada y la salida`, motivo: 'olvido', campos: PUNTAS, piden: PUNTAS })
	if (falta('entrada')) lista.push({ clave: 'entrada', texto: `${olvido} la entrada`, motivo: 'olvido', campos: ['entrada'], piden: ['entrada'] })
	if (falta('salida')) lista.push({ clave: 'salida', texto: `${olvido} la salida`, motivo: 'olvido', campos: ['salida'], piden: ['salida'] })
	if (PUNTAS.some(falta)) lista.push({ clave: 'fallo', texto: 'Falló la app, el teléfono o el checador', campos: PUNTAS.filter(falta), piden: [], fallo: true })
	if (comida.length) lista.push({ clave: 'comida', texto: `${olvido} la comida`, motivo: 'olvido', campos: comida, piden: comida })
	if (CAMPOS.some((c) => vigente[c.clave])) lista.push({ clave: 'hora_mal', texto: porOtro ? 'Checó a una hora equivocada' : 'Chequé a una hora equivocada', motivo: 'hora_mal', elige: true, campos: [], piden: [] })
	lista.push({ clave: 'otra', texto: 'Otra cosa', motivo: 'otra', campos: CAMPOS.map((c) => c.clave), piden: [] })
	return lista
}
export const FALLOS = [{ clave: 'telefono', texto: 'La app o el teléfono' }, { clave: 'checador', texto: 'El checador' }, { clave: 'conexion', texto: 'No había conexión' }]

// Lo que cambia de verdad: { entrada: '08:05' }. horas = lo que está escrito en cada campo.
export const cambiosDe = (campos, horas, vigente) => Object.fromEntries(campos.filter((c) => horas[c] && horas[c] !== corta(vigente[c])).map((c) => [c, horas[c]]))

const unir = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0])
const NOMBRE = { entrada: 'entrada', comida_inicio: 'salida a comer', comida_fin: 'regreso de comer', salida: 'salida' }
// "Vas a pedir que la salida de Alma del martes 17 de noviembre quede a las 17:30."
export const fraseDe = (cambios, nombre, dia) => {
	const claves = CAMPOS.map((c) => c.clave).filter((c) => cambios[c])
	if (!claves.length) return ''
	if (claves.length === 1) {
		const [c] = claves
		return `Vas a pedir que ${nombre ? `${c === 'comida_fin' ? 'el' : 'la'} ${NOMBRE[c]} de ${nombre}` : `tu ${NOMBRE[c]}`} del ${dia} quede a las ${cambios[c]}.`
	}
	return `Vas a pedir que ${nombre ? `el ${dia} de ${nombre}` : `tu ${dia}`} quede así: ${unir(claves.map((c) => `${NOMBRE[c]} a las ${cambios[c]}`))}.`
}
