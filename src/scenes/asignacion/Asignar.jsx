// S15 etapa b: asignar por Excel o por lista. Nada se guarda hasta aceptar "Qué va a cambiar".
import { useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Autocomplete, Box, Button, MenuItem, TextField, Typography } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined'
import { revisarArchivoRequest, revisarListaRequest } from '../../api/asignacionBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { SelectorVista, Tarjeta } from '../../components/piezas'
import { colores, esquinas, letra } from '../../tema/nombres'
import { Campo } from '../usuarios/componentes/comunes'
import Cambio from './Cambio'
import { bajarPlantilla, cuentas, plural } from './comun'

const MAX_MB = 15
const enLista = new Intl.ListFormat('es', { type: 'conjunction' })

const PorExcel = ({ ctx, opciones, onLote }) => {
	const [archivo, setArchivo] = useState(null)
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const [encima, setEncima] = useState(false)
	const entrada = useRef(null)
	const [intento, setIntento] = useState(false) // se pidió ver el resultado sin archivo
	const elegir = (f) => {
		if (!f) return
		setError(!/\.(xlsx|csv)$/i.test(f.name) ? 'Elige un archivo .xlsx o .csv.' : f.size > MAX_MB * 1024 * 1024 ? `El archivo pasa de ${MAX_MB} MB.` : '')
		setArchivo(f)
	}
	const revisar = async () => {
		if (!archivo) return setIntento(true)
		setEnviando(true)
		setError('')
		try {
			onLote((await revisarArchivoRequest(ctx, archivo)).data)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo leer el archivo.'))
		} finally {
			setEnviando(false)
		}
	}
	return (
		<>
			<Typography sx={{ color: colores.texto2, mb: 2, maxWidth: 720 }}>
				Tres columnas: <strong>cuenta</strong>, <strong>usuario</strong> (el correo con el que entra el gestor) y <strong>tarea</strong>. Sirve el mismo archivo de Asignación › Manual y el de “Descargar para asignar”.
			</Typography>
			<Box onDragOver={(e) => { e.preventDefault(); setEncima(true) }} onDragLeave={() => setEncima(false)} onDrop={(e) => { e.preventDefault(); setEncima(false); elegir(e.dataTransfer.files[0]) }}
				sx={{ border: `1px dashed ${encima ? colores.marino : colores.borde}`, bgcolor: encima ? colores.seleccion : 'transparent', borderRadius: esquinas.control, p: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, mb: 2 }}>
				<input ref={entrada} type="file" accept=".xlsx,.csv" hidden aria-label="Archivo de Excel" onChange={(e) => { elegir(e.target.files[0]); e.target.value = '' }} />
				<Button variant="outlined" startIcon={<UploadFileOutlinedIcon />} onClick={() => entrada.current.click()} disabled={enviando}>{archivo ? 'Cambiar archivo' : 'Elegir archivo'}</Button>
				<Typography sx={{ color: archivo ? colores.tinta : colores.texto3, overflowWrap: 'anywhere', minWidth: 0 }}>{archivo?.name ?? 'o suéltalo aquí (.xlsx o .csv)'}</Typography>
			</Box>
			{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
			{intento && !archivo && <Alert severity="warning" sx={{ mb: 2 }}>Falta elegir el archivo.</Alert>}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
				<Button variant="contained" disabled={Boolean(error) || enviando} onClick={revisar}>{enviando ? 'Revisando…' : 'Ver qué va a cambiar'}</Button>
				<Button startIcon={<FileDownloadOutlinedIcon />} disabled={!opciones} onClick={() => bajarPlantilla(opciones).catch(() => setError('No se pudo preparar la plantilla.'))}>Descargar plantilla</Button>
			</Box>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 2, maxWidth: 720 }}>
				Excel puede convertir en fecha cuentas como 3004-1-1. En la plantilla la columna de cuenta ya es texto. Si aun así llega alguna convertida, no se asigna y te decimos qué cuenta parece ser.
			</Typography>
		</>
	)
}
PorExcel.propTypes = { ctx: PropTypes.object.isRequired, opciones: PropTypes.object, onLote: PropTypes.func.isRequired }

