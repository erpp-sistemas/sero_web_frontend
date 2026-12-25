// S08: visitas incompletas o que esperan fotos, sin salir del tablero: por gestor › sus días › las visitas de un día y qué le falta a cada una.
// Desde Gente se abre directo en los días de la persona. que = incompletas | esperan | gestor. El detalle completo sigue en Operación.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import { tableroDiasGestorRequest, tableroVisitasDiaRequest, tableroVisitasPorGestorRequest } from '../../../api/tableroGerente'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { colores, letra } from '../../../tema/nombres'
import { celda, fecha, nombrePeriodo, numero, pct, plural, tnum } from './comun'
import PanelLateral from './PanelLateral'
import { Accion, Pill } from './piezas'
import EnlaceFicha from '../../../components/cuenta/EnlaceFicha'

const QUE = {
	incompletas: { titulo: 'Visitas incompletas', campo: 'incompletas', estado: 'incompleta', columna: 'Incompletas', chip: 'Incompletas' },
	esperan: { titulo: 'Visitas que esperan sus fotos', campo: 'por_sincronizar', estado: 'por_sincronizar', columna: 'Esperan fotos', chip: 'Esperan fotos' },
}
const ESTADO = { completa: 'Completa', incompleta: 'Incompleta', por_sincronizar: 'Espera sus fotos' }
const tabla = { '& td, & th': { fontSize: letra.apoyo, px: '8px', verticalAlign: 'top' } }

// Lo que pide cada nivel; al regresar un nivel sale de inmediato lo ya leído.
const useDatos = (clave, activo, pedir) => {
	const leidos = useRef(new Map())
	const [estado, setEstado] = useState({})
	const [intento, setIntento] = useState(0)
	useEffect(() => {
		if (!activo || leidos.current.has(clave)) return undefined
		let vivo = true
		pedir()
			.then(({ data }) => { leidos.current.set(clave, data); if (vivo) setEstado({ clave }) })
			.catch((e) => { if (vivo) setEstado({ clave, error: mensajeDeError(e, 'No se pudo cargar.') }) })
		return () => { vivo = false }
	}, [clave, activo, intento]) // eslint-disable-line react-hooks/exhaustive-deps
	return { data: leidos.current.get(clave) ?? null, error: estado.clave === clave ? estado.error : null, reintentar: () => { setEstado({}); setIntento((i) => i + 1) } }
}

