// S15 etapas b y d: asignar por colonia, en el mapa, por lista o por Excel, a una persona o repartido entre varias. Nada se guarda hasta aceptar
// "Qué va a cambiar".
import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Skeleton, TextField, Typography } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined'
import { coloniasRequest, gestoresRequest, grupoRequest, repartirRequest, revisarArchivoRequest, revisarListaRequest } from '../../api/asignacionBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import LimiteMapa from '../../components/mapa/LimiteMapa'
import { SelectorVista, Tarjeta } from '../../components/piezas'
import { colores, esquinas, letra } from '../../tema/nombres'
import { Campo } from '../usuarios/componentes/comunes'
import Cambio from './Cambio'
import Destino from './Destino'
import Elegidas from './Elegidas'
import MapaElegir from './MapaElegir'
import PorColonia from './PorColonia'
import Reparto from './Reparto'
import { SIN_TOCAR_INICIAL, bajarPlantilla, cuentas, useLectura } from './comun'
import { alternarCuenta, comoSeEligieron, conArea, conColonia, cuantasSon, fraseFalta, queFalta, useGrupo, vacio } from './grupo'

const MAX_MB = 15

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

// Lo que se hace con el grupo elegido, sea por zona o por lista: a quién, y "Ver qué va a cambiar" (una persona) o "Ver cómo se reparte" (varias).
const AQuien = ({ destino, onDestino, opciones, carga, faltan, enviando, error, onSeguir }) => {
	const [intento, setIntento] = useState(false)
	const pendiente = [...faltan, ...queFalta(destino)]
	const varios = destino.gestores.length > 1
	return (
		<Box id="a-quien" sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2, alignContent: 'start' }}>
			<Destino opciones={opciones} carga={carga} valor={destino} onCambio={onDestino} />
			{error && <Alert severity="error">{error}</Alert>}
			{intento && pendiente.length > 0 && <Alert severity="warning">{fraseFalta(pendiente)}</Alert>}
			<Box><Button variant="contained" disabled={enviando} onClick={() => (pendiente.length ? setIntento(true) : onSeguir())}>{enviando ? (varios ? 'Repartiendo…' : 'Revisando…') : varios ? 'Ver cómo se reparte' : 'Ver qué va a cambiar'}</Button></Box>
		</Box>
	)
}
AQuien.propTypes = { destino: PropTypes.object.isRequired, onDestino: PropTypes.func.isRequired, opciones: PropTypes.object, carga: PropTypes.object, faltan: PropTypes.array.isRequired, enviando: PropTypes.bool, error: PropTypes.string, onSeguir: PropTypes.func.isRequired }

const PorLista = ({ texto, onTexto, ...aQuien }) => {
	const n = useMemo(() => texto.split(/[\s,;]+/).filter(Boolean).length, [texto])
	return (
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
			<Campo id="cuentas-lista" etiqueta="Cuentas" ayuda={n ? cuentas(n) : 'Una por línea, o separadas por coma o espacio.'}>
				<TextField id="cuentas-lista" fullWidth multiline minRows={8} maxRows={16} value={texto} onChange={(e) => onTexto(e.target.value)} placeholder={'101-1-15\n101-1-16'} />
			</Campo>
			<AQuien {...aQuien} faltan={n ? [] : ['escribir las cuentas']} />
		</Box>
	)
}
PorLista.propTypes = { texto: PropTypes.string.isRequired, onTexto: PropTypes.func.isRequired }

