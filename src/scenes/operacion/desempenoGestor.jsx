// S05-H5.6 Operación › Desempeño › un gestor en el periodo (/operacion/desempeno/gestor/:id_usuario?desde&hasta).
// Un renglón por día con visitas o asistencia; clic en el día → detalle del gestor en ese día (/operacion/gestor/:id?fecha=).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Box, Button, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, iconos, letra, pesoLetra } from '../../tema/nombres'
import useMisPermisos from '../../hooks/useMisPermisos'
import { conDias, diasDeTexto } from '../../hooks/useDiasPagos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionDesempenoGestorRequest } from '../../api/operacion'
import { EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import GraficaBarras from './componentes/GraficaBarras'
import { distanciaTexto, duracion, fechaLarga, hora, numero, tiempoCorto } from './componentes/utilidades'

// "jue 17/09"
const DIAS_SEMANA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const diaCorto = (f) => `${DIAS_SEMANA[new Date(`${f}T12:00:00`).getDay()]} ${f.slice(8, 10)}/${f.slice(5, 7)}`
const fechaCompleta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : '')
const pctTexto = (v) => (v === null || v === undefined ? '—' : `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(v)}%`)
const celdaNumero = { textAlign: 'right', fontFeatureSettings: '"tnum"', whiteSpace: 'nowrap' }
const tenue = (t = '—') => <Box component="span" sx={{ color: colores.texto3 }}>{t}</Box>

const Cifra = ({ valor, etiqueta }) => (
	<Box>
		<Typography sx={{ fontSize: { xs: letra.cifraMedia, md: letra.cifraMayor }, fontWeight: pesoLetra.titulo, lineHeight: 1.03, letterSpacing: '-0.02em', color: colores.tinta, fontFeatureSettings: '"tnum"' }}>{valor}</Typography>
		<Typography sx={{ color: colores.texto2, mt: 1 }}>{etiqueta}</Typography>
	</Box>
)
Cifra.propTypes = { valor: PropTypes.node, etiqueta: PropTypes.node }

