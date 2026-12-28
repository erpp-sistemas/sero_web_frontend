// S19 Inicio › "Lo que espera de ti". Los renglones, su orden y sus textos los manda el servidor (config/pendientes.js), ya con lo que la persona
// puede ver. El total cuenta asuntos (renglones), no cuentas ni pagos. Al volver de resolver uno, se vuelve a contar ese en el momento.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useSearchParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Box, Button, Typography } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import { pendientesRequest } from '../../api/inicio'
import { Tarjeta } from '../../components/piezas'
import { ORILLA, RELLENO } from '../../components/piezas/estilos'
import { colores, iconos, letra } from '../../tema/nombres'
import { numero, plural } from '../tableros/gerente/comun'
import { GRAVEDAD, resumenAsuntos } from './gravedad'
import { EsqueletoRenglones, Lista, NoSePudo, Renglon } from './piezas'
import useRenovar from './useRenovar'

const A_LA_VISTA = 6 // con los tres que detienen cobros a la vista, y sin desplazar en una pantalla de 1080
const SEGUNDA_VUELTA_MS = 10000 // un cambio de fotos tarda unos segundos en llegar a los pagos: se revisa otra vez
const ABIERTO = 'sero.inicio.abierto' // el renglón al que se fue: { base, clave, titulo }
const leerAbierto = (base) => {
	try {
		const a = JSON.parse(sessionStorage.getItem(ABIERTO))
		return a?.base === base ? a : null
	} catch {
		return null
	}
}
const guardarAbierto = (a) => { try { if (a) sessionStorage.setItem(ABIERTO, JSON.stringify(a)); else sessionStorage.removeItem(ABIERTO) } catch { /* sin almacenamiento: no se avisa "Resuelto" */ } }

// "Para planear" empieza cerrada; si la persona la abre, se recuerda en este navegador.
const clavePlanear = (idUsuario) => `sero.inicio.planear.${idUsuario}`
const leerPlanear = (idUsuario) => { try { return localStorage.getItem(clavePlanear(idUsuario)) === '1' } catch { return false } }
const guardarPlanear = (idUsuario, abierta) => { try { if (abierta) localStorage.setItem(clavePlanear(idUsuario), '1'); else localStorage.removeItem(clavePlanear(idUsuario)) } catch { /* sin almacenamiento: solo esta vez */ } }

const hace = (min) => (min < 1 ? 'Revisado ahora' : `Revisado hace ${plural(min, 'minuto', 'minutos')}`)
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)