const PorLista = ({ ctx, opciones, onLote, cuentasIniciales = '' }) => {
	const [texto, setTexto] = useState(cuentasIniciales) // S22-c: "Volver a visitar" llega con la cuenta puesta
	const [gestor, setGestor] = useState(null)
	const [tarea, setTarea] = useState('')
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const n = useMemo(() => texto.split(/[\s,;]+/).filter(Boolean).length, [texto])
	const tareas = (opciones?.tareas ?? []).filter((t) => !gestor || gestor.procesos.includes(t.id_proceso))
	const [intento, setIntento] = useState(false)
	const faltan = [!n && 'escribir las cuentas', !gestor && 'elegir el gestor', !tarea && 'elegir la tarea'].filter(Boolean)
	const revisar = async () => {
		if (faltan.length) return setIntento(true)
		setEnviando(true)
		setError('')
		try {
			onLote((await revisarListaRequest(ctx, { operacion: 'asignar', texto, id_usuario: gestor.id_usuario, id_tarea: tarea })).data)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo revisar la lista.'))
		} finally {
			setEnviando(false)
		}
	}
	return (
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
			<Campo id="cuentas-lista" etiqueta="Cuentas" ayuda={n ? cuentas(n) : 'Una por línea, o separadas por coma o espacio.'}>
				<TextField id="cuentas-lista" fullWidth multiline minRows={8} maxRows={16} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={'101-1-15\n101-1-16'} />
			</Campo>
			<Box sx={{ display: 'grid', gap: 2, alignContent: 'start' }}>
				<Campo id="gestor-lista" etiqueta="Gestor" ayuda={opciones ? `${plural(opciones.gestores.length, 'gestor activo', 'gestores activos')} con este servicio` : 'Cargando…'}>
					<Autocomplete id="gestor-lista" size="small" options={opciones?.gestores ?? []} getOptionLabel={(g) => g.nombre} isOptionEqualToValue={(a, b) => a.id_usuario === b.id_usuario} value={gestor} noOptionsText="Ningún gestor activo con ese nombre"
						onChange={(_, v) => { setGestor(v); if (v && tarea && !v.procesos.includes(opciones.tareas.find((t) => t.id_tarea === tarea)?.id_proceso)) setTarea('') }} renderInput={(p) => <TextField {...p} placeholder="Escribe su nombre" />} />
				</Campo>
				<Campo id="tarea-lista" etiqueta="Tarea" ayuda={gestor ? 'Solo las de los procesos que tiene.' : undefined}>
					<TextField id="tarea-lista" select size="small" fullWidth value={tarea} onChange={(e) => setTarea(Number(e.target.value))} SelectProps={{ displayEmpty: true, renderValue: (v) => tareas.find((t) => t.id_tarea === v)?.nombre ?? <Box component="span" sx={{ color: colores.texto3 }}>Elige una tarea</Box> }}>
						{tareas.map((t) => <MenuItem key={t.id_tarea} value={t.id_tarea}>{t.nombre}<Box component="span" sx={{ color: colores.texto3, ml: 1, fontSize: letra.nota }}>{t.proceso}</Box></MenuItem>)}
					</TextField>
				</Campo>
				{error && <Alert severity="error">{error}</Alert>}
				{intento && faltan.length > 0 && <Alert severity="warning">Falta {enLista.format(faltan)}.</Alert>}
				<Box><Button variant="contained" disabled={enviando} onClick={revisar}>{enviando ? 'Revisando…' : 'Ver qué va a cambiar'}</Button></Box>
			</Box>
		</Box>
	)
}
PorLista.propTypes = { ...PorExcel.propTypes, cuentasIniciales: PropTypes.string }

const Asignar = ({ ctx, opciones, errorOpciones, modo, onModo, idLote, onLote, puede, onCambio, cuentasIniciales }) => {
	const [lote, setLote] = useState(null)
	if (idLote) return <Tarjeta><Cambio key={idLote} ctx={ctx} id={idLote} inicial={lote} puede={puede} onCambio={onCambio} onCancelar={() => onLote(null)} textoCancelar="Elegir otras" /></Tarjeta>
	const recibir = (l) => { setLote(l); onLote(l.id) }
	return (
		<Tarjeta id="titulo-asignar" data-ayuda="asignacion-elegir" titulo="Elige las cuentas" acciones={<SelectorVista etiqueta="Cómo elegir las cuentas" actual={modo} vistas={[{ clave: 'excel', texto: 'Excel', onClick: () => onModo('excel') }, { clave: 'lista', texto: 'Lista', onClick: () => onModo('lista') }]} />}>
			{errorOpciones && <Alert severity="error" sx={{ mb: 2 }}>{errorOpciones.mensaje}</Alert>}
			{modo === 'lista' ? <PorLista ctx={ctx} opciones={opciones} onLote={recibir} cuentasIniciales={cuentasIniciales} /> : <PorExcel ctx={ctx} opciones={opciones} onLote={recibir} />}
		</Tarjeta>
	)
}
Asignar.propTypes = { cuentasIniciales: PropTypes.string, ctx: PropTypes.object.isRequired, opciones: PropTypes.object, errorOpciones: PropTypes.object, modo: PropTypes.string.isRequired, onModo: PropTypes.func.isRequired, idLote: PropTypes.number, onLote: PropTypes.func.isRequired, puede: PropTypes.func.isRequired, onCambio: PropTypes.func.isRequired }

export default Asignar