const PorGestor = ({ d, q, abrir }) => {
	const lista = d.gestores.filter((g) => g[q.campo] > 0).sort((a, b) => b[q.campo] - a[q.campo] || a.nombre.localeCompare(b.nombre, 'es'))
	if (!lista.length) return <Typography sx={{ color: colores.texto2 }}>Ninguna en el periodo.</Typography>
	const incompletas = q.campo === 'incompletas'
	return (
		<Table size="small" aria-label={`${q.titulo} por gestor`} sx={tabla}>
			<TableHead><TableRow><TableCell>Gestor</TableCell><TableCell sx={celda}>{q.columna}</TableCell>{incompletas && <TableCell>Qué les falta</TableCell>}<TableCell sx={celda}>{incompletas ? 'Completas' : 'Visitas'}</TableCell></TableRow></TableHead>
			<TableBody>
				{lista.map((g) => (
					<TableRow key={g.id_usuario} hover>
						<TableCell><Accion onClick={() => abrir(g.id_usuario)} sx={{ minHeight: 24 }}>{g.nombre}</Accion></TableCell>
						<TableCell sx={{ ...celda, fontWeight: 500 }}>{numero(g[q.campo])}</TableCell>
						{incompletas && <TableCell sx={{ color: colores.texto2, ...tnum }}>{[[g.sin_evidencia, 'sin evidencia'], [g.sin_fachada, 'sin fachada'], [g.sin_ubicacion, 'sin ubicación']].filter(([n]) => n > 0).map(([n, t]) => `${numero(n)} ${t}`).join(' · ')}</TableCell>}
						<TableCell sx={celda}>{incompletas ? pct(g.pct_completas) : numero(g.visitas)}</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	)
}
PorGestor.propTypes = { d: PropTypes.object.isRequired, q: PropTypes.object.isRequired, abrir: PropTypes.func.isRequired }

const Dias = ({ d, q, todos, onTodos, abrir }) => {
	const con = q ? d.dias.filter((x) => x[q.campo] > 0) : d.dias
	const lista = todos ? d.dias : con
	return (
		<>
			{q && (
				<Box role="group" aria-label="Qué días" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
					<Pill activo={!todos} onClick={() => onTodos(false)}>Con {q.columna.toLowerCase()} · {numero(con.length)}</Pill>
					<Pill activo={todos} onClick={() => onTodos(true)}>Todos sus días · {numero(d.dias.length)}</Pill>
				</Box>
			)}
			{lista.length === 0 ? <Typography sx={{ color: colores.texto2 }}>{d.dias.length ? 'Ningún día con esto.' : 'Sin visitas en el periodo.'}</Typography> : (
				<TableContainer sx={{ bgcolor: 'transparent' }}><Table size="small" aria-label="Días" sx={tabla}>
					<TableHead><TableRow><TableCell>Día</TableCell><TableCell sx={celda}>Visitas</TableCell><TableCell sx={celda}>Completas</TableCell><TableCell sx={celda}>Incompletas</TableCell><TableCell sx={celda}>Esperan fotos</TableCell></TableRow></TableHead>
					<TableBody>
						{lista.map((x) => (
							<TableRow key={x.fecha} hover>
								<TableCell>
									<Accion onClick={() => abrir(x.fecha)} sx={{ minHeight: 24 }} aria-label={`Ver las visitas del ${fecha(x.fecha)}`}>{fecha(x.fecha)}</Accion>
									<Typography sx={{ fontSize: letra.nota, color: colores.texto3, ...tnum }}>{x.primera} a {x.ultima}{x.huecos > 0 && ` · ${plural(x.huecos, 'vez', 'veces')} más de 45 min sin registrar`}</Typography>
								</TableCell>
								<TableCell sx={celda}>{numero(x.visitas)}</TableCell>
								<TableCell sx={celda}>{numero(x.completas)}</TableCell>
								<TableCell sx={{ ...celda, color: x.incompletas ? colores.error : colores.texto3 }}>{numero(x.incompletas)}</TableCell>
								<TableCell sx={{ ...celda, color: x.por_sincronizar ? colores.tinta : colores.texto3 }}>{numero(x.por_sincronizar)}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table></TableContainer>
			)}
		</>
	)
}
Dias.propTypes = { d: PropTypes.object.isRequired, q: PropTypes.object, todos: PropTypes.bool, onTodos: PropTypes.func.isRequired, abrir: PropTypes.func.isRequired }

const Dia = ({ d, q, todos, onTodos }) => {
	const con = q ? d.visitas.filter((v) => v.estado === q.estado) : d.visitas
	const lista = todos ? d.visitas : con
	return (
		<>
			{q && (
				<Box role="group" aria-label="Qué visitas" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
					<Pill activo={!todos} onClick={() => onTodos(false)}>{q.chip} · {numero(con.length)}</Pill>
					<Pill activo={todos} onClick={() => onTodos(true)}>Todas · {numero(d.visitas.length)}</Pill>
				</Box>
			)}
			{lista.length === 0 ? <Typography sx={{ color: colores.texto2 }}>Ninguna.</Typography> : (
				<Table size="small" aria-label="Visitas" sx={tabla}>
					<TableHead><TableRow><TableCell sx={{ width: 64 }}>Hora</TableCell><TableCell>Cuenta</TableCell><TableCell>Cómo quedó</TableCell></TableRow></TableHead>
					<TableBody>
						{lista.map((v, i) => (
							<TableRow key={`${v.hora}-${v.cuenta}-${i}`}>
								<TableCell sx={tnum}>{v.hora}</TableCell>
								<TableCell sx={{ overflowWrap: 'anywhere' }}>
									<Box component="span" sx={{ fontWeight: 500, color: colores.tinta, ...tnum }}>{v.cuenta}</Box>
									<EnlaceFicha cuenta={v.cuenta} sx={{ ml: 1 }} />
									<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{[v.estatus, v.tarea].filter(Boolean).join(' · ')}</Typography>
								</TableCell>
								<TableCell>
									<Box component="span" sx={{ color: v.estado === 'incompleta' ? colores.error : colores.tinta }}>{ESTADO[v.estado] ?? v.estado}</Box>
									{v.falta.length > 0 && <Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>Falta: {v.falta.join(' y ')}</Typography>}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			)}
		</>
	)
}
Dia.propTypes = { d: PropTypes.object.isRequired, q: PropTypes.object, todos: PropTypes.bool, onTodos: PropTypes.func.isRequired }

const PanelVisitas = ({ que, idGestor, dia, todos, ctx, clave, periodo, onCambiar, onCerrar, enlaces }) => {
	const q = QUE[que] ?? null
	const contenido = useRef(null)
	const nivel = dia ? 'dia' : idGestor ? 'gestor' : 'lista'
	const porGestor = useDatos(`${clave}|lista`, nivel === 'lista', () => tableroVisitasPorGestorRequest(ctx))
	const dias = useDatos(`${clave}|${idGestor}`, Boolean(idGestor), () => tableroDiasGestorRequest(ctx, idGestor))
	const delDia = useDatos(`${clave}|${idGestor}|${dia}`, Boolean(dia), () => tableroVisitasDiaRequest(ctx, idGestor, dia))
	useEffect(() => { if (contenido.current) contenido.current.scrollTop = 0 }, [nivel, idGestor, dia])

	const parte = { lista: porGestor, gestor: dias, dia: delDia }[nivel]
	const nombre = dias.data?.nombre ?? porGestor.data?.gestores.find((g) => g.id_usuario === idGestor)?.nombre ?? 'Gestor'
	const deQuePeriodo = periodo ? nombrePeriodo(periodo) : ''
	const suma = q && porGestor.data ? porGestor.data.gestores.reduce((s, g) => s + g[q.campo], 0) : null
	const conCuantos = q && porGestor.data ? porGestor.data.gestores.filter((g) => g[q.campo] > 0).length : 0
	const encabezado = {
		lista: { titulo: q?.titulo ?? 'Visitas', subtitulo: porGestor.data ? `${numero(suma)} de ${plural(conCuantos, 'gestor', 'gestores')} · ${deQuePeriodo}` : deQuePeriodo },
		gestor: { titulo: nombre, subtitulo: q ? `${q.titulo} · ${deQuePeriodo}` : deQuePeriodo, atras: q ? { texto: 'Todos los gestores', hacer: () => onCambiar({ gestor: '', dia: '', todos: '' }) } : null },
		dia: { titulo: `${nombre}, ${fecha(dia)}`, subtitulo: delDia.data ? plural(delDia.data.visitas.length, 'visita', 'visitas') : '', atras: { texto: 'Sus días', hacer: () => onCambiar({ dia: '', todos: '' }) } },
	}[nivel]
	const proceso = (nivel === 'dia' && delDia.data?.id_proceso) || dias.data?.id_proceso
	return (
		<PanelLateral titulo={encabezado.titulo} subtitulo={encabezado.subtitulo} atras={encabezado.atras} onCerrar={onCerrar} contenido={contenido}>
			{parte.error ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={parte.reintentar}>Reintentar</Button>}>{parte.error}</Alert>
				: !parte.data ? <Box aria-busy="true" aria-label="Cargando">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={40} />)}</Box>
					: nivel === 'lista' ? <PorGestor d={parte.data} q={q ?? QUE.incompletas} abrir={(id) => onCambiar({ gestor: String(id), dia: '', todos: '' })} />
						: nivel === 'gestor' ? <Dias d={parte.data} q={q} todos={todos} onTodos={(v) => onCambiar({ todos: v ? '1' : '' })} abrir={(f) => onCambiar({ dia: f, todos: '' })} />
							: <Dia d={parte.data} q={q} todos={todos} onTodos={(v) => onCambiar({ todos: v ? '1' : '' })} />}
			{parte.data && (
				<Box sx={{ mt: 2 }}>
					{nivel === 'lista' && que === 'esperan' && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>El gestor todavía no las sube desde su teléfono. No cuentan como incompletas hasta el día siguiente.</Typography>}
					{nivel === 'dia' && enlaces.dia && <Accion onClick={() => enlaces.dia({ id_usuario: idGestor, id_proceso: proceso }, dia)} sx={{ mx: 0 }}>Ver fotos, mapa y corregir en Operación ›</Accion>}
					{nivel === 'gestor' && enlaces.gestor && <Accion onClick={() => enlaces.gestor({ id_usuario: idGestor, id_proceso: proceso })} sx={{ mx: 0 }}>Ver su desempeño completo ›</Accion>}
					{nivel === 'lista' && que === 'incompletas' && enlaces.desempeno && <Accion onClick={() => enlaces.desempeno('incompletas')} sx={{ mx: 0 }}>Abrir en Desempeño ›</Accion>}
					{nivel === 'lista' && que === 'esperan' && enlaces.hoyEnCampo && <Accion onClick={() => enlaces.hoyEnCampo()} sx={{ mx: 0 }}>Abrir Hoy en campo ›</Accion>}
				</Box>
			)}
		</PanelLateral>
	)
}
PanelVisitas.propTypes = {
	que: PropTypes.string.isRequired, idGestor: PropTypes.number, dia: PropTypes.string, todos: PropTypes.bool, ctx: PropTypes.object.isRequired, clave: PropTypes.string.isRequired, periodo: PropTypes.object,
	onCambiar: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired, enlaces: PropTypes.object.isRequired,
}

export default PanelVisitas
