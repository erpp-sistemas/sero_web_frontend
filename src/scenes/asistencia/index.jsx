// S14-a1 Asistencia (beta), en paralelo a Reportes › Asistencia. Plan: docs/sprints/S14-asistencia-beta-plan.md.
// RH ve a todas las personas; un encargado, a su equipo (lo decide el servidor). El periodo, la vista y los filtros viven en la dirección.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Link, MenuItem, OutlinedInput, Select, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import TemaSero from '../../tema/TemaSero'
import { altos, colores, estiloPagina, letra } from '../../tema/nombres'
import { Cifra, Pill, SelectorVista, Tarjeta } from '../../components/piezas'
import { compacta, fijaIzquierda, fijaIzquierdaEncabezado, filaSolida, tablaAlFinal } from '../../components/piezas/estilos'
import useMisPermisos from '../../hooks/useMisPermisos'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { asistenciaListaRequest } from '../../api/asistencia'
import { EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { estiloInput, textoVigencia } from '../usuarios/componentes/utilidades'
import CambiosFuera from './componentes/CambiosFuera'
import Incidencias from './componentes/Incidencias'
import Periodo from './componentes/Periodo'
import PorAprobar from './componentes/PorAprobar'
import Reporte from './componentes/Reporte'
import { enLosQueDebia, horas, numero, periodoDe, tnum } from './componentes/utilidades'

const LISTAS = [
	{ clave: '', texto: 'Todas', si: () => true, explica: 'Personas activas y quien tenga registro en el periodo. Solo cuentas de tipo Persona.' },
	{ clave: 'sin_salida', texto: 'Sin entrada o salida', si: (p) => p.sin_salida > 0, explica: 'Tienen al menos un día al que le falta la entrada o la salida. Esos días no suman horas.' },
	{ clave: 'sin_registro', texto: 'Sin registro', si: (p) => p.sin_registro > 0, explica: 'Tienen al menos un día sin nada registrado que no es feriado ni descanso.' },
	{ clave: 'revisar', texto: 'Por revisar', si: (p) => p.revisar > 0, explica: 'Tienen horas que no cuadran: la salida es antes de la entrada, pasaron más de 16 horas o la entrada es de otro día.' },
	{ clave: 'corregidos', texto: 'Con correcciones', si: (p) => p.corregidos > 0, explica: 'Tienen al menos un día con una corrección aprobada.' },
]
const unicos = (l) => [...new Set(l.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))
const sinAcentos = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Con menos de 1200 px no cabe esa columna: va como texto debajo del nombre.
const soloAncha = { display: { xs: 'none', lg: 'table-cell' } }

const Asistencia = () => {
	const [busqueda, setBusqueda] = useSearchParams()
	const { puede, cargando: cargandoPermisos, error: errorPermisos, recargar } = useMisPermisos()
	const puedeVer = puede('asistencia_beta', 'read')
	const periodo = periodoDe(busqueda, 'quincena')
	const clave = `${periodo.desde}|${periodo.hasta}`
	const vigente = useRef(clave)
	vigente.current = clave
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [buscar, setBuscar] = useState('')
	const f = { vista: busqueda.get('vista') || 'personas', lista: busqueda.get('lista') || '', plaza: busqueda.get('plaza') || '', area: busqueda.get('area') || '', jefe: busqueda.get('encargado') || '' }
	const cambiar = (cambios) => {
		const p = new URLSearchParams(busqueda)
		for (const [k, v] of Object.entries(cambios)) if (v) p.set(k, v); else p.delete(k)
		setBusqueda(p, { replace: true })
	}

	const cargar = useCallback(async () => {
		setError('')
		try {
			const { data } = await asistenciaListaRequest(periodo)
			if (vigente.current === clave) setDatos({ clave, data })
		} catch (e) {
			if (vigente.current === clave) setError(mensajeDeError(e, 'No se pudo cargar la asistencia.'))
		}
	}, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => { if (puedeVer) cargar() }, [puedeVer, cargar])

	const d = datos?.clave === clave ? datos.data : null
	const avisos = datos?.data.avisos
	const base = useMemo(() => {
		const t = sinAcentos(buscar.trim())
		return (d?.personas ?? []).filter((p) => (!t || sinAcentos(p.nombre).includes(t)) && (!f.plaza || p.plazas.includes(f.plaza)) && (!f.area || p.area === f.area) && (!f.jefe || (f.jefe === 'sin' ? !p.jefe : p.jefe === f.jefe)))
	}, [d, buscar, f.plaza, f.area, f.jefe])
	const lista = LISTAS.find((l) => l.clave === f.lista) ?? LISTAS[0]
	const visibles = base.filter(lista.si)
	const conPeriodo = `desde=${periodo.desde}&hasta=${periodo.hasta}`
	// S07-g: las cuentas de prueba o sistema no cuentan; se ven aparte.
	const ocultas = d?.ocultas ?? []
	const verOcultas = busqueda.get('ocultas') === '1'

	const vistas = [
		{ clave: 'personas', texto: 'Personas' }, ...(puede('asistencia_incidencia', 'read') ? [{ clave: 'incidencias', texto: 'Incidencias' }] : []), { clave: 'aprobar', texto: `Por aprobar${avisos ? ` (${avisos.por_decidir + avisos.esperan_a_otros + avisos.mias})` : ''}` },
		...(puede('asistencia_beta', 'export') ? [{ clave: 'reporte', texto: 'Reporte' }] : []), ...(puede('asistencia_todas', 'read') ? [{ clave: 'cambios', texto: 'Cambios fuera del sistema' }] : []),
	].map((v) => ({ ...v, onClick: () => cambiar({ vista: v.clave === 'personas' ? '' : v.clave }) }))
	const vista = vistas.some((v) => v.clave === f.vista) ? f.vista : 'personas'

	const filtro = (k, etiqueta, valor, opciones, todas) => (
		<Select size="small" value={!d || valor === '' || opciones.some(([v]) => v === valor) ? valor : ''} onChange={(e) => cambiar({ [k]: e.target.value })} displayEmpty inputProps={{ 'aria-label': etiqueta }} sx={{ height: altos.control, minWidth: 150, maxWidth: 240 }}>
			<MenuItem value="">{todas}</MenuItem>
			{valor && !opciones.some(([v]) => v === valor) && <MenuItem value={valor}>{valor}</MenuItem>}
			{opciones.map(([v, t]) => <MenuItem key={v} value={v}>{t}</MenuItem>)}
		</Select>
	)
	const iguales = (l) => l.map((x) => [x, x])

	const personas = error ? <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar" descripcion={error} accion={<Button variant="outlined" onClick={cargar}>Reintentar</Button>} /> : (
		<>
			{d && ocultas.length > 0 && (
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2, mb: 1.5 }}>
					Mostrando {numero(visibles.length)} {visibles.length === 1 ? 'persona' : 'personas'} · {numero(ocultas.length)} {ocultas.length === 1 ? 'cuenta de prueba o sistema oculta' : 'cuentas de prueba o sistema ocultas'} ·{' '}
					<Link component="button" type="button" aria-expanded={verOcultas} onClick={() => cambiar({ ocultas: verOcultas ? '' : '1' })} sx={{ verticalAlign: 'baseline', color: colores.accion, fontWeight: 500 }}>{verOcultas ? 'Ocultar' : 'Ver'}</Link>
				</Typography>
			)}
			{verOcultas && ocultas.length > 0 && (
				<Tarjeta id="ocultas" titulo="Cuentas de prueba y de sistema" descripcion="No son personas de la nómina: no suman en las cifras, no tienen faltas y no entran en el reporte." sx={{ mb: 2 }}>
					<TableContainer sx={{ ...tablaAlFinal, ...compacta }}>
						<Table size="small" aria-label="Cuentas de prueba y de sistema" sx={tnum}>
							<TableHead>
								<TableRow><TableCell>Cuenta</TableCell><TableCell>Tipo</TableCell><TableCell align="right">Días con registro</TableCell><TableCell align="right">Horas</TableCell></TableRow>
							</TableHead>
							<TableBody>
								{ocultas.map((p) => (
									<TableRow key={p.id} hover sx={filaSolida}>
										<TableCell>
											<Link component={RouterLink} to={`/asistencia-beta/persona/${p.id}?${conPeriodo}`} underline="hover" sx={{ color: colores.tinta, fontWeight: 500 }}>{p.nombre}</Link>
											<Box sx={{ fontSize: letra.nota, color: colores.texto2 }}>{[p.puesto ?? p.rol, p.activo ? null : 'Inactiva'].filter(Boolean).join(' · ')}</Box>
										</TableCell>
										<TableCell>{p.tipo_texto}</TableCell>
										<TableCell align="right">{numero(p.dias)}</TableCell><TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{p.dias_con_horas ? horas(p.minutos) : '—'}</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				</Tarjeta>
			)}
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 2 }}>
				{!d ? [1, 2, 3, 4].map((n) => <Skeleton key={n} variant="rounded" height={118} />) : (
					<>
						<Cifra valor={numero(d.totales.personas)} etiqueta={`${d.totales.personas === 1 ? 'Persona' : 'Personas'}${d.ve_todas ? '' : ' de tu equipo'}`} detalle={d.totales.dias === 1 ? '1 día con registro' : `${numero(d.totales.dias)} días con registro entre todas`} />
						<Cifra valor={horas(d.totales.minutos)} etiqueta="Horas registradas" detalle="Solo días con entrada y salida" />
						<Cifra valor={numero(d.totales.sin_salida)} etiqueta={d.totales.sin_salida === 1 ? 'Día sin entrada o salida' : 'Días sin entrada o salida'} detalle={`No suman horas${enLosQueDebia({ checar: d.checar, por_atender: d.totales.por_atender }, 'sin_salida')}`} />
						<Cifra valor={numero(d.totales.sin_registro)} etiqueta={d.totales.sin_registro === 1 ? 'Día sin registro' : 'Días sin registro'} detalle={`Sin contar feriados ni descansos${enLosQueDebia({ checar: d.checar, por_atender: d.totales.por_atender }, 'sin_registro')}`} />
					</>
				)}
			</Box>
			<Tarjeta id="personas" titulo="Personas" descripcion={`Abre a una persona para ver sus días y pedir correcciones.${d?.checar.texto ? ` ${d.checar.texto}` : ''}`}>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
					<OutlinedInput type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar persona" inputProps={{ 'aria-label': 'Buscar persona' }} sx={{ ...estiloInput, width: { xs: '100%', sm: 220 } }} />
					{filtro('plaza', 'Plaza', f.plaza, iguales(unicos((d?.personas ?? []).flatMap((p) => p.plazas))), 'Todas las plazas')}
					{filtro('area', 'Área', f.area, iguales(unicos((d?.personas ?? []).map((p) => p.area))), 'Todas las áreas')}
					{filtro('encargado', 'Encargado', f.jefe, [['sin', 'Sin jefe capturado'], ...iguales(unicos((d?.personas ?? []).map((p) => p.jefe)))], 'Todos los encargados')}
				</Box>
				<Box role="group" aria-label="Lista" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
					{LISTAS.map((l) => <Pill key={l.clave} texto={l.texto} conteo={d ? numero(base.filter(l.si).length) : undefined} activo={l === lista} onClick={() => cambiar({ lista: l.clave })} />)}
				</Box>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, my: 1 }}>{lista.explica}</Typography>
				{!d ? <EsqueletoTabla dentro columnas={6} /> : visibles.length === 0 ? <EstadoPantalla dentro icono={GroupOutlinedIcon} titulo={d.personas.length ? 'Nadie con esos filtros' : 'No tienes personas a tu cargo'} descripcion={d.personas.length ? 'Quita algún filtro o cambia el periodo.' : 'Tu equipo son las personas que te tienen como jefe directo en Usuarios.'} /> : (
					<TableContainer sx={{ ...tablaAlFinal, ...compacta }}>
						<Table size="small" aria-label="Personas" sx={{ minWidth: { xs: 700, lg: 860 }, ...tnum }}>
							<TableHead>
								<TableRow>
									<TableCell sx={fijaIzquierdaEncabezado}>Persona</TableCell><TableCell sx={soloAncha}>Encargado</TableCell><TableCell align="right">Días con registro</TableCell><TableCell align="right">Horas</TableCell>
									<TableCell align="right">Sin entrada o salida</TableCell><TableCell align="right">Sin registro</TableCell><TableCell align="right">Por revisar</TableCell><TableCell align="right">Corregidos</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{visibles.map((p) => (
									<TableRow key={p.id} hover sx={filaSolida}>
										<TableCell sx={{ ...fijaIzquierda, maxWidth: { xs: 170, sm: 280 } }}>
											<Link component={RouterLink} to={`/asistencia-beta/persona/${p.id}?${conPeriodo}`} underline="hover" sx={{ color: colores.tinta, fontWeight: 500 }}>{p.nombre}</Link>
											<Box sx={{ fontSize: letra.nota, color: colores.texto2 }}>{[p.puesto ?? p.rol, p.activo ? null : 'Inactiva'].filter(Boolean).join(' · ')}{p.por_aprobar > 0 ? ` · ${p.por_aprobar} por aprobar` : ''}</Box>
											{p.sin_jornada.map((v) => <Box key={v.desde} sx={{ fontSize: letra.nota, color: colores.texto2, overflowWrap: 'anywhere' }}>No lleva registro de jornada {textoVigencia(v)}: {v.motivo}</Box>)}
											<Typography sx={{ display: { lg: 'none' }, fontSize: letra.nota, color: colores.texto2 }}>{p.jefe ? `Encargado: ${p.jefe}` : 'Sin jefe capturado'}</Typography>
										</TableCell>
										<TableCell sx={{ ...soloAncha, color: p.jefe ? colores.tinta : colores.texto3 }}>{p.jefe ?? 'Sin jefe capturado'}</TableCell>
										<TableCell align="right">{numero(p.dias)}</TableCell><TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{p.dias_con_horas ? horas(p.minutos) : '—'}</TableCell>
										<TableCell align="right">{p.exento_todo ? '—' : numero(p.sin_salida)}</TableCell><TableCell align="right">{p.exento_todo ? '—' : numero(p.sin_registro)}</TableCell><TableCell align="right">{p.exento_todo ? '—' : numero(p.revisar)}</TableCell><TableCell align="right">{numero(p.corregidos)}</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				)}
			</Tarjeta>
		</>
	)

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina titulo="Asistencia (beta)" descripcion="Entradas y salidas tal como las registró la app o el checador. Lo que no se checó sale como &quot;Sin registro&quot;: nada se rellena." />
				{cargandoPermisos ? <Skeleton variant="rounded" height={240} aria-label="Cargando" />
					: errorPermisos ? <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" accion={<Button variant="outlined" onClick={recargar}>Reintentar</Button>} />
						: !puedeVer ? <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes permiso para esta pantalla" descripcion="Pide a un administrador el permiso de Asistencia (beta)." /> : (
							<>
								<Box sx={{ overflowX: 'auto', mb: 2, '& > div': { width: 'max-content' } }}><SelectorVista vistas={vistas} actual={vista} /></Box>
								{avisos?.por_decidir > 0 && vista !== 'aprobar' && <Alert severity="info" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={() => cambiar({ vista: 'aprobar' })}>Ver</Button>}>{avisos.por_decidir === 1 ? 'Te toca decidir 1 corrección.' : `Te toca decidir ${avisos.por_decidir} correcciones.`}</Alert>}
								{avisos?.nadie_puede > 0 && <Alert severity="warning" sx={{ mb: 2 }}>{avisos.nadie_puede === 1 ? 'Hay 1 corrección que nadie más puede aprobar' : `Hay ${avisos.nadie_puede} correcciones que nadie más puede aprobar`}: captura el jefe de esas personas en Usuarios o da el rol Recursos Humanos a otra persona.</Alert>}
								{d?.sin_rh && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2 }}>Nadie tiene el rol Recursos Humanos: las correcciones sin jefe llegan a Superadmin.</Typography>}
								{['personas', 'incidencias', 'reporte'].includes(vista) && <Box sx={{ mb: 2 }}><Periodo {...periodo} onCambiar={cambiar} /></Box>}
								{vista === 'personas' && personas}
								{vista === 'incidencias' && <Incidencias periodo={periodo} busqueda={busqueda} onCambiar={cambiar} onCorreccion={cargar} />}
								{vista === 'aprobar' && <PorAprobar onCambio={cargar} />}
								{vista === 'reporte' && <Reporte periodo={periodo} personas={d?.personas ?? []} veTodas={d?.ve_todas ?? true} puedeEditarEmpresa={puede('asistencia_beta', 'update')} />}
								{vista === 'cambios' && <CambiosFuera />}
							</>
						)}
			</Box>
		</TemaSero>
	)
}
export default Asistencia
