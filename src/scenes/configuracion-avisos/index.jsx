// S20-c Configuración › Avisos (/configuracion/avisos): a quién se le preparó o mandó cada aviso de SERO y cómo le fue. Solo se ve el contenido de los
// propios (D13): los de los demás dicen cuántos asuntos llevaban, no cuáles. Permiso avisos_envios.read (Superadmin).
import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import { enviosDeAvisosRequest } from '../../api/avisos'
import { mensajeDeError } from '../../api/usuariosAdmin'
import ContenidoAviso from '../../components/avisos/ContenidoAviso'
import { Tarjeta } from '../../components/piezas'
import { tablaAlFinal } from '../../components/piezas/estilos'
import useMisPermisos from '../../hooks/useMisPermisos'
import TemaSero from '../../tema/TemaSero'
import { colores, estiloPagina, letra } from '../../tema/nombres'
import { diaYHora } from '../mi-cuenta/fechas'
import { ChipEstado, EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'

const MODO = {
	apagado: ['Apagados', 'neutro', 'No se prepara ni se manda nada.'],
	guardar: ['En prueba', 'advertencia', 'Se preparan y se ven aquí, pero no le llegan a nadie.'],
	enviar: ['Encendidos', 'exito', 'Llegan a la campana y a los equipos activados.'],
}
const ENVIO = {
	pendiente: 'por enviar', enviando: 'enviando', entregado: 'enviado', fallido: 'no se pudo', vencido: 'venció antes de salir', omitido: 'no hizo falta', perdido: 'se interrumpió',
}
const mayuscula = (t) => t.replace(/^el /, '').replace(/^./, (c) => c.toUpperCase())
const personas = (n) => (n === 1 ? '1 persona' : `${n} personas`)

const Fila = ({ a }) => {
	const [abierta, setAbierta] = useState(false)
	return (
		<>
			<TableRow sx={{ '& > td': { verticalAlign: 'top', ...(abierta ? { borderBottom: 'none' } : {}) } }}>
				<TableCell>
					<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{a.persona}{a.mio ? ' (tú)' : ''}</Typography>
					<Typography sx={{ fontSize: letra.nota, color: colores.texto2, whiteSpace: 'nowrap' }}>{mayuscula(diaYHora(a.cuando))}</Typography>
				</TableCell>
				<TableCell>
					{a.tipo === 'resumen' ? 'Resumen diario' : 'Al momento'} · {a.asuntos === 1 ? '1 asunto' : `${a.asuntos} asuntos`}
					{a.mio && <Box><Button size="small" aria-expanded={abierta} onClick={() => setAbierta(!abierta)} sx={{ ml: -1 }}>{abierta ? 'Ocultar' : 'Ver qué dice'}</Button></Box>}
				</TableCell>
				<TableCell>
					{a.prueba ? <ChipEstado tipo="neutro">No se mandó: en prueba</ChipEstado> : <ChipEstado tipo={a.leido ? 'exito' : 'info'}>{a.leido ? 'Leído' : 'Sin leer'}</ChipEstado>}
					{a.envios.map((e, i) => <Typography key={i} sx={{ mt: 0.5, fontSize: letra.nota, color: colores.texto2 }}>{e.dispositivo}: {ENVIO[e.estado]}{e.intentos > 1 ? ` (${e.intentos} intentos)` : ''}{e.estado === 'fallido' && e.respuesta ? ` · respuesta ${e.respuesta}` : ''}</Typography>)}
				</TableCell>
			</TableRow>
			{abierta && <TableRow><TableCell colSpan={3} sx={{ pt: 0 }}><Typography sx={{ fontWeight: 500, mb: 1, color: colores.tinta }}>{a.titulo}</Typography><ContenidoAviso a={a} /></TableCell></TableRow>}
		</>
	)
}
Fila.propTypes = { a: PropTypes.object.isRequired }

const ConfiguracionAvisos = () => {
	const { puede, cargando: cargandoPermisos } = useMisPermisos()
	const permitido = puede('avisos_envios', 'read')
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [cargando, setCargando] = useState(false)
	const pedir = useCallback((antes) => {
		setCargando(true)
		setError('')
		enviosDeAvisosRequest(antes)
			.then(({ data }) => setDatos((d) => ({ ...data, avisos: antes ? [...d.avisos, ...data.avisos] : data.avisos })))
			.catch((e) => setError(mensajeDeError(e, 'No se pudo cargar la lista de avisos.')))
			.finally(() => setCargando(false))
	}, [])
	useEffect(() => { if (permitido) pedir() }, [permitido, pedir])
	const [texto, tipo, explica] = MODO[datos?.modo] ?? []
	return (
		<TemaSero>
			<Box sx={{ ...estiloPagina, maxWidth: 1040 }}>
				<EncabezadoPagina titulo="Avisos" descripcion="A quién se le mandó cada aviso de SERO y si llegó. De los demás solo se ve cuántos asuntos llevaba." acciones={permitido && <Button variant="outlined" data-ayuda="avisos-actualizar" onClick={() => pedir()} disabled={cargando}>Actualizar</Button>} />
				{!cargandoPermisos && !permitido ? <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes permiso para esta pantalla" descripcion="Pídele a un administrador el permiso de Avisos enviados." /> : (
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'minmax(0, 1fr)' }}>
						{error && <Alert severity="error" action={<Button size="small" onClick={() => pedir()}>Reintentar</Button>}>{error}</Alert>}
						{datos && (
							<Tarjeta id="av-estado" data-ayuda="avisos-estado" titulo="Cómo están ahora" acciones={<ChipEstado tipo={tipo}>{texto}</ChipEstado>}>
								<Typography>{explica} {datos.modo !== 'apagado' && `Hoy se le preparan a ${personas(datos.reciben)}${datos.piloto !== null ? ', solo las de la lista del piloto' : ''}.`}</Typography>
								<Typography sx={{ mt: 0.5, fontSize: letra.apoyo, color: colores.texto2 }}>
									Notificaciones del navegador: {datos.navegador === 'listo' ? 'disponibles.' : datos.navegador === 'desarrollo' ? 'solo de prueba, porque este servidor no está marcado como producción (NODE_ENV).' : 'faltan sus claves en el servidor.'}
								</Typography>
							</Tarjeta>
						)}
						<Tarjeta id="av-lista" data-ayuda="avisos-lista" titulo="Últimos avisos" descripcion="Se conservan 30 días.">
							{!datos ? !error && <EsqueletoTabla columnas={3} filas={6} dentro /> : !datos.avisos.length
								? <EstadoPantalla dentro icono={NotificationsNoneIcon} titulo="Aún no hay avisos" descripcion={datos.modo === 'apagado' ? 'Aparecerán aquí cuando se enciendan en el servidor.' : 'El resumen se prepara a la hora que eligió cada persona, solo si tiene algo por resolver.'} />
								: (
									<Box sx={{ ...tablaAlFinal, mb: datos.siguiente ? 2 : tablaAlFinal.mb }}>
										<Table size="small" aria-labelledby="av-lista" sx={{ minWidth: 560 }}>
											<TableHead><TableRow><TableCell>Persona</TableCell><TableCell>Aviso</TableCell><TableCell>Cómo le fue</TableCell></TableRow></TableHead>
											<TableBody>{datos.avisos.map((a) => <Fila key={a.id} a={a} />)}</TableBody>
										</Table>
									</Box>
								)}
							{datos?.siguiente && <Button onClick={() => pedir(datos.siguiente)} disabled={cargando}>{cargando ? 'Cargando…' : 'Ver más'}</Button>}
						</Tarjeta>
					</Box>
				)}
			</Box>
		</TemaSero>
	)
}
export default ConfiguracionAvisos
