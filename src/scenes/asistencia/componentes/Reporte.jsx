// S14-a1: reporte para la autoridad. Antes de descargar dice qué falta (empresa, CURP, puesto, días sin salida, correcciones por aprobar); no lo impide.
import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Autocomplete, Box, Button, OutlinedInput, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { colores, fuentes, letra } from '../../../tema/nombres'
import { SelectorVista, Tarjeta } from '../../../components/piezas'
import { compacta, filaSolida, tablaAlFinal } from '../../../components/piezas/estilos'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { descargarReporteRequest, empresaAsistenciaRequest, entregasReporteRequest, guardarEmpresaAsistenciaRequest, revisarReporteRequest } from '../../../api/asistencia'
import { Accion } from '../../tableros/gerente/piezas'
import { Campo } from '../../usuarios/componentes/comunes'
import { estiloInput } from '../../usuarios/componentes/utilidades'
import { cuando, fechaCorta, mensajeDeArchivo, numero, tnum } from './utilidades'

const FORMATOS = [{ clave: 'pdf', texto: 'PDF' }, { clave: 'xlsx', texto: 'Excel' }, { clave: 'csv', texto: 'CSV' }, { clave: 'json', texto: 'JSON' }]

const Empresa = ({ puedeEditar, onGuardada }) => {
	const [e, setE] = useState(undefined)
	const [form, setForm] = useState(null)
	const [error, setError] = useState('')
	const [guardando, setGuardando] = useState(false)
	useEffect(() => { empresaAsistenciaRequest().then(({ data }) => setE(data.empresa)).catch((x) => setError(mensajeDeError(x))) }, [])
	const guardar = async (ev) => {
		ev.preventDefault()
		setGuardando(true)
		setError('')
		try {
			setE((await guardarEmpresaAsistenciaRequest(form)).data.empresa)
			setForm(null)
			onGuardada()
		} catch (x) {
			setError(mensajeDeError(x))
		}
		setGuardando(false)
	}
	return (
		<Tarjeta id="empresa" titulo="Datos de la empresa" descripcion="Salen en el encabezado del reporte." sx={{ mb: 2 }}
			acciones={puedeEditar && !form && e !== undefined && <Button variant="outlined" onClick={() => setForm({ razon_social: e?.razon_social ?? '', rfc: e?.rfc ?? '', registro_patronal: e?.registro_patronal ?? '' })}>{e ? 'Cambiar' : 'Capturar'}</Button>}>
			{error && <Alert severity="error" role="alert" sx={{ mb: 1.5 }}>{error}</Alert>}
			{form ? (
				<form onSubmit={guardar} noValidate>
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1fr' }, gap: 2 }}>
						{[['razon_social', 'Razón social', 200], ['rfc', 'RFC', 13], ['registro_patronal', 'Registro patronal (IMSS)', 12]].map(([k, t, max]) => (
							<Campo key={k} id={`empresa-${k}`} etiqueta={t} obligatorio={k === 'razon_social'}>
								<OutlinedInput id={`empresa-${k}`} value={form[k]} onChange={(x) => setForm((f) => ({ ...f, [k]: x.target.value }))} fullWidth sx={estiloInput} inputProps={{ maxLength: max }} />
							</Campo>
						))}
					</Box>
					<Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
						<Button type="submit" variant="contained" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
						<Button variant="outlined" onClick={() => { setForm(null); setError('') }} disabled={guardando}>Cancelar</Button>
					</Box>
				</form>
			) : e === undefined ? <Skeleton width="60%" /> : e ? (
				<Box sx={{ color: colores.tinta }}>
					<Typography sx={{ fontWeight: 500 }}>{e.razon_social}</Typography>
					<Typography>RFC: {e.rfc ?? 'sin capturar'}</Typography>
					<Typography>Registro patronal: {e.registro_patronal ?? 'sin capturar'}</Typography>
				</Box>
			) : <Typography sx={{ color: colores.tinta }}>Sin capturar.</Typography>}
		</Tarjeta>
	)
}
Empresa.propTypes = { puedeEditar: PropTypes.bool, onGuardada: PropTypes.func }

