// S22-b Asistencia (beta) › Incidencias: qué falta aclarar, de quién y de qué día (docs/sprints/S22-claridad-plan.md, 3.5). El servidor las calcula al momento con lo
// registrado y lo corregido; aquí se justifican o se registra la corrección en nombre de la persona. Una fila por persona y día.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, MenuItem, OutlinedInput, Select, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import { Pill, Tarjeta } from '../../../components/piezas'
import { compacta, fijaIzquierda, fijaIzquierdaEncabezado, filaSolida, tablaAlFinal } from '../../../components/piezas/estilos'
import { altos, colores, letra } from '../../../tema/nombres'
import useMisPermisos from '../../../hooks/useMisPermisos'
import { asistenciaDiaRequest, incidenciasRequest, pedirCorreccionRequest } from '../../../api/asistencia'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { Accion } from '../../tableros/gerente/piezas'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../../usuarios/componentes/comunes'
import { estiloInput } from '../../usuarios/componentes/utilidades'
import { DialogoDeshacerJustificacion, DialogoJustificar } from './DialogoJustificar'
import DialogoPedir from './DialogoPedir'
import PanelDia from './PanelDia'
import { excelIncidencias } from './excelIncidencias'
import { hacerPaso } from './pasos'
import { ESTADO_INCIDENCIA, diaTexto, numero, tnum } from './utilidades'

const ESTADOS = [
	{ clave: '', texto: 'Por revisar', si: (x) => x.estado === 'por_revisar', explica: 'Todavía nadie las aclara. Pregunta, y justifica o corrige.' },
	{ clave: 'en_aviso', texto: 'En un aviso del día', si: (x) => x.estado === 'en_aviso', explica: 'Le pasó a casi todo el equipo el mismo día: es un solo aviso, no una falta de cada persona.' },
	{ clave: 'en_correccion', texto: 'Con corrección por aprobar', si: (x) => x.estado === 'en_correccion', explica: 'Ya se pidió la corrección. Al aprobarla desaparecen solas.' },
	{ clave: 'justificada', texto: 'Justificadas', si: (x) => x.estado === 'justificada', explica: 'Alguien explicó por qué. Se pueden deshacer.' },
	{ clave: 'todas', texto: 'Todas', si: () => true, explica: 'Todas las del periodo.' },
]
const sinAcentos = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const PAGINA = 50
const soloAncha = { display: { xs: 'none', sm: 'table-cell' } } // en el teléfono, lo que se puede hacer va debajo de lo que falta

