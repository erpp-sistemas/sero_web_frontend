// S13-1b: qué tema ve la persona (Claro · Oscuro · Sistema), recordado en este navegador por persona (decisión D4-A).
// El script de index.html lee CLAVE_ULTIMO para pintar el fondo antes de que cargue la web: si cambia la clave, cámbiala allá.
import { createContext, useContext } from 'react'

// Quién puede elegir tema: 'todos' desde que terminó la etapa 3 (decisión D5). 'superadmin' lo limita a ese rol y 'nadie' lo
// apaga: el selector desaparece y toda la web vuelve a claro. En los dos casos se conserva lo que cada persona eligió.
export const QUIEN_ELIGE_TEMA = 'todos'

const ID_SUPERADMIN = 1
export const puedeElegirTema = (idRol, quien = QUIEN_ELIGE_TEMA) => quien === 'todos' || (quien === 'superadmin' && Number(idRol) === ID_SUPERADMIN)

export const PREFERENCIAS = ['claro', 'oscuro', 'sistema']
export const CLAVE_ULTIMO = 'sero.tema.ultimo'
const claveDe = (idUsuario) => `sero.tema.${idUsuario}`

const leer = (clave) => {
	try {
		const v = localStorage.getItem(clave)
		return PREFERENCIAS.includes(v) ? v : null
	} catch {
		return null
	}
}
const escribir = (clave, valor) => {
	try {
		localStorage.setItem(clave, valor)
	} catch {
		/* sin almacenamiento local: solo no se recuerda */
	}
}

// La última que se usó en este navegador: la que se ve en el inicio de sesión y mientras se sabe quién entró.
export const leerUltima = () => (QUIEN_ELIGE_TEMA === 'nadie' ? 'claro' : leer(CLAVE_ULTIMO) ?? 'claro')
export const guardarUltima = (preferencia) => escribir(CLAVE_ULTIMO, preferencia)
// Quien todavía no ha elegido empieza en Claro, aunque su computadora esté en oscuro (decisión del usuario, 2026-12-24).
export const leerPreferencia = (idUsuario) => leer(claveDe(idUsuario)) ?? 'claro'
export const guardarPreferencia = (idUsuario, preferencia) => escribir(claveDe(idUsuario), preferencia)

export const modoDe = (preferencia, sistemaOscuro) => (preferencia === 'oscuro' || (preferencia === 'sistema' && sistemaOscuro) ? 'oscuro' : 'claro')

export const ContextoModo = createContext({ modo: 'claro', preferencia: 'claro', puedeElegir: false, elegir: () => null, reconocer: () => {}, adoptar: () => {} })
export const useModo = () => useContext(ContextoModo)