const Falta = ({ r }) => {
	const de = (n) => (r.personas === 1 ? '' : ` a ${numero(n)} de ${numero(r.personas)} personas`)
	const yMas = (l) => (l.length > 5 ? ` y ${l.length - 5} más` : '')
	const nombres = (l) => (r.personas === 1 ? '' : `: ${l.slice(0, 5).join(', ')}${yMas(l)}`)
	const lista = [
		!r.empresa && 'No están capturados los datos de la empresa.',
		r.sin_curp.length && `Falta la CURP${de(r.sin_curp.length)}${nombres(r.sin_curp)}. Se captura en Usuarios.`,
		r.sin_puesto.length && `Falta el puesto${de(r.sin_puesto.length)}${nombres(r.sin_puesto)}. Se captura en Usuarios.`,
		r.sin_salida && (r.sin_salida === 1 ? '1 día no tiene entrada o salida y no suma horas.' : `${numero(r.sin_salida)} días no tienen entrada o salida y no suman horas.`),
		r.revisar && (r.revisar === 1 ? '1 día tiene horas que no cuadran.' : `${numero(r.revisar)} días tienen horas que no cuadran.`),
		r.por_aprobar && (r.por_aprobar === 1 ? '1 corrección sigue por aprobar: sale como pendiente y no cambia las horas.' : `${numero(r.por_aprobar)} correcciones siguen por aprobar: salen como pendientes y no cambian las horas.`),
	].filter(Boolean)
	return lista.length === 0 ? <Alert severity="success">No falta nada: el reporte sale completo.</Alert> : (
		<Alert severity="warning">
			Se puede descargar así, pero:
			<Box component="ul" sx={{ m: 0, pl: 2.5, listStyle: 'disc' }}>{lista.map((t) => <li key={t}>{t}</li>)}</Box>
		</Alert>
	)
}
Falta.propTypes = { r: PropTypes.object.isRequired }

