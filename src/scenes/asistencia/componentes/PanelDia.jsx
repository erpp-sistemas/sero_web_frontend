// S14-a1: un día a detalle, empezando por lo que falta aclarar (S22-b): lo que registró la app o el checador (tal cual), sus correcciones con historial y, si alguien movió el registro por fuera, qué cambió.
import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Skeleton, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import PanelLateral from '../../tableros/gerente/PanelLateral'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import Correccion from './Correccion'
import IncidenciasDia from './IncidenciasDia'
import { CAMPOS, cuando, distancia, fechaLarga, horaExacta, horas, tipoDia, tnum } from './utilidades'

const Seccion = ({ titulo, descripcion, children }) => (
	<Box component="section" sx={{ mb: 3 }}>
		<Typography component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta }}>{titulo}</Typography>
		{descripcion && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1 }}>{descripcion}</Typography>}
		{children}
	</Box>
)
Seccion.propTypes = { titulo: PropTypes.string, descripcion: PropTypes.node, children: PropTypes.node }

const PanelDia = ({ fecha, persona, pedirDatos, onCerrar, hacer, onPedir, idPersona, onCambio }) => {
	const [d, setD] = useState(null)
	const [error, setError] = useState('')
	const cargar = useCallback(async () => {
		setError('')
		try {
			setD((await pedirDatos(fecha)).data)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo cargar el día.'))
		}
	}, [fecha, pedirDatos])
	useEffect(() => { setD(null); cargar() }, [cargar])
	const dia = d?.dia
	const espera = d?.correcciones.some((c) => c.estado === 'pendiente')
	return (
		<PanelLateral titulo={fechaLarga(fecha).replace(/^./, (l) => l.toUpperCase())} subtitulo={persona} onCerrar={onCerrar}>
			{error ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={cargar}>Reintentar</Button>}>{error}</Alert> : !d ? (
				<Box aria-busy="true" aria-label="Cargando el día">{[70, 45, 60, 50, 65].map((w, i) => <Skeleton key={i} width={`${w}%`} height={28} />)}</Box>
			) : (
				<>
					{dia && (
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', mb: 2 }}>
							<ChipEstado tipo={tipoDia(dia)}>{dia.estado_texto}</ChipEstado>
							{dia.minutos !== null && <Typography sx={{ color: colores.tinta, ...tnum }}>{horas(dia.minutos)}{dia.minutos_comida ? `, ya sin ${horas(dia.minutos_comida)} de comida` : ''}</Typography>}
							{dia.horario && <Typography sx={{ color: colores.texto2, ...tnum }}>Horario: {dia.horario}</Typography>}
							{dia.notas.length > 0 && <Typography sx={{ color: colores.texto2, width: '100%' }}>{dia.notas.join(' ')}</Typography>}
						</Box>
					)}
					{(d.incidencias?.length > 0 || d.justificaciones?.length > 0) && (
						<Seccion titulo="Incidencias"><IncidenciasDia d={d} fecha={fecha} idPersona={idPersona} nombre={persona} alCambiar={async () => { await cargar(); await onCambio?.() }} /></Seccion>
					)}
					<Seccion titulo="Registro original" descripcion="Lo que guardó la app o el checador. No se modifica.">
						{d.registros.length === 0 ? <Typography sx={{ color: colores.tinta }}>Sin registro: ese día no llegó nada de la app ni del checador.</Typography> : d.registros.map((r) => (
							<Box key={r.id} sx={{ borderTop: `1px solid ${colores.linea}`, py: 1.25 }}>
								<Typography sx={{ color: colores.texto2, mb: 0.5 }}>{r.como}{r.plaza ? ` en ${r.plaza}` : ''}</Typography>
								<Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 2, rowGap: 0.25, ...tnum, '& dt': { color: colores.texto2 }, '& dd': { m: 0, color: colores.tinta } }}>
									{CAMPOS.map((c) => (
										<Box key={c.clave} sx={{ display: 'contents' }}>
											<dt>{c.texto}</dt>
											<dd>
												{horaExacta(r[c.clave], fecha)}
												{c.clave === 'entrada' && r.metros_primera_visita !== null && <Box component="span" sx={{ color: colores.texto2 }}>, a {distancia(r.metros_primera_visita)} de su primera visita, de las {d.visitas.primera.hora.slice(11, 16)}</Box>}
												{c.clave === 'salida' && r.metros_ultima_visita !== null && <Box component="span" sx={{ color: colores.texto2 }}>, a {distancia(r.metros_ultima_visita)} de su última visita, de las {d.visitas.ultima.hora.slice(11, 16)}</Box>}
											</dd>
										</Box>
									))}
								</Box>
							</Box>
						))}
						{d.visitas && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{d.visitas.total === 1 ? '1 visita' : `${d.visitas.total} visitas`} ese día.</Typography>}
						{d.visitas_error && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>No se pudieron leer sus visitas de ese día.</Typography>}
					</Seccion>
					{d.cambios.length > 0 && (
						<Seccion titulo="Cambios fuera del sistema" descripcion="Alguien o algo movió el registro original después de escrito. Aquí quedó cómo estaba.">
							{d.cambios.map((c) => (
								<Box key={c.id} sx={{ borderTop: `1px solid ${colores.linea}`, py: 1, ...tnum }}>
									<Typography sx={{ color: colores.tinta }}>{c.que}</Typography>
									{c.detalle.map((x) => <Typography key={x.campo} sx={{ color: colores.texto2 }}>{x.campo}: antes {x.antes ?? 'sin dato'}, ahora {x.ahora ?? 'sin dato'}</Typography>)}
									<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Se detectó el {cuando(c.visto_en)}.</Typography>
								</Box>
							))}
						</Seccion>
					)}
					<Seccion titulo="Correcciones">
						{d.correcciones.length === 0 && <Typography sx={{ color: colores.texto2 }}>Este día no tiene correcciones.</Typography>}
						{d.correcciones.map((c) => <Correccion key={c.id} c={c} hacer={async (...a) => { await hacer(...a); await cargar() }} />)}
						{onPedir && dia && (espera
							? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1 }}>Ya hay una por aprobar. Para pedir otra, primero hay que decidirla o cancelarla.</Typography>
							: <Button variant="contained" sx={{ mt: 1.5 }} onClick={() => onPedir(dia, d)}>Pedir corrección</Button>)}
					</Seccion>
				</>
			)}
		</PanelLateral>
	)
}
PanelDia.propTypes = { fecha: PropTypes.string.isRequired, persona: PropTypes.string, pedirDatos: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired, hacer: PropTypes.func.isRequired, onPedir: PropTypes.func, idPersona: PropTypes.number, onCambio: PropTypes.func }
export default PanelDia
