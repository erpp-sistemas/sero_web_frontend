// S13-1b: guarda y aplica el tema elegido (ver modo.js). El tema cambia en el momento, sin recargar.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import PropTypes from 'prop-types'
import { CLAVE_ULTIMO, ContextoModo, guardarPreferencia, guardarUltima, leerPreferencia, leerUltima, modoDe } from './modo'

const consulta = () => window.matchMedia('(prefers-color-scheme: dark)')

const ProveedorModo = ({ children }) => {
	const [preferencia, setPreferencia] = useState(leerUltima)
	const [persona, setPersona] = useState({ id: null, puede: false, recordar: null })
	const eligio = useRef(false)
	const [sistemaOscuro, setSistemaOscuro] = useState(() => consulta().matches)
	const [imprimiendo, setImprimiendo] = useState(false)

	// "Sistema" sigue a la computadora en el momento.
	useEffect(() => {
		const q = consulta()
		const alCambiar = (e) => setSistemaOscuro(e.matches)
		q.addEventListener('change', alCambiar)
		return () => q.removeEventListener('change', alCambiar)
	}, [])

	// Lo impreso (o guardado como PDF desde el navegador) sale siempre en claro.
	useEffect(() => {
		const antes = () => flushSync(() => setImprimiendo(true))
		const despues = () => setImprimiendo(false)
		window.addEventListener('beforeprint', antes)
		window.addEventListener('afterprint', despues)
		return () => {
			window.removeEventListener('beforeprint', antes)
			window.removeEventListener('afterprint', despues)
		}
	}, [])

	// Otra pestaña cambió el tema.
	useEffect(() => {
		const alGuardar = (e) => e.key === CLAVE_ULTIMO && setPreferencia(leerUltima())
		window.addEventListener('storage', alGuardar)
		return () => window.removeEventListener('storage', alGuardar)
	}, [])

	// El armazón avisa quién entró y si puede elegir: quien no puede, siempre ve claro.
	// recordar(tema): además lo guarda en su cuenta (S20); null si no tiene Mi cuenta.
	const reconocer = useCallback((id, puede, recordar = null) => {
		const suya = puede ? leerPreferencia(id) : 'claro'
		setPersona({ id, puede, recordar })
		setPreferencia(suya)
		guardarUltima(suya)
	}, [])

	// S20: el tema que guardó en su cuenta desde otro equipo. Si ya eligió uno aquí mientras se pedía, gana ese.
	const adoptar = useCallback((id, suya) => {
		if (eligio.current) return
		setPreferencia(suya)
		guardarPreferencia(id, suya)
		guardarUltima(suya)
	}, [])

	// Devuelve la promesa de guardarlo en su cuenta (o null): el tema se aplica sin esperarla.
	const elegir = useCallback((nueva) => {
		if (!persona.puede) return null
		eligio.current = true
		setPreferencia(nueva)
		guardarPreferencia(persona.id, nueva)
		guardarUltima(nueva)
		return persona.recordar?.(nueva) ?? null
	}, [persona])

	const modo = imprimiendo ? 'claro' : modoDe(preferencia, sistemaOscuro)
	// Fondo de la página detrás de todo (lo pone index.html): así no se ve blanco al rebotar o mientras algo carga.
	useEffect(() => {
		document.documentElement.dataset.modo = modo
	}, [modo])

	const valor = useMemo(() => ({ modo, preferencia, puedeElegir: persona.puede, elegir, reconocer, adoptar }), [modo, preferencia, persona.puede, elegir, reconocer, adoptar])
	return <ContextoModo.Provider value={valor}>{children}</ContextoModo.Provider>
}

ProveedorModo.propTypes = { children: PropTypes.node }

export default ProveedorModo
