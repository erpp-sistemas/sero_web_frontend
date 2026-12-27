// S20-c Lista de avisos de los últimos 30 días, dentro de la campana. El más reciente sale abierto; los demás, al tocarlos.
// S21-c: arriba van las novedades de la ayuda. Sin avisos del servidor (`delServidor` falso) salen solas.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Link as RouterLink } from 'react-router-dom'
import { Alert, Box, Button, ButtonBase, Link, Skeleton, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { marcarLeidosRequest, misAvisosRequest } from '../../api/avisos'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { diaYHora } from '../../scenes/mi-cuenta/fechas'
import useLeer from '../../scenes/mi-cuenta/useLeer'
import { colores, iconos, letra } from '../../tema/nombres'
import ContenidoAviso from './ContenidoAviso'
import Novedades from './Novedades'
import { avisarCambio } from './useAvisos'

const conMayuscula = (t) => t.replace(/^el /, '').replace(/^./, (c) => c.toUpperCase())
// Cuando los avisos todavía no llegan (solo lo ve quien los administra): por qué está vacía la pestaña.
const SIN_LLEGAR = {
	apagado: 'Los avisos de SERO están apagados en este servidor: todavía no se prepara ni se manda ninguno.',
	prueba: 'Todavía no te llegan: los avisos están en modo de prueba o no estás en la lista del piloto.',
}

const Aviso = ({ a, abierto, onAbrir, onLeido, onIr }) => (
	<Box component="li" sx={{ borderTop: `1px solid ${colores.linea}`, bgcolor: a.leido ? 'transparent' : colores.accionSuave }}>
		<ButtonBase onClick={onAbrir} aria-expanded={abierto} sx={{ display: 'flex', width: '100%', alignItems: 'flex-start', gap: 1, px: 2, py: 1.25, textAlign: 'left', '&.Mui-focusVisible': { outline: `2px solid ${colores.accion}`, outlineOffset: -2 } }}>
			<Box component="span" sx={{ width: 8, height: 8, mt: '7px', borderRadius: '50%', flexShrink: 0, bgcolor: a.leido ? 'transparent' : colores.accion }} />
			<Box sx={{ flex: 1, minWidth: 0 }}>
				<Typography sx={{ fontSize: letra.cuerpo, fontWeight: a.leido ? 400 : 600, color: colores.tinta }}>{a.titulo}</Typography>
				<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{a.leido ? '' : 'Nuevo · '}{conMayuscula(diaYHora(a.cuando))}</Typography>
			</Box>
			<ExpandMoreIcon sx={{ fontSize: iconos.normal, color: colores.texto3, transform: abierto ? 'rotate(180deg)' : 'none' }} />
		</ButtonBase>
		{abierto && (
			<Box sx={{ pl: 4, pr: 2, pb: 1.5 }}>
				<ContenidoAviso a={a} onIr={onIr} />
				{!a.leido && <Button size="small" onClick={onLeido} sx={{ mt: 0.5, px: 0, minWidth: 0 }}>Marcar como leído</Button>}
			</Box>
		)}
	</Box>
)
Aviso.propTypes = { a: PropTypes.object.isRequired, abierto: PropTypes.bool, onAbrir: PropTypes.func, onLeido: PropTypes.func, onIr: PropTypes.func }

const SIN_NOVEDADES = { lista: [], sinLeer: 0, leer: () => Promise.resolve() }
const NO_MARCADO = 'No se pudo marcar como leído. Intenta de nuevo.'

// Avisos del servidor. novedades: para que "Marcar todos" las incluya y vayan arriba de la lista.
const DelServidor = ({ onIr, novedades, arriba }) => {
	const { datos, error, leer, poner } = useLeer(misAvisosRequest)
	const [abiertos, setAbiertos] = useState({}) // { id: bool }; sin tocar, solo el primero
	const [fallo, setFallo] = useState('')
	const avisos = datos?.avisos ?? []
	const sinLlegar = SIN_LLEGAR[datos?.estado]
	const leidos = async (ids) => {
		setFallo('')
		try {
			if (!ids) await novedades.leer(novedades.lista)
			const { data } = await marcarLeidosRequest(ids)
			poner({ ...datos, avisos: avisos.map((a) => (!ids || ids.includes(a.id) ? { ...a, leido: true } : a)) })
			avisarCambio(data.nuevos)
		} catch (e) {
			setFallo(mensajeDeError(e, NO_MARCADO))
		}
	}
	return (
		<Box>
			{!sinLlegar && (
				<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, px: 2, py: 1, minHeight: 48 }}>
					<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>Tus avisos de los últimos 30 días.</Typography>
					{(avisos.some((a) => !a.leido) || novedades.sinLeer > 0) && <Button size="small" onClick={() => leidos(null)} sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}>Marcar todos como leídos</Button>}
				</Box>
			)}
			{fallo && <Alert severity="error" sx={{ mx: 2, mb: 1 }}>{fallo}</Alert>}
			{arriba}
			{error ? <Alert severity="error" sx={{ mx: 2, mb: 2 }} action={<Button size="small" onClick={leer}>Reintentar</Button>}>{error}</Alert>
				: !datos ? <Box sx={{ px: 2, pb: 2 }} aria-busy="true" aria-label="Cargando tus avisos">{[80, 60, 70].map((w) => <Skeleton key={w} width={`${w}%`} height={36} />)}</Box>
					: sinLlegar ? (
						<Box sx={{ px: 2, py: 2 }}>
							<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>{sinLlegar}</Typography>
							<Link component={RouterLink} to="/configuracion/avisos" onClick={onIr} sx={{ display: 'inline-block', mt: 1, fontSize: letra.apoyo }}>Ver cómo están</Link>
						</Box>
					) : !avisos.length ? (
						<Typography sx={{ px: 2, pt: novedades.lista.length ? 1.5 : 0, pb: 2.5, color: colores.texto2 }}>
							{novedades.lista.length ? 'Tu resumen llega solo cuando hay algo por resolver.' : 'Aún no tienes avisos. Tu resumen llega solo cuando hay algo por resolver.'}
						</Typography>
					)
						: (
							<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, maxHeight: 420, overflowY: 'auto' }}>
								{avisos.map((a, i) => {
									const abierto = abiertos[a.id] ?? i === 0
									return <Aviso key={a.id} a={a} abierto={abierto} onAbrir={() => setAbiertos((x) => ({ ...x, [a.id]: !abierto }))} onLeido={() => leidos([a.id])} onIr={onIr} />
								})}
							</Box>
						)}
			<Box sx={{ px: 2, py: 1.25, borderTop: `1px solid ${colores.linea}` }}>
				<Link component={RouterLink} to="/mi-cuenta?ver=avisos" onClick={onIr} sx={{ fontSize: letra.apoyo }}>Elegir cuándo y dónde te avisamos</Link>
				<Typography sx={{ fontSize: letra.nota, color: colores.texto2, mt: 0.5 }}>Ahí también se activan para que lleguen con SERO cerrado.</Typography>
			</Box>
		</Box>
	)
}
DelServidor.propTypes = { onIr: PropTypes.func, novedades: PropTypes.object.isRequired, arriba: PropTypes.node }

const ListaAvisos = ({ onIr, novedades = SIN_NOVEDADES, delServidor = true }) => {
	const [fallo, setFallo] = useState('')
	const leer = (cuales) => {
		setFallo('')
		novedades.leer(cuales).catch((e) => setFallo(mensajeDeError(e, NO_MARCADO)))
	}
	const arriba = novedades.lista.length > 0 && (
		<>
			{fallo && <Alert severity="error" sx={{ mx: 2, mb: 1 }}>{fallo}</Alert>}
			<Novedades lista={novedades.lista} onLeer={leer} onIr={onIr} />
		</>
	)
	return delServidor ? <DelServidor onIr={onIr} novedades={novedades} arriba={arriba} /> : <Box>{arriba}</Box>
}
ListaAvisos.propTypes = { onIr: PropTypes.func, novedades: PropTypes.object, delServidor: PropTypes.bool }
export default ListaAvisos
