// S21: qué recorridos ya vio la persona. Se lee una vez por sesión y lo comparten el botón "?" y Mi cuenta › Preferencias.
// Si el servicio falla, no se ofrece ningún recorrido y todo lo demás sigue igual.
import { guardarAyudaRequest, misAyudasRequest } from '../api/ayuda'

let leido = null // { idUsuario, promesa }
export const EVENTO_ESTADO = 'sero:ayuda-estado' // cambió lo visto (S21-c: la campana lo vuelve a leer)

export const leerAyuda = (id) => {
	const idUsuario = Number(id)
	if (leido?.idUsuario === idUsuario) return leido.promesa
	const mio = { idUsuario }
	mio.promesa = misAyudasRequest().then(({ data }) => data)
	mio.promesa.catch(() => { if (leido === mio) leido = null }) // la próxima vez se intenta de nuevo
	leido = mio
	return mio.promesa
}
export const guardarAyuda = (idUsuario, clave, datos) => guardarAyudaRequest(clave, datos).then(({ data }) => {
	leido = { idUsuario: Number(idUsuario), promesa: Promise.resolve(data) }
	window.dispatchEvent(new Event(EVENTO_ESTADO))
	return data
})

// Un recorrido por visita a la web, como máximo (una visita = esta pestaña del navegador). Guarda cuál se ofreció y cuáles ya se
// contestaron aquí, por si no se pudieron guardar en su cuenta.
const claveDe = (idUsuario) => `sero.ayuda.${idUsuario}`
const visita = (idUsuario) => {
	try {
		const v = JSON.parse(sessionStorage.getItem(claveDe(idUsuario)))
		return { ofrecido: v?.ofrecido ?? null, contestados: Array.isArray(v?.contestados) ? v.contestados : [] }
	} catch {
		return { ofrecido: null, contestados: [] }
	}
}
const anotar = (idUsuario, cambio) => {
	try {
		sessionStorage.setItem(claveDe(idUsuario), JSON.stringify({ ...visita(idUsuario), ...cambio }))
	} catch {
		/* sin almacenamiento: solo se puede volver a ofrecer */
	}
}
export const sePuedeOfrecer = (idUsuario, modulo) => {
	const v = visita(idUsuario)
	return (!v.ofrecido || v.ofrecido === modulo) && !v.contestados.includes(modulo)
}
export const anotarOfrecido = (idUsuario, modulo) => anotar(idUsuario, { ofrecido: modulo })
export const anotarContestado = (idUsuario, modulo) => anotar(idUsuario, { ofrecido: modulo, contestados: [...new Set([...visita(idUsuario).contestados, modulo])] })