const DesempenoGestor = () => {
	const navigate = useNavigate()
	const { id_usuario: idTexto } = useParams()
	const [busqueda] = useSearchParams()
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
	const volver = () => navigate(conDias(`/operacion/desempeno?desde=${desde}&hasta=${hasta}`, dias))
	const conVisitas = d ? d.dias.filter((x) => x.visitas > 0) : []
	const suma = (campo) => conVisitas.reduce((s, x) => s + (x[campo] ?? 0), 0)
	const evaluadas = suma('completas') + suma('incompletas')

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
			<>
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' }, gap: 4, mb: 4 }}>
					<Cifra valor={numero(conVisitas.length)} etiqueta="Días con visitas" />
					<Cifra valor={numero(suma('visitas'))} etiqueta="Gestiones" />
					<Cifra valor={pctTexto(evaluadas ? Math.round((suma('completas') / evaluadas) * 1000) / 10 : null)} etiqueta="Visitas completas" />
					<Cifra valor={numero(suma('localizados'))} etiqueta="Predios localizados" />
				</Box>
				<Box sx={{ mb: 4 }}>
					<GraficaBarras
						etiqueta="Gestiones por día"
						categorias={d.dias.map((x) => `${x.fecha.slice(8, 10)}/${x.fecha.slice(5, 7)}`)}
						serie={d.dias.map((x) => x.visitas)}
						nombreSerie="Gestiones"
						alto={220}
						onClic={(k) => navigate(conDias(`/operacion/gestor/${d.id_usuario}?fecha=${d.dias[k].fecha}`, dias))}
					/>
				</Box>
				<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, overflowX: 'auto' }}>
					<Table size="small" aria-label="Días del gestor" sx={{ minWidth: 1000, '& td, & th': { height: 32, py: '6px', px: '12px', fontSize: letra.apoyo } }}>
						<TableHead>
							<TableRow>
								<TableCell>Día</TableCell>
								<TableCell>Entrada – salida</TableCell>
								<TableCell>Primera – última visita</TableCell>
								<TableCell sx={celdaNumero}>Visitas</TableCell>
								<TableCell sx={celdaNumero}>% completas</TableCell>
								<TableCell sx={celdaNumero}>Localizados</TableCell>
								<TableCell sx={celdaNumero}>Entre visitas</TableCell>
								<TableCell>
									<Tooltip title="Distancia y tiempo de la entrada a la primera visita, y de la última visita a la salida"><span>Entrada / salida vs. visitas</span></Tooltip>
								</TableCell>
								<TableCell sx={celdaNumero}>Batería</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{d.dias.map((x) => (
								<TableRow key={x.fecha} hover>
									<TableCell>
										<ButtonBase onClick={() => navigate(conDias(`/operacion/gestor/${d.id_usuario}?fecha=${x.fecha}`, dias))} sx={{ fontSize: letra.apoyo, fontWeight: 500, color: colores.tinta, borderRadius: esquinas.control, '&:hover': { color: colores.marino, textDecoration: 'underline' } }}>
											<Tooltip title={fechaLarga(x.fecha)}>
												<Box component="span" sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{diaCorto(x.fecha)}</Box>
											</Tooltip>
										</ButtonBase>
									</TableCell>
									<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>
										{x.entrada ? hora(x.entrada) : tenue('Sin entrada')}
										{' – '}
										{x.salida ? hora(x.salida) : tenue('sin salida')}
									</TableCell>
									<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>
										{x.primera_visita ? `${hora(x.primera_visita)} – ${hora(x.ultima_visita)}` : tenue('Sin visitas')}
										{x.minutos_entre_primera_ultima !== null && x.minutos_entre_primera_ultima !== undefined && (
											<Box component="span" sx={{ color: colores.texto3 }}> ({duracion(x.minutos_entre_primera_ultima)})</Box>
										)}
									</TableCell>
									<TableCell sx={celdaNumero}>{numero(x.visitas)}</TableCell>
									<TableCell sx={celdaNumero}>
										<Tooltip title={`${numero(x.completas)} completas · ${numero(x.incompletas)} incompletas${x.por_sincronizar ? ` · ${numero(x.por_sincronizar)} esperan fotos` : ''}`}>
											<span>{pctTexto(x.pct_completas)}</span>
										</Tooltip>
									</TableCell>
									<TableCell sx={celdaNumero}>{numero(x.localizados)}</TableCell>
									<TableCell sx={celdaNumero}>
										{x.prom_entre_seg === null ? tenue() : (
											<>
												{tiempoCorto(x.prom_entre_seg)}
												<Box component="span" sx={{ color: x.max_entre_seg > 45 * 60 ? colores.aviso : colores.texto3 }}> · máx. {tiempoCorto(x.max_entre_seg)}</Box>
											</>
										)}
									</TableCell>
									<TableCell sx={{ fontSize: letra.nota, color: colores.texto2, whiteSpace: 'nowrap' }}>
										{x.metros_entrada_primera === null && x.metros_ultima_salida === null ? tenue() : (
											<>
												{x.metros_entrada_primera !== null && <Box component="span" sx={{ display: 'block' }}>Entrada → 1.ª: {distanciaTexto(x.metros_entrada_primera)}{x.minutos_entrada_primera !== null ? `, ${duracion(Math.max(0, x.minutos_entrada_primera))}` : ''}</Box>}
												{x.metros_ultima_salida !== null && <Box component="span" sx={{ display: 'block' }}>Última → salida: {distanciaTexto(x.metros_ultima_salida)}{x.minutos_ultima_salida !== null ? `, ${duracion(Math.max(0, x.minutos_ultima_salida))}` : ''}</Box>}
											</>
										)}
									</TableCell>
									<TableCell sx={{ ...celdaNumero, color: x.bateria_ultima !== null && x.bateria_ultima < 20 ? colores.error : colores.tinta }}>
										{x.bateria_primera === null && x.bateria_ultima === null ? tenue() : `${x.bateria_primera ?? '—'}% → ${x.bateria_ultima ?? '—'}%`}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<ButtonBase onClick={volver} sx={{ color: colores.marino, fontSize: letra.cuerpo, gap: 0.5, mb: 2, borderRadius: esquinas.control, px: 0.5, '&:hover': { bgcolor: colores.banda } }}>
					<ArrowBackIcon sx={{ fontSize: iconos.medio }} /> Desempeño
				</ButtonBase>
				<EncabezadoPagina
					eyebrow="Operación · Desempeño"
					titulo={d?.nombre ?? 'Gestor'}
					descripcion={`Del ${fechaCompleta(desde)} al ${fechaCompleta(hasta)}. Clic en un día para ver sus visitas, ruta y fotos.`}
				/>
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default DesempenoGestor
