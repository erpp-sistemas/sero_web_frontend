// S05-H5.6 Operación › Desempeño › un gestor en el periodo (/operacion/desempeno/gestor/:id_usuario?desde&hasta), rehecho en S22-e: cuatro
// cifras, cómo trabajó en frases (con sus esperas y sus días con poca batería) y una fila por día. Lo demás del día sale al abrirlo.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Box, Button, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight'
import useAnterior from '../../hooks/useAnterior'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, iconos, letra } from '../../tema/nombres'
import { Cifra, Tarjeta } from '../../components/piezas'
import { compacta, tablaAlFinal } from '../../components/piezas/estilos'
import useMisPermisos from '../../hooks/useMisPermisos'
import { conDias, diasDeTexto } from '../../hooks/useDiasPagos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionDesempenoGestorRequest } from '../../api/operacion'
import { EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { Accion } from '../tableros/gerente/piezas'
import GraficaBarras from './componentes/GraficaBarras'
import PanelCasos from './componentes/PanelCasos'
import PanelEsperas from './componentes/PanelEsperas'
import {
	bateriaDeDias, conclusionPorDia, diaTexto, esperasTexto, frasesDelDia, hora, jornadaEnFrase, periodoTexto, plural, porcentaje, resumenDeDias, ritmoCorto,
} from './componentes/desempeno'
import { numero } from './componentes/utilidades'

const tnum = { fontFeatureSettings: '"tnum"' }
const apoyo = { fontSize: letra.apoyo, color: colores.texto2 }
const entradaYSalida = (x) => {
	if (x.entrada && x.salida) return `${hora(x.entrada)} a ${hora(x.salida)}`
	if (x.entrada) return `Entró a las ${hora(x.entrada)}, sin salida`
	if (x.salida) return `Sin entrada, salió a las ${hora(x.salida)}`
	return 'Sin checar'
}
const COLUMNAS = [
	{ texto: 'Entrada y salida', contenido: (x) => entradaYSalida(x) },
	{ texto: 'Visitas', contenido: (x) => numero(x.visitas) },
	{
		texto: 'Completas',
		contenido: (x) => (x.completas + x.incompletas === 0 ? (x.por_sincronizar ? 'Esperan sus fotos' : 'Sin visitas') : porcentaje(x.pct_completas)),
	},
	{ texto: 'Primera y última visita', contenido: (x) => (x.primera_visita ? `${hora(x.primera_visita)} a ${hora(x.ultima_visita)}` : 'Sin visitas') },
	{ texto: 'Esperas largas', contenido: (x) => (x.esperas ? esperasTexto(x.esperas) : x.visitas > 1 ? 'Ninguna' : 'Sin visitas suficientes') },
]

const TablaDias = ({ dias, onDia }) => {
	const angosta = useMediaQuery((t) => t.breakpoints.down('md'))
	const [abiertos, setAbiertos] = useState([])
	return (
		<Tarjeta id="titulo-dias" titulo="¿Qué hizo cada día?" descripcion="Toca un día para ver su detalle." sx={{ mb: 2 }}>
			<TableContainer sx={tablaAlFinal}>
				<Table size="small" aria-label="Días del gestor" sx={{ ...compacta, '& tbody td': { verticalAlign: 'top' } }}>
					<TableHead>
						<TableRow>
							<TableCell>Día</TableCell>
							{!angosta && COLUMNAS.map((c) => <TableCell key={c.texto}>{c.texto}</TableCell>)}
						</TableRow>
					</TableHead>
					<TableBody>
						{dias.map((x) => {
							const abierto = abiertos.includes(x.fecha)
							const Flecha = abierto ? KeyboardArrowDownIcon : KeyboardArrowRightIcon
							return (
								<Fragment key={x.fecha}>
									<TableRow hover sx={abierto ? { '& > td': { borderBottom: 'none' } } : undefined}>
										<TableCell>
											<ButtonBase
												onClick={() => setAbiertos((a) => (abierto ? a.filter((f) => f !== x.fecha) : [...a, x.fecha]))}
												aria-expanded={abierto}
												sx={{ gap: 0.5, alignItems: 'flex-start', fontSize: letra.apoyo, fontWeight: 500, color: colores.tinta, textAlign: 'left', borderRadius: esquinas.control, minHeight: angosta ? 32 : 0 }}
											>
												<Flecha sx={{ fontSize: iconos.chico, color: colores.texto3, mt: '2px' }} aria-hidden />
												{diaTexto(x.fecha)}
											</ButtonBase>
											{angosta && (
												<Box sx={{ pl: 3, mt: 0.5, display: 'grid', gap: 0.5 }}>
													{COLUMNAS.map((c) => (
														<Typography key={c.texto} sx={{ ...apoyo, ...tnum }}><Box component="span" sx={{ color: colores.texto3 }}>{c.texto}: </Box>{c.contenido(x)}</Typography>
													))}
												</Box>
											)}
										</TableCell>
										{!angosta && COLUMNAS.map((c) => <TableCell key={c.texto} sx={tnum}>{c.contenido(x)}</TableCell>)}
									</TableRow>
									{abierto && (
										<TableRow>
											<TableCell colSpan={angosta ? 1 : COLUMNAS.length + 1}>
												<Box sx={{ pl: 3, py: 0.5, display: 'grid', gap: 0.25 }}>
													{frasesDelDia(x).map((f) => <Typography key={f} sx={{ ...apoyo, ...tnum }}>{f}</Typography>)}
													<Box><Accion onClick={() => onDia(x.fecha)} aria-label={`Ver las visitas del ${diaTexto(x.fecha).toLowerCase()}`}>Ver sus visitas, ruta y fotos ›</Accion></Box>
												</Box>
											</TableCell>
										</TableRow>
									)}
								</Fragment>
							)
						})}
					</TableBody>
				</Table>
			</TableContainer>
		</Tarjeta>
	)
}
TablaDias.propTypes = { dias: PropTypes.array.isRequired, onDia: PropTypes.func.isRequired }

const Contenido = ({ d, contexto, desde, hasta, panel, onPanel, onDia, onCompletar }) => {
	const r = resumenDeDias(d.dias)
	const bateria = bateriaDeDias(d.dias)
	const [grafica, setGrafica] = useState(false)
	const porDia = d.dias.map((x) => ({ fecha: x.fecha, gestiones: x.visitas }))
	const casos = panel === 'incompletas' ? r.incompletas_por_dia : panel === 'bateria' ? bateria.bajos : null
	const cerrar = () => onPanel(null)

	return (
		<>
			<Box component="section" aria-label="Cifras del periodo" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' }, gap: 2, mb: 2 }}>
				<Cifra valor={numero(r.dias_trabajados)} etiqueta={r.dias_trabajados === 1 ? 'Día que trabajó' : 'Días que trabajó'} />
				<Cifra valor={numero(r.gestiones)} etiqueta={r.gestiones === 1 ? 'Visita' : 'Visitas'} detalle={r.dias_trabajados > 1 ? `Unas ${numero(Math.round(r.gestiones / r.dias_trabajados))} al día.` : null} />
				<Cifra
					valor={r.pct_completas === null ? 'Sin datos' : porcentaje(r.pct_completas)}
					etiqueta="Visitas completas"
					detalle={r.incompletas
						? <Accion onClick={() => onPanel('incompletas')} sx={{ minHeight: 24 }}>{plural(r.incompletas, 'visita incompleta', 'visitas incompletas')}</Accion>
						: 'A ninguna le falta nada.'}
				/>
				<Cifra valor={numero(r.localizados)} etiqueta="Predios encontrados" detalle={r.gestiones - r.localizados ? `En ${plural(r.gestiones - r.localizados, 'visita no se encontró', 'visitas no se encontró')}.` : null} />
			</Box>

			<Tarjeta id="titulo-como" titulo="¿Cómo trabajó?" sx={{ mb: 2 }}>
				<Box sx={{ display: 'grid', gap: 0.5, justifyItems: 'start', color: colores.tinta, ...tnum }}>
					<Typography>{ritmoCorto(r)}</Typography>
					{r.huecos_45 > 0 && <Accion onClick={() => onPanel('esperas')} sx={{ fontWeight: 600, minHeight: 24 }}>{esperasTexto(r.huecos_45)}</Accion>}
					{r.horas_promedio !== null && <Typography>{jornadaEnFrase(r.horas_promedio)}</Typography>}
					{bateria.conLectura > 0 && (bateria.bajos.length
						? <Accion onClick={() => onPanel('bateria')} sx={{ minHeight: 24 }}>{numero(bateria.bajos.length)} de {plural(bateria.conLectura, 'día', 'días')} terminó con menos de 20% de batería</Accion>
						: <Typography>Ningún día terminó con menos de 20% de batería.</Typography>)}
					{r.por_sincronizar > 0 && <Typography>{plural(r.por_sincronizar, 'visita todavía espera', 'visitas todavía esperan')} sus fotos.</Typography>}
					{r.horas_movidas > 0 && <Typography sx={apoyo}>{plural(r.horas_movidas, 'visita se guardó', 'visitas se guardaron')} horas después de su foto: se cuenta con la hora de la foto.</Typography>}
				</Box>
			</Tarjeta>

			<TablaDias dias={d.dias} onDia={onDia} />

			<Accion onClick={() => setGrafica(!grafica)} aria-expanded={grafica} sx={{ mb: 1.5 }}>{grafica ? 'Ocultar el detalle' : 'Ver más detalle'}</Accion>
			{grafica && (
				<Tarjeta id="titulo-por-dia" titulo={conclusionPorDia(porDia)} descripcion="Visitas de cada día. Toca una barra para ver ese día.">
					<GraficaBarras
						etiqueta="Visitas por día"
						categorias={d.dias.map((x) => `${x.fecha.slice(8, 10)}/${x.fecha.slice(5, 7)}`)}
						serie={d.dias.map((x) => x.visitas)}
						nombreSerie="Visitas"
						alto={220}
						onClic={(k) => onDia(d.dias[k].fecha)}
					/>
				</Tarjeta>
			)}

			{panel === 'esperas' && <PanelEsperas nombre={d.nombre} idUsuario={d.id_usuario} contexto={contexto} desde={desde} hasta={hasta} onCerrar={cerrar} onVerDia={onDia} />}
			{casos && (
				<PanelCasos
					nombre={d.nombre} tipo={panel} casos={casos} onCerrar={cerrar} onVerDia={onDia}
					onCompletar={onCompletar ? (fecha) => onCompletar(fecha) : null}
				/>
			)}
		</>
	)
}
Contenido.propTypes = {
	d: PropTypes.object.isRequired, contexto: PropTypes.object.isRequired, desde: PropTypes.string.isRequired, hasta: PropTypes.string.isRequired,
	panel: PropTypes.string, onPanel: PropTypes.func.isRequired, onDia: PropTypes.func.isRequired, onCompletar: PropTypes.func,
}

const DesempenoGestor = () => {
	const navigate = useNavigate()
	const { id_usuario: idTexto } = useParams()
	const [busqueda, setBusqueda] = useSearchParams()
	// Si arriba ya dice "‹ Volver a…" hacia ahí, no se repite el botón.
	const vieneDeDesempeno = useAnterior().anterior?.pathname === '/operacion/desempeno'
	const desde = busqueda.get('desde') || ''
	const hasta = busqueda.get('hasta') || ''
	const dias = diasDeTexto(busqueda.get('dias')) // S08: solo se llevan de regreso; aquí no hay pagos válidos
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(
		() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null),
		[plaza, servicio, proceso],
	)
	const clave = contexto ? `${contexto.idPlaza}-${contexto.idServicio}-${contexto.idProceso}-${idTexto}-${desde}-${hasta}` : ''
	const vigente = useRef(clave)
	vigente.current = clave
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState(null)
	const puedeVer = puede('operacion', 'read')

	const cargar = useCallback(async () => {
		if (!contexto) return
		const pedida = clave
		setError(null)
		try {
			const { data } = await operacionDesempenoGestorRequest(contexto, idTexto, desde, hasta)
			if (vigente.current === pedida) setDatos({ clave: pedida, data })
		} catch (e) {
			if (vigente.current === pedida) setError({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudo cargar el desempeño del gestor.') })
		}
	}, [contexto, clave, idTexto, desde, hasta])

	useEffect(() => {
		if (cargandoPermisos || !puedeVer || !contexto) return
		cargar()
	}, [clave, cargandoPermisos, puedeVer]) // eslint-disable-line react-hooks/exhaustive-deps

	const d = datos?.clave === clave ? datos.data : null
	const volver = () => navigate(conDias(`/operacion/desempeno?desde=${desde}&hasta=${hasta}`, dias), { state: { desdeMenu: true } })
	const ponerPanel = (panel) => setBusqueda((previa) => {
		const n = new URLSearchParams(previa)
		if (panel) n.set('panel', panel)
		else n.delete('panel')
		return n
	}, { replace: true })

	let contenido
	if (cargandoPermisos) contenido = <EsqueletoTabla columnas={6} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a Operación" descripcion="Pide a un administrador el permiso “Operación › Hoy en campo: ver”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior." />
	else if (error) {
		contenido = (
			<EstadoPantalla
				icono={error.status === 403 || error.status === 404 ? LockOutlinedIcon : ErrorOutlineIcon}
				titulo={error.status === 404 ? 'Ese gestor no está a tu cargo' : error.status === 400 ? 'Revisa el periodo' : 'No se pudo cargar el desempeño del gestor'}
				descripcion={error.mensaje}
				accion={<Button variant="outlined" onClick={error.status >= 500 || error.status === 0 ? cargar : volver}>{error.status >= 500 || error.status === 0 ? 'Reintentar' : 'Volver a Desempeño'}</Button>}
			/>
		)
	} else if (!d) contenido = <EsqueletoTabla columnas={6} />
	else if (d.dias.length === 0) contenido = <EstadoPantalla icono={EventBusyOutlinedIcon} titulo="Sin días en este periodo" descripcion="No registró visitas ni asistencia en esas fechas." />
	else {
		contenido = (
			<Contenido
				key={clave} d={d} contexto={contexto} desde={desde} hasta={hasta} panel={busqueda.get('panel') ?? ''} onPanel={ponerPanel}
				onDia={(fecha, filtro) => navigate(conDias(`/operacion/gestor/${d.id_usuario}?fecha=${fecha}${filtro ? `&filtro=${filtro}` : ''}`, dias))}
				onCompletar={puede('operacion_completar', 'read') ? (dia) => navigate(conDias(`/operacion/completar?${new URLSearchParams({ dia, gestor: d.id_usuario })}`, dias)) : null}
			/>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina
					eyebrow="Desempeño"
					titulo={d?.nombre ?? 'Gestor'}
					descripcion={`${desde && hasta ? `${periodoTexto(desde, hasta)}.` : ''}${d?.checar?.texto ? ` ${d.checar.texto}` : ''}`}
					acciones={vieneDeDesempeno ? null : <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={volver}>Desempeño</Button>}
				/>
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default DesempenoGestor