const Reporte = ({ periodo, personas, veTodas, puedeEditarEmpresa }) => {
	const [elegidas, setElegidas] = useState([])
	const [formato, setFormato] = useState('pdf')
	const [revision, setRevision] = useState(null)
	const [error, setError] = useState('')
	const [descargando, setDescargando] = useState(false)
	const [listo, setListo] = useState('')
	const [entregas, setEntregas] = useState(null)
	const [vuelta, setVuelta] = useState(0)
	const filtro = useMemo(() => ({ ...periodo, personas: elegidas.map((p) => p.id) }), [periodo.desde, periodo.hasta, elegidas]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => {
		let vigente = true
		setRevision(null)
		setError('')
		revisarReporteRequest(filtro).then(({ data }) => vigente && setRevision(data)).catch((e) => vigente && setError(mensajeDeError(e)))
		return () => { vigente = false }
	}, [filtro, vuelta])
	const cargarEntregas = useCallback(() => entregasReporteRequest().then(({ data }) => setEntregas(data.entregas)).catch(() => setEntregas([])), [])
	useEffect(() => { cargarEntregas() }, [cargarEntregas])

	const descargar = async () => {
		setDescargando(true)
		setError('')
		setListo('')
		try {
			const r = await descargarReporteRequest(formato, filtro)
			const nombre = /filename="([^"]+)"/.exec(r.headers['content-disposition'] ?? '')?.[1] ?? `asistencia.${formato}`
			const url = URL.createObjectURL(r.data)
			const a = Object.assign(document.createElement('a'), { href: url, download: nombre })
			a.click()
			setTimeout(() => URL.revokeObjectURL(url), 5000)
			setListo(`Descargado: ${nombre}`)
			cargarEntregas()
		} catch (e) {
			setError(await mensajeDeArchivo(e, 'No se pudo generar el reporte.'))
		}
		setDescargando(false)
	}
	const noCabe = formato === 'pdf' && revision && !revision.cabe_en_pdf
	return (
		<>
			<Tarjeta id="reporte" titulo="Reporte para la autoridad" descripcion="Por persona y día: el registro original, las correcciones con quién las pidió y quién las decidió, y lo vigente." sx={{ mb: 2 }}>
				<Box sx={{ display: 'grid', gap: 2 }}>
					<Campo id="reporte-personas" etiqueta="Personas">
						<Autocomplete multiple id="reporte-personas" size="small" options={personas} value={elegidas} onChange={(_, v) => setElegidas(v)} getOptionLabel={(p) => p.nombre} isOptionEqualToValue={(a, b) => a.id === b.id} noOptionsText="Nadie con ese nombre"
							renderOption={(props, p) => <li {...props} key={p.id}>{p.nombre}</li>} renderInput={(p) => <TextField {...p} placeholder={elegidas.length ? '' : veTodas ? 'Todas' : 'Todo mi equipo'} />} />
					</Campo>
					{!revision && !error ? <Skeleton variant="rounded" height={96} aria-label="Revisando qué falta" /> : revision && <Falta r={revision} />}
					{noCabe && <Alert severity="info">Son {numero(revision.dias)} días en total y el PDF llega a {numero(revision.maximo_pdf)}. Acorta el periodo, elige menos personas o usa otro formato.</Alert>}
					{error && <Alert severity="error" role="alert">{error}</Alert>}
					{listo && <Alert severity="success" role="status">{listo}</Alert>}
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
						<SelectorVista etiqueta="Formato" actual={formato} vistas={FORMATOS.map((f) => ({ ...f, onClick: () => setFormato(f.clave) }))} />
						<Button variant="contained" onClick={descargar} disabled={descargando || !revision || noCabe}>{descargando ? 'Generando…' : 'Descargar reporte'}</Button>
						{revision && <Typography sx={{ color: colores.texto2, ...tnum }}>{numero(revision.personas)} {revision.personas === 1 ? 'persona' : 'personas'}, del {fechaCorta(periodo.desde)} al {fechaCorta(periodo.hasta)}</Typography>}
					</Box>
				</Box>
			</Tarjeta>
			<Empresa puedeEditar={puedeEditarEmpresa} onGuardada={() => setVuelta((v) => v + 1)} />
			<Tarjeta id="entregas" titulo="Reportes descargados" descripcion="Cada archivo tiene folio y huella. Si la huella del archivo coincide con la de aquí, nadie lo cambió.">
				{!entregas ? <Skeleton height={60} /> : entregas.length === 0 ? <Typography sx={{ color: colores.tinta }}>Todavía no se descarga ninguno.</Typography> : (
					<TableContainer sx={{ ...tablaAlFinal, ...compacta }}>
						<Table size="small" aria-label="Reportes descargados" sx={{ minWidth: 760, ...tnum }}>
							<TableHead><TableRow><TableCell>Folio</TableCell><TableCell>Periodo</TableCell><TableCell>Personas</TableCell><TableCell>Formato</TableCell><TableCell>Quién y cuándo</TableCell><TableCell>Huella (SHA-256)</TableCell></TableRow></TableHead>
							<TableBody>
								{entregas.map((e) => (
									<TableRow key={e.folio} sx={filaSolida}>
										<TableCell>{e.folio}</TableCell><TableCell sx={{ whiteSpace: 'nowrap' }}>{fechaCorta(e.desde)} a {fechaCorta(e.hasta)}</TableCell><TableCell>{e.persona ?? numero(e.personas)}</TableCell>
										<TableCell>{FORMATOS.find((f) => f.clave === e.formato)?.texto}</TableCell><TableCell>{e.creado_por}, {cuando(e.creado_en)}</TableCell>
										<TableCell sx={{ whiteSpace: 'nowrap' }}><Box component="span" title={e.huella} sx={{ fontFamily: fuentes.mono, fontSize: letra.nota, mr: 1.5 }}>{e.huella.slice(0, 12)}…</Box><Accion sx={{ minHeight: 24 }} onClick={() => navigator.clipboard?.writeText(e.huella)} aria-label={`Copiar la huella del folio ${e.folio}`}>Copiar</Accion></TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				)}
			</Tarjeta>
		</>
	)
}
Reporte.propTypes = { periodo: PropTypes.object.isRequired, personas: PropTypes.array.isRequired, veTodas: PropTypes.bool, puedeEditarEmpresa: PropTypes.bool }
export default Reporte