// Colonia y mapa: la misma selección en dos vistas; al lado (o abajo, si no cabe), lo elegido y a quién.
const PorZona = ({ ctx, dias, modo, seleccion, ...aQuien }) => {
	const base = `${ctx.idPlaza}|${ctx.idServicio}|${dias}`
	const { grupo, cambiar } = seleccion
	const colonias = useLectura(dias ? base : null, () => coloniasRequest(ctx, dias), { base, falla: 'No se pudieron cargar las colonias.' })
	const resumen = useLectura(dias && !vacio(grupo) ? `${base}|${JSON.stringify(grupo)}` : null, () => grupoRequest(ctx, dias, grupo), { base, falla: 'No se pudieron contar las cuentas.' })
	const d = colonias.data
	const alternarColonia = (c) => cambiar((e) => ({ grupo: conColonia(e.grupo, c) }))
	const elegidas = resumen.data && !vacio(grupo) ? cuantasSon(resumen.data, seleccion) : null
	if (colonias.error && !d) return <Alert severity={colonias.error.codigo === 'preparando' ? 'info' : 'error'} action={<Button color="inherit" size="small" onClick={colonias.recargar}>Reintentar</Button>}>{colonias.error.mensaje}</Alert>
	return (
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 340px' }, gap: 3 }}>
			<Box sx={{ minWidth: 0 }}>
				{!d ? <Box aria-busy="true" aria-label="Cargando las colonias"><Skeleton variant="rounded" height={420} /></Box>
					: modo === 'mapa' ? <LimiteMapa alto={380}><MapaElegir ctx={ctx} dias={dias} colonias={d.colonias} seleccion={seleccion} onColonia={alternarColonia} onCuenta={(p) => cambiar((e) => ({ grupo: alternarCuenta(e, p) }))} onArea={(a) => cambiar((e) => ({ grupo: conArea(e.grupo, a) }))} /></LimiteMapa>
						: <PorColonia colonias={d.colonias} dias={dias} elegidas={grupo.colonias} onAlternar={alternarColonia} />}
			</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 3, alignContent: 'start', minWidth: 0 }}>
				<Box id="lo-elegido">
					<Typography component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, mb: 1 }}>Lo que llevas elegido</Typography>
					<Elegidas lectura={resumen} seleccion={seleccion} mesAdeudo={d?.mes_adeudo} enMapa={modo === 'mapa'} />
				</Box>
				<AQuien {...aQuien} faltan={vacio(grupo) ? ['elegir las cuentas'] : elegidas === 0 ? ['elegir cuáles tomar: con lo prendido no queda ninguna'] : []} />
			</Box>
		</Box>
	)
}
PorZona.propTypes = { ctx: PropTypes.object.isRequired, dias: PropTypes.number, modo: PropTypes.string.isRequired, seleccion: PropTypes.object.isRequired }