const Pendientes = ({ ctx, lugar, base, onClaves }) => {
	const idUsuario = useSelector((state) => state.user.user_id)
	const [planeando, setPlaneando] = useState(() => leerPlanear(idUsuario))
	const [busqueda, setBusqueda] = useSearchParams()
	const { data: d, error, cargando, recargar, reintentar, poner } = useRenovar(base, () => pendientesRequest(ctx), 'No se pudieron revisar tus pendientes.')
	const [resuelto, setResuelto] = useState(null)
	const revisado = useRef(null)

	// "Tu día" no repite lo que ya está aquí. Si esto no se pudo leer, allá sale todo.
	useEffect(() => { if (d || error) onClaves(base, new Set((d?.filas ?? []).map((f) => f.clave))) }, [d, error, base, onClaves])

	// Al volver de un renglón: se cuenta otra vez, sin lo que el servidor recordaba. Si ya no hay, se dice.
	const listo = Boolean(d)
	useEffect(() => {
		if (!listo || revisado.current === base) return undefined
		revisado.current = base
		const abierto = leerAbierto(base)
		if (!abierto) return undefined
		guardarAbierto(null)
		const revisar = async () => {
			try {
				const { data } = await pendientesRequest(ctx, abierto.clave)
				if (data.sin_revisar.length) return
				const nueva = data.filas[0] ?? null
				setResuelto(nueva ? null : { base, titulo: abierto.titulo })
				poner((antes) => ({ ...antes, filas: antes.filas.flatMap((f) => (f.clave !== abierto.clave ? [f] : nueva ? [nueva] : [])) }))
			} catch { /* se queda lo que ya se veía */ }
		}
		revisar()
		const otra = setTimeout(revisar, SEGUNDA_VUELTA_MS)
		return () => clearTimeout(otra)
	}, [listo, base]) // eslint-disable-line react-hooks/exhaustive-deps

	const filas = d?.filas ?? []
	const resolver = filas.filter((f) => f.grupo === 'resolver')
	const planear = filas.filter((f) => f.grupo === 'planear')
	const todos = busqueda.get('todos') === '1'
	const visibles = todos ? resolver : resolver.slice(0, A_LA_VISTA)
	const falla = d?.sin_revisar ?? []
	if (d && !d.revisados && d.plaza === 'ok') return null // no le toca ninguno: sin sección vacía
	const renglon = (f) => (
		<Renglon key={f.clave} cifra={f.marca ? undefined : numero(f.numero)} marca={f.marca} titulo={f.titulo} detalle={f.detalle} enlaces={f.enlaces} gravedad={GRAVEDAD[f.gravedad]} discreto={f.grupo === 'planear'} etiqueta={f.de_todo ? 'Todo el sistema' : undefined} a={f.ruta}
			onClick={() => guardarAbierto({ base, clave: f.clave, titulo: f.titulo })} />
	)
	return (
		<Tarjeta id="inicio-pendientes" data-ayuda="inicio-pendientes" titulo="Lo que espera de ti"
			acciones={d && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{resumenAsuntos(resolver)}</Typography>}>
			{cargando && <EsqueletoRenglones />}
			{error && <NoSePudo texto={error} onReintentar={reintentar} />}
			{d && (
				<>
					{d.plaza === 'sin_elegir' && <Typography sx={{ color: colores.texto2, pb: 1.5 }}>Elige una plaza en el selector para ver lo suyo. Mientras, lo que vale para todo el sistema:</Typography>}
					{d.plaza === 'no_disponible' && <Typography sx={{ color: colores.texto2, pb: 1.5 }}>{lugar || 'Esta plaza'} aún no está conectada a los módulos nuevos: aquí solo sale lo que vale para todo el sistema.</Typography>}
					{resuelto?.base === base && (
						<Box role="status" sx={{ display: 'flex', gap: 1, alignItems: 'center', pb: 1.5, color: colores.exito }}>
							<CheckCircleOutlineIcon aria-hidden sx={{ fontSize: iconos.normal }} /><Typography sx={{ color: colores.tinta }}>Resuelto: {resuelto.titulo}.</Typography>
						</Box>
					)}
					{falla.length > 0 && <NoSePudo texto={`No se pudo revisar: ${falla.map((f) => f.nombre).join(', ')}.`} onReintentar={recargar} />}
					{!resolver.length && !falla.length && (
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', py: 1.25 }}>
							<CheckCircleOutlineIcon aria-hidden sx={{ fontSize: iconos.normal, color: colores.exito }} />
							<Typography>No tienes pendientes{d.plaza === 'ok' && lugar ? ` en ${lugar}` : ''}.</Typography>
						</Box>
					)}
					{resolver.length > 0 && <Box data-ayuda="inicio-resolver"><Lista etiqueta="Por resolver">{visibles.map(renglon)}</Lista></Box>}
					{resolver.length > A_LA_VISTA && (
						<Button size="small" aria-expanded={todos} onClick={() => setBusqueda((p) => { const n = new URLSearchParams(p); if (todos) n.delete('todos'); else n.set('todos', '1'); return n }, { replace: true })} sx={{ mt: 0.5, ml: '-10px' }}>
							{todos ? 'Ver menos' : `Ver ${resolver.length - A_LA_VISTA} más`}
						</Button>
					)}
					{planear.length > 0 && (
						<Box data-ayuda="inicio-planear" sx={{ mt: 1.5, pt: 1, borderTop: `1px solid ${colores.linea}`, mx: ORILLA, px: RELLENO }}>
							<Button size="small" aria-expanded={planeando} onClick={() => { guardarPlanear(idUsuario, !planeando); setPlaneando(!planeando) }} sx={{ ml: '-10px' }}>
								{planeando ? 'Ocultar los temas para planear' : `Ver ${plural(planear.length, 'tema', 'temas')} para planear`}
							</Button>
							{planeando && (
								<>
									<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.5, mb: 1.5 }}>Trabajo grande que se avanza por partes. No cuenta como pendiente.</Typography>
									<Lista etiqueta="Para planear">{planear.map(renglon)}</Lista>
								</>
							)}
						</Box>
					)}
					<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 1.5 }}>{mayuscula(hace(d.revisado_hace_min))}.{d.dias ? ` Los pagos válidos cuentan ${plural(d.dias, 'día', 'días')}.` : ''}</Typography>
				</>
			)}
		</Tarjeta>
	)
}
Pendientes.propTypes = { ctx: PropTypes.object, lugar: PropTypes.string, base: PropTypes.string.isRequired, onClaves: PropTypes.func.isRequired }

export default Pendientes