const Incidencias = ({ periodo, busqueda, onCambiar, onCorreccion }) => {
	const { puede } = useMisPermisos()
	const clave = `${periodo.desde}|${periodo.hasta}`
	const vigente = useRef(clave)
	vigente.current = clave
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [aviso, setAviso] = useState('')
	const [falla, setFalla] = useState('')
	const [buscar, setBuscar] = useState('')
	const [dialogo, setDialogo] = useState(null)
	const [dia, setDia] = useState(null)
	const [version, setVersion] = useState(0)
	const [bajando, setBajando] = useState(false)
	const [ver, setVer] = useState(PAGINA)
	const estado = ESTADOS.find((e) => e.clave === (busqueda.get('estado') || '')) ?? ESTADOS[0]
	const tipo = busqueda.get('tipo') || ''
	const plaza = busqueda.get('plaza') || ''
	const persona = Number(busqueda.get('persona')) || null

	const cargar = useCallback(async () => {
		setError('')
		try {
			const { data } = await incidenciasRequest({ desde: periodo.desde, hasta: periodo.hasta })
			if (vigente.current === clave) setDatos({ clave, data })
		} catch (e) {
			if (vigente.current === clave) setError(mensajeDeError(e, 'No se pudieron calcular las incidencias.'))
		}
	}, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => { cargar() }, [cargar])
	useEffect(() => setVer(PAGINA), [clave, estado, tipo, plaza, persona, buscar])

	const d = datos?.clave === clave ? datos.data : null
	const base = useMemo(() => {
		const t = sinAcentos(buscar.trim())
		return (d?.incidencias ?? []).filter((x) => (!t || sinAcentos(x.nombre).includes(t)) && (!persona || x.id_usuario === persona) && (!tipo || x.tipo === tipo) && (!plaza || x.plazas.includes(plaza)))
	}, [d, buscar, persona, tipo, plaza])
	const filas = useMemo(() => {
		const m = new Map()
		for (const x of base.filter(estado.si)) {
			const k = `${x.id_usuario}|${x.fecha}`
			m.set(k, { ...(m.get(k) ?? { clave: k, id: x.id_usuario, nombre: x.nombre, plazas: x.plazas, fecha: x.fecha, propia: x.propia, lista: [] }), lista: [...(m.get(k)?.lista ?? []), x] })
		}
		return [...m.values()]
	}, [base, estado])
	const plazas = [...new Set((d?.incidencias ?? []).flatMap((x) => x.plazas))].sort((a, b) => a.localeCompare(b, 'es'))
	const nombrePersona = persona ? d?.incidencias.find((x) => x.id_usuario === persona)?.nombre : null

	const listo = async (texto) => { setDialogo(null); setAviso(texto); setVersion((v) => v + 1); await cargar() }
	const corregir = async (f) => {
		setFalla('')
		try {
			const { data } = await asistenciaDiaRequest(f.id, f.fecha)
			setDialogo({ que: 'corregir', f, d: data })
		} catch (e) {
			setFalla(mensajeDeError(e, 'No se pudo abrir ese día.'))
		}
	}
	const bajar = async () => {
		setBajando(true)
		setFalla('')
		try {
			await excelIncidencias(base.filter(estado.si), periodo)
		} catch {
			setFalla('No se pudo hacer el archivo. Intenta de nuevo.')
		} finally {
			setBajando(false)
		}
	}
	const deLaPersona = (f) => (d?.incidencias ?? []).filter((x) => x.id_usuario === f.id && x.fecha === f.fecha && x.estado !== 'justificada')
	const delAviso = (a) => d.incidencias.filter((x) => x.estado === 'en_aviso' && x.fecha === a.fecha && x.tipo === a.tipo && x.plazas.includes(a.plaza) && !x.propia).map((x) => ({ id: x.id_usuario, nombre: x.nombre }))
	const otrasDelLote = (x) => (x.justificacion.lote ? new Set(d.incidencias.filter((y) => y.justificacion?.lote === x.justificacion.lote && y.id_usuario !== x.id_usuario).map((y) => y.id_usuario)).size : 0)
	const puedeJustificar = puede('asistencia_incidencia', 'update')

	if (error) return <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar" descripcion={error} accion={<Button variant="outlined" onClick={cargar}>Reintentar</Button>} />
	if (d?.checar.obligatorio === 'nada') {
		return <EstadoPantalla icono={EventBusyOutlinedIcon} titulo="No hay incidencias" descripcion={`${d.checar.texto} La fecha desde la que es obligatorio se captura en Configuración › Plazas y servicios.`} />
	}
	const acciones = (f) => {
		const justificadas = f.lista.filter((x) => x.justificacion)
		const abiertas = f.lista.some((x) => !x.justificacion)
		const enEspera = f.lista.some((x) => x.estado === 'en_correccion')
		return (
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
				{f.propia && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Es tuya: la revisa otra persona.</Typography>}
				{!f.propia && abiertas && puedeJustificar && <Accion onClick={() => setDialogo({ que: 'justificar', fecha: f.fecha, gente: [{ id: f.id, nombre: f.nombre }], incidencias: deLaPersona(f) })} aria-label={`Justificar: ${f.nombre}, ${diaTexto(f.fecha)}`}>Justificar…</Accion>}
				{!f.propia && abiertas && !enEspera && puede('asistencia_correccion', 'create') && <Accion onClick={() => corregir(f)} aria-label={`Corregir: ${f.nombre}, ${diaTexto(f.fecha)}`}>Corregir…</Accion>}
				{!f.propia && justificadas.length > 0 && puedeJustificar && <Accion onClick={() => setDialogo({ que: 'deshacer', f, x: justificadas[0], otras: otrasDelLote(justificadas[0]) })} aria-label={`Deshacer: ${f.nombre}, ${diaTexto(f.fecha)}`}>Deshacer</Accion>}
				<Accion onClick={() => setDia(f)} aria-label={`Ver el día: ${f.nombre}, ${diaTexto(f.fecha)}`}>Ver el día</Accion>
			</Box>
		)
	}
	return (
		<>
			{aviso && <Alert severity="success" role="status" sx={{ mb: 2 }} onClose={() => setAviso('')}>{aviso}</Alert>}
			{falla && <Alert severity="error" role="alert" sx={{ mb: 2 }} onClose={() => setFalla('')}>{falla}</Alert>}
			{d?.avisos.map((a) => (
				<Alert key={`${a.fecha}-${a.id_plaza}-${a.clase}`} severity="warning" sx={{ mb: 2, '& .MuiAlert-message': { width: '100%' } }}>
					<Typography sx={{ fontSize: letra.cuerpo }}>{plazas.length > 1 ? `${a.plaza}: ` : ''}{a.texto}</Typography>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 0.5 }}>
						{puedeJustificar && delAviso(a).length > 0 && <Accion onClick={() => setDialogo({ que: 'justificar', fecha: a.fecha, gente: delAviso(a), tipo: a.tipo, incidencias: delAviso(a).length === 1 ? deLaPersona({ id: delAviso(a)[0].id, fecha: a.fecha }) : [] })}>Justificar a todos…</Accion>}
						{estado.clave !== 'en_aviso' && <Accion onClick={() => onCambiar({ estado: 'en_aviso' })}>Ver quiénes</Accion>}
					</Box>
				</Alert>
			))}
			{d?.plazas_sin_leer.length > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2 }}>No se leyeron las visitas de {d.plazas_sin_leer.join(', ')}: de quien también trabaja ahí no se dice si hizo visitas.</Typography>}
			<Tarjeta id="incidencias" titulo="Incidencias" descripcion={`Lo que falta aclarar, un renglón por persona y día. Lo que se corrige o llega tarde se quita solo.${d?.checar.texto ? ` ${d.checar.texto}` : ''}`}
				acciones={puede('asistencia_beta', 'export') ? <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={bajar} disabled={!filas.length || bajando}>{bajando ? 'Preparando…' : 'Excel'}</Button> : undefined}>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
					<OutlinedInput type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar persona" inputProps={{ 'aria-label': 'Buscar persona' }} sx={{ ...estiloInput, width: { xs: '100%', sm: 220 } }} />
					<Select size="small" value={d ? tipo : ''} onChange={(e) => onCambiar({ tipo: e.target.value })} displayEmpty inputProps={{ 'aria-label': 'Tipo' }} sx={{ height: altos.control, minWidth: 190 }}>
						<MenuItem value="">Todos los tipos</MenuItem>
						{Object.entries(d?.tipos ?? {}).map(([k, t]) => <MenuItem key={k} value={k}>{t}</MenuItem>)}
					</Select>
					{plazas.length > 1 && (
						<Select size="small" value={plazas.includes(plaza) ? plaza : ''} onChange={(e) => onCambiar({ plaza: e.target.value })} displayEmpty inputProps={{ 'aria-label': 'Plaza' }} sx={{ height: altos.control, minWidth: 150 }}>
							<MenuItem value="">Todas las plazas</MenuItem>
							{plazas.map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
						</Select>
					)}
				</Box>
				{persona && <Typography sx={{ mb: 1.5, color: colores.tinta }}>Solo de {nombrePersona ?? 'una persona'}. <Accion onClick={() => onCambiar({ persona: '' })} sx={{ mx: 0 }}>Ver a todas</Accion></Typography>}
				<Box role="group" aria-label="Qué incidencias ver" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
					{ESTADOS.map((e) => <Pill key={e.clave} texto={e.texto} conteo={d ? numero(base.filter(e.si).length) : undefined} activo={e === estado} onClick={() => onCambiar({ estado: e.clave })} />)}
				</Box>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, my: 1 }}>{estado.explica}{tipo && d ? ` ${d.tipos[tipo]}: ${d.explica[tipo]}` : ''}</Typography>
				{!d ? <EsqueletoTabla dentro columnas={4} /> : filas.length === 0 ? <EstadoPantalla dentro icono={CheckCircleOutlineIcon} titulo={buscar || tipo || plaza || persona ? 'Nada con esos filtros' : estado.clave === '' ? 'Nada por revisar en este periodo' : 'No hay ninguna en este periodo'} descripcion={buscar || tipo || plaza || persona ? 'Quita algún filtro o cambia el periodo.' : ''} /> : (
					<TableContainer sx={{ ...tablaAlFinal, ...compacta }}>
						<Table size="small" aria-label="Incidencias" sx={{ minWidth: { xs: 0, sm: 640, lg: 860 }, ...tnum }}>
							<TableHead>
								<TableRow><TableCell sx={fijaIzquierdaEncabezado}>Persona y día</TableCell><TableCell>Qué falta aclarar</TableCell><TableCell sx={soloAncha}>Qué hacer</TableCell></TableRow>
							</TableHead>
							<TableBody>
								{filas.slice(0, ver).map((f) => (
									<TableRow key={f.clave} hover sx={{ ...filaSolida, verticalAlign: 'top' }}>
										<TableCell sx={{ ...fijaIzquierda, maxWidth: { xs: 120, sm: 260 } }}>
											<Box sx={{ color: colores.tinta, fontWeight: 500 }}>{f.nombre}</Box>
											<Box sx={{ fontSize: letra.nota, color: colores.texto2 }}>{diaTexto(f.fecha)}</Box>
											{plazas.length > 1 && <Box sx={{ fontSize: letra.nota, color: colores.texto2 }}>{f.plazas.join(', ')}</Box>}
										</TableCell>
										<TableCell sx={{ whiteSpace: 'normal' }}>
											{f.lista.map((x) => (
												<Box key={x.tipo} sx={{ '& + &': { mt: 1 } }}>
													<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
														<Box component="span" sx={{ color: colores.tinta, fontWeight: 500 }}>{x.titulo}</Box>
														{x.estado !== 'por_revisar' && <ChipEstado tipo={ESTADO_INCIDENCIA[x.estado].tipo}>{ESTADO_INCIDENCIA[x.estado].texto}</ChipEstado>}
													</Box>
													<Box sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{x.detalle}</Box>
													{x.justificacion && <Box sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{x.justificacion.razon_texto} ({x.justificacion.de.toLowerCase()}), {x.justificacion.quien}: &quot;{x.justificacion.comentario}&quot;</Box>}
												</Box>
											))}
											<Box sx={{ display: { sm: 'none' }, mt: 0.5 }}>{acciones(f)}</Box>
										</TableCell>
										<TableCell sx={{ ...soloAncha, minWidth: 190 }}>{acciones(f)}</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				)}
				{filas.length > ver && <Button sx={{ mt: 1 }} onClick={() => setVer((v) => v + PAGINA)}>Ver más ({numero(filas.length - ver)})</Button>}
			</Tarjeta>
			{dia && (
				<PanelDia key={`${dia.clave}-${version}`} fecha={dia.fecha} persona={dia.nombre} idPersona={dia.id} pedirDatos={(fecha) => asistenciaDiaRequest(dia.id, fecha)} onCerrar={() => setDia(null)} onCambio={cargar}
					hacer={async (...a) => { await hacerPaso(...a); await cargar(); onCorreccion() }} onPedir={!dia.propia && puede('asistencia_correccion', 'create') ? (x, datosDia) => setDialogo({ que: 'corregir', f: dia, d: datosDia }) : null} />
			)}
			{dialogo?.que === 'justificar' && <DialogoJustificar {...dialogo} onCerrar={() => setDialogo(null)} onListo={listo} />}
			{dialogo?.que === 'deshacer' && <DialogoDeshacerJustificacion justificacion={dialogo.x.justificacion} nombre={dialogo.f.nombre} fecha={dialogo.f.fecha} otras={dialogo.otras} onCerrar={() => setDialogo(null)} onListo={listo} />}
			{dialogo?.que === 'corregir' && (
				<DialogoPedir porOtro dia={dialogo.d.dia} persona={dialogo.f.nombre} plazoDias={dialogo.d.plazo_dias} quienDecide={dialogo.d.quien_decide} onCerrar={() => setDialogo(null)}
					enviar={async (x) => { const { data } = await pedirCorreccionRequest({ id_usuario: dialogo.f.id, ...x }); await listo(`Corrección pedida para ${dialogo.f.nombre}. ${data.espera}.`); onCorreccion() }} />
			)}
		</>
	)
}
Incidencias.propTypes = { periodo: PropTypes.object.isRequired, busqueda: PropTypes.object.isRequired, onCambiar: PropTypes.func.isRequired, onCorreccion: PropTypes.func.isRequired }
export default Incidencias