const MODOS = [['colonia', 'Colonia'], ['mapa', 'Mapa'], ['lista', 'Lista'], ['excel', 'Excel']]
const Asignar = ({ ctx, dias, opciones, errorOpciones, modo, onModo, idLote, onLote, enReparto, onReparto, onSinReparto, puede, onCambio, cuentasIniciales }) => {
	const [lote, setLote] = useState(null)
	const base = `${ctx.idPlaza}|${ctx.idServicio}`
	const seleccion = useGrupo(base)
	const { destino, propuesta, cambiar, limpiar } = seleccion
	const [texto, setTexto] = useState(cuentasIniciales ?? '') // S22-c: "Volver a visitar" llega con la cuenta puesta
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const carga = useLectura(dias && modo !== 'excel' && !idLote ? `${base}|${dias}` : null, () => gestoresRequest(ctx, dias, SIN_TOCAR_INICIAL), { base })
	// Cada paso (elegir, reparto, "Qué va a cambiar") empieza desde arriba.
	const arriba = useRef(null)
	const paso = idLote ? 'cambio' : enReparto && propuesta ? 'reparto' : 'elegir'
	const antes = useRef(paso)
	useEffect(() => {
		if (antes.current !== paso) arriba.current?.scrollIntoView({ block: 'start' })
		antes.current = paso
	}, [paso])
	// El reparto ya se guardó o la página se recargó: esa dirección vuelve a ser la de elegir.
	const sobra = enReparto && !propuesta && !idLote
	useEffect(() => { if (sobra) onSinReparto() }, [sobra]) // eslint-disable-line react-hooks/exhaustive-deps
	const recibir = (l) => { setLote(l); onLote(l.id) }
	if (paso === 'cambio') {
		return (
			<Tarjeta>
				<Box ref={arriba} />
				<Cambio key={idLote} ctx={ctx} id={idLote} inicial={lote} puede={puede} onCambio={() => { limpiar(); setTexto(''); onCambio() }} onCancelar={() => onLote(null)} textoCancelar={enReparto && propuesta ? 'Volver al reparto' : 'Elegir otras'} />
			</Tarjeta>
		)
	}
	const conAviso = async (hacer, falla) => {
		setEnviando(true)
		setError('')
		try {
			await hacer()
		} catch (e) {
			setError(mensajeDeError(e, falla))
		} finally {
			setEnviando(false)
		}
	}
	const partesDe = (d) => d.personas.map((p) => ({ id_usuario: p.id_usuario, cuentas: [...p.cuentas.map((c) => c[0]), ...p.resto] })).filter((p) => p.cuentas.length)
	const revisar = async (d) => recibir((await revisarListaRequest(ctx, { operacion: 'asignar', partes: partesDe(d), id_tarea: d.id_tarea, detalle: d.detalle })).data)
	const deLista = modo === 'lista'
	const seguir = () => conAviso(async () => {
		// Una lista para una sola persona va directo, como siempre.
		if (deLista && destino.gestores.length === 1) return recibir((await revisarListaRequest(ctx, { operacion: 'asignar', texto, id_usuario: destino.gestores[0], id_tarea: destino.tarea })).data)
		const quienes = { gestores: destino.gestores, id_tarea: destino.tarea, cuantas: destino.cuantas, juntar: destino.juntar }
		const { data } = await repartirRequest(ctx, dias, deLista ? { texto, ...quienes } : { grupo: seleccion.grupo, colores: seleccion.colores, con_gestor: seleccion.conGestor, ...quienes })
		const d = { ...data, detalle: comoSeEligieron(deLista ? { colonias: [], areas: [], cuentas: [] } : seleccion.grupo, data.personas.filter((p) => p.n).length) }
		if (destino.gestores.length === 1) return revisar(d)
		cambiar({ propuesta: d })
		return onReparto(true)
	}, deLista ? 'No se pudo revisar la lista.' : 'No se pudieron repartir las cuentas.')
	if (enReparto && propuesta) return <><Box ref={arriba} /><Reparto propuesta={propuesta} enviando={enviando} error={error} onRevisar={() => conAviso(() => revisar(propuesta), 'No se pudo revisar.')} onVolver={() => { setError(''); onReparto(false) }} /></>

	const aQuien = { destino, onDestino: (d) => cambiar({ destino: d }), opciones, carga: carga.data, enviando, error, onSeguir: seguir }
	return (
		<Tarjeta id="titulo-asignar" data-ayuda="asignacion-elegir" titulo="Elige las cuentas" acciones={<SelectorVista etiqueta="Cómo elegir las cuentas" actual={modo} vistas={MODOS.map(([clave, t]) => ({ clave, texto: t, onClick: () => { setError(''); onModo(clave) } }))} />}>
			<Box ref={arriba} />
			{errorOpciones && <Alert severity="error" sx={{ mb: 2 }}>{errorOpciones.mensaje}</Alert>}
			{deLista ? <PorLista texto={texto} onTexto={setTexto} {...aQuien} /> : modo === 'excel' ? <PorExcel ctx={ctx} opciones={opciones} onLote={recibir} /> : <PorZona ctx={ctx} dias={dias} modo={modo} seleccion={seleccion} {...aQuien} />}
		</Tarjeta>
	)
}
Asignar.propTypes = {
	cuentasIniciales: PropTypes.string, ctx: PropTypes.object.isRequired, dias: PropTypes.number, opciones: PropTypes.object, errorOpciones: PropTypes.object, modo: PropTypes.string.isRequired, onModo: PropTypes.func.isRequired,
	idLote: PropTypes.number, onLote: PropTypes.func.isRequired, enReparto: PropTypes.bool, onReparto: PropTypes.func.isRequired, onSinReparto: PropTypes.func.isRequired, puede: PropTypes.func.isRequired, onCambio: PropTypes.func.isRequired,
}

export default Asignar
