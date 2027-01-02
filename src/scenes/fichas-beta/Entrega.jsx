// S18: una entrega y en qué va. En preparación se comprueban sus datos y sus fotos; cerrada es la oficial y no se cambia, aunque sus PDF se sigan haciendo; reabierta se corrigen y se vuelven a hacer
// las fichas que cambiaron (conservan su folio) y se cierra otra vez. Reabrir y cancelar se piden aquí y los decide otra persona.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, LinearProgress, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import { aprobarRequest, avanceEntregaRequest, cambiosEntregaRequest, cerrarRequest, corregirRequest, entregaRequest, excelEntregaRequest, pdfFichaRequest, pedirRequest, rechazarRequest, reintentarRequest, retirarRequest, versionesRequest, zipEntregaRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { Pill, Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import { enDias } from '../../hooks/useDiasPagos'
import { colores, letra } from '../../tema/nombres'
import PanelLateral from '../tableros/gerente/PanelLateral'
import { celda } from '../tableros/gerente/comun'
import { Accion, Paginas } from '../tableros/gerente/piezas'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { AVISO, DATO, buscarEn, contar, cuandoFue, cuantoFalta, enLista, fecha, fichas, folio4, folios, nombreCalidad, nombreMes, numero, pesos, plural, porciento, textoFalta, tnum, useAlRegresar, useAvance, useDescarga, useLectura, useRecibo, valorDe } from './comun'
import { Confirmar, Historial, Solicitud } from './Cierre'
import Completar from './Completar'
import Fallas from './Fallas'
import Imprimir from './Imprimir'
import { Buscador, BotonesZip, Plegada, VisorPdf } from './piezas'
import Recibo, { Deshacer, Marcar } from './Recibo'
import { conMayuscula, diaDe, enQueVa, yaLaRecibio } from './pasos'

const POR_PAGINA = 50
// Antes de congelarse se comprueba que tenga todo. Después ya es oficial, y lo que falta es su PDF.
const SIN_CONGELAR = { pendiente: ['info', 'Comprobándose'], fallo: ['error', 'Le falta algo'] }
const CONGELADA = { pendiente: ['info', 'PDF en fila'], generando: ['info', 'Haciendo su PDF'], lista: ['exito', 'Lista'], fallo: ['advertencia', 'Su PDF no salió'] }
const CAMBIO = { datos: 'Cambió algún dato que se imprime', pagos: 'Cambiaron sus pagos', ya_no_valida: 'Con los datos de hoy ya no tendría un pago válido' }
const estadoDe = (f) => (f.congelada ? CONGELADA : SIN_CONGELAR)[f.estado] ?? ['info', 'En fila']
// Con su PDF listo, lo que importa es si ya la tiene el municipio.
const comoVa = (f, marca) => (!marca || f.estado !== 'lista' ? estadoDe(f) : marca.firmada ? ['exito', 'Firmada'] : marca.entregada ? ['advertencia', 'Falta firmarla'] : marca.firmada_antes ? ['advertencia', 'Falta entregar la corregida'] : ['info', 'Falta entregarla'])

// La de ahora y las anteriores, por su día. lista: de la más nueva a la más vieja. Una sin terminar todavía no es la de ahora.
const cualEs = (v, i, lista, vigente) => {
	const dia = diaDe(v.cuando)
	if (v.version === vigente) return v.version === 1 ? `La de ahora, del ${dia}.` : `La de ahora, corregida el ${dia}.`
	if (!v.congelada) return vigente ? 'La corregida, que todavía no se termina.' : 'La que se está haciendo.'
	return `${lista.filter((x) => x.congelada && x.version !== vigente).length > 1 ? 'Una anterior' : 'La anterior'}, del ${dia}.`
}

const Ficha = ({ entrega, f, cambio, marca, onMarcar, onQuitar, onPdf, onRegenerar, onCompletar, onCerrar }) => {
	const { data, error } = useLectura(`${f.cuenta}|${f.version}|${f.estado}|${f.congelada}`, () => versionesRequest(entrega.id_entrega, f.cuenta), { base: f.cuenta, falla: 'No se pudo cargar cuándo se hizo.' })
	const [tipo, texto] = estadoDe(f)
	return (
		<PanelLateral titulo={`Cuenta ${f.cuenta}`} subtitulo={`Folio ${f.folio}`} onCerrar={onCerrar}>
			<Box sx={{ mb: 2 }}><ChipEstado tipo={tipo}>{texto}</ChipEstado>{f.falla && <Typography sx={{ color: colores.error, mt: 1 }}>{f.falla.que} <Box component="span" sx={{ color: colores.texto2 }}>{f.falla.hacer}</Box></Typography>}</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: '130px minmax(0, 1fr)', columnGap: 1.5, rowGap: 0.5, mb: 2, ...tnum }}>
				{[['Monto pagado', pesos(f.total)], ['Pagos', numero(f.pagos)], ['Gestor', f.gestor], ['Visita', fecha(f.fecha_gestion)], ['Colonia', f.colonia || 'Sin colonia'], ['Al generarla', textoFalta(f.falta) === 'Lista' ? 'Su visita tenía todo' : textoFalta(f.falta)], ...f.avisos.map((a) => ['Ojo', AVISO[a]])].map(([a, b]) => <Box key={a + b} sx={{ display: 'contents' }}><Box component="span" sx={{ color: colores.texto3 }}>{a}</Box><span>{b}</span></Box>)}
			</Box>
			{cambio && (
				<Alert severity="warning" sx={{ mb: 2 }}>
					{CAMBIO[cambio.tipo]}.
					{cambio.campos?.map((c) => <Box key={c.campo} sx={{ mt: 0.5, overflowWrap: 'anywhere' }}><strong>{DATO[c.campo]}:</strong> salió “{valorDe(c.campo, c.antes)}” y ahora es “{valorDe(c.campo, c.ahora)}”.</Box>)}
				</Alert>
			)}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
				{f.vigente && <Button variant="outlined" onClick={() => onPdf(null)}>Ver la ficha</Button>}
				{onCompletar && <Button variant="outlined" onClick={onCompletar}>Corregir fotos o ubicación</Button>}
				{onRegenerar && f.congelada && cambio?.tipo !== 'ya_no_valida' && <Button variant={cambio ? 'contained' : 'outlined'} onClick={onRegenerar}>Volver a hacerla…</Button>}
			</Box>
			{marca && (
				<Box sx={{ mb: 3 }}>
					<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta, mb: 0.5 }}>¿Ya la recibió el municipio?</Typography>
					<Typography sx={{ color: colores.texto2, ...tnum }}>{marca.entregada ? `Entregada el ${diaDe(marca.entregada)}.` : 'Falta entregarla.'}{marca.firmada ? ` Firmada el ${diaDe(marca.firmada)}.` : marca.firmada_antes ? ' Se firmó la ficha anterior. Falta firmar la corregida.' : marca.entregada ? ' Falta firmarla.' : ''}</Typography>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
						{onMarcar && marca.lista && !marca.firmada && <Accion onClick={() => onMarcar(marca.entregada ? 'firmada' : 'entregada')}>Marcar {marca.entregada ? 'firmada' : 'entregada'}</Accion>}
						{onQuitar && marca.entregada && <Accion onClick={() => onQuitar(marca.firmada ? 'firmada' : 'entregada')}>Quitar la marca de {marca.firmada ? 'firmada' : 'entregada'}</Accion>}
					</Box>
				</Box>
			)}
			<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta, mb: 0.5 }}>Cuándo se hizo</Typography>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1 }}>Al volver a hacerla conserva su folio. Las anteriores se guardan.</Typography>
			{error && <Alert severity="error">{error.mensaje}</Alert>}
			{data?.versiones.map((v, i) => (
				<Box key={v.version} sx={{ borderTop: `1px solid ${colores.linea}`, py: 1, display: 'flex', gap: 2, alignItems: 'center' }}>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography sx={{ color: colores.tinta }}>{cualEs(v, i, data.versiones, f.vigente)}</Typography>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{v.quien}, {cuandoFue(v.cuando)}{v.motivo ? `. Motivo: ${v.motivo}` : ''}</Typography>
						{v.falla && <Typography sx={{ fontSize: letra.apoyo, color: colores.error }}>{v.falla.que}</Typography>}
					</Box>
					{v.congelada && <Accion aria-label={v.version === f.vigente ? 'Ver la de ahora' : `Ver la del ${diaDe(v.cuando)}`} onClick={() => onPdf(v)}>Ver</Accion>}
				</Box>
			))}
		</PanelLateral>
	)
}
Ficha.propTypes = { entrega: PropTypes.object.isRequired, f: PropTypes.object.isRequired, cambio: PropTypes.object, marca: PropTypes.object, onMarcar: PropTypes.func, onQuitar: PropTypes.func, onPdf: PropTypes.func.isRequired, onRegenerar: PropTypes.func, onCompletar: PropTypes.func, onCerrar: PropTypes.func.isRequired }

// Lo primero que se lee: en qué va y qué se puede hacer.
const Estado = ({ d }) => {
	const mes = nombreMes(d.mes)
	if (d.estado === 'cancelada') return <Alert severity="info" sx={{ mb: 2 }}><strong>Cancelada el {cuandoFue(d.cancelada_en)}.</strong> La aprobó {d.cancelada_por}. Motivo: {d.cancelada_motivo.replace(/\.$/, '')}. Sus pagos se pueden volver a generar, con folios nuevos.</Alert>
	if (d.estado === 'cerrada') return <Alert severity="success" sx={{ mb: 2 }}><strong>Son las fichas oficiales de {mes}.</strong> La entrega la cerró {d.cerrada_por} el {cuandoFue(d.cerrada_en)}. No se puede cambiar nada y sus pagos no pueden ir en otra entrega.</Alert>
	if (d.estado === 'reabierta') return <Alert severity="warning" sx={{ mb: 2 }}><strong>Abierta para corregirla desde el {cuandoFue(d.reabierta_en)}.</strong> Corrige lo que haga falta, vuelve a hacer las fichas que cambiaron y ciérrala otra vez.</Alert>
	return <Alert severity="info" sx={{ mb: 2 }}><strong>Se está preparando: todavía no se cierra.</strong> {d.estado === 'con_fallas' ? 'Completa lo que falta y vuelve a intentarlo. Con todas completas, la entrega queda cerrada sola.' : 'Se comprueba que todas tengan sus fotos y queda cerrada sola. Sus PDF se hacen después.'}</Alert>
}
Estado.propTypes = { d: PropTypes.object.isRequired }

const Entrega = ({ ctx, id, url, poner, puede }) => {
	const [vuelta, setVuelta] = useState(0)
	const { data: d, error, recargar } = useLectura(`${id}|${vuelta}`, () => entregaRequest(id), { base: id, falla: 'No se pudo cargar la entrega.' })
	const [avance, setAvance] = useState(null)
	const inicio = useRef(null) // desde cuándo se mide el ritmo
	const [pdf, setPdf] = useState(null) // { cuenta, version }
	const [pide, setPide] = useState(null) // qué diálogo está abierto
	const [cambios, setCambios] = useState(null)
	const [accion, setAccion] = useState({})
	const [recorrido, setRecorrido] = useState([])
	const excel = useDescarga()
	const recibo = useRecibo(id, `${vuelta}`, ['cerrada', 'reabierta'].includes(d?.estado))
	const [marcando, setMarcando] = useState(null) // { tipo, una } o { quitar, cuenta }
	const refrescar = () => { setAvance(null); setVuelta((v) => v + 1) }
	const va = { ...d, ...avance } // el avance se pregunta cada pocos segundos
	const haciendo = va.haciendo ?? 0
	const pdfs = va.pdf_haciendo ?? 0
	const reabierta = d?.estado === 'reabierta'
	useAvance(haciendo > 0 || pdfs > 0, () => avanceEntregaRequest(id), (a) => {
		if (!a.haciendo) inicio.current ??= { t: Date.now(), listas: a.listas }
		if (!a.haciendo && !a.pdf_haciendo) { inicio.current = null; return refrescar() }
		setAvance(a)
		if (a.estado !== d.estado || (d.haciendo && !a.haciendo)) setVuelta((v) => v + 1) // ya se cerró, o ya se sabe qué falta
	}, pdfs > 500 ? 10000 : 2000)
	const con = async (cual, fn) => {
		setAccion({ cual })
		try { await fn(); setAccion({}) } catch (e) { setAccion({ error: mensajeDeError(e, 'No se pudo completar.') }) }
	}
	const buscarCambios = () => con('cambios', async () => { const { data } = await cambiosEntregaRequest(id); setCambios(data); return data })
	// Reabierta: los cambios se buscan solos al abrirla, al regresar de corregir una cuenta y al terminar de volver a hacer fichas.
	const buscar = useRef(buscarCambios)
	buscar.current = buscarCambios
	useEffect(() => { if (reabierta && !haciendo && !url.completar) buscar.current() }, [reabierta, haciendo > 0, vuelta]) // eslint-disable-line react-hooks/exhaustive-deps
	const alCambiar = useAlRegresar(url.completar, refrescar)
	if (error) return error.status === 404 ? <EstadoPantalla icono={Inventory2OutlinedIcon} titulo="Esa entrega no existe" descripcion="Puede ser de otra plaza." accion={<Button variant="outlined" onClick={() => poner({ abierta: null })}>Ver las entregas</Button>} /> : <Alert severity="error" action={<Button color="inherit" size="small" onClick={recargar}>Reintentar</Button>}>{error.mensaje}</Alert>
	if (!d) return <EsqueletoTabla columnas={6} />
	// Con la dirección escrita a mano: nunca se ve ni se corrige una entrega bajo el nombre de otra plaza.
	if (Number(d.id_plaza) !== Number(ctx.idPlaza) || Number(d.id_servicio) !== Number(ctx.idServicio)) return <EstadoPantalla icono={Inventory2OutlinedIcon} titulo="Esa entrega es de otra plaza o servicio" descripcion="Elige su plaza y su servicio en el menú y búscala en Entregas." accion={<Button variant="outlined" onClick={() => poner({ abierta: null })}>Ver las entregas</Button>} />

	const cancelada = d.estado === 'cancelada'
	const fallidas = d.cuentas.filter((f) => f.falla && !f.congelada) // les falta algo: la entrega no se cierra
	const sinPdf = d.cuentas.filter((f) => f.falla && f.congelada) // ya son oficiales; solo falta su PDF
	const seCorrige = reabierta || d.estado === 'con_fallas'
	const puedeCompletar = seCorrige && puede('pagos_validos_beta', 'read')
	if (url.completar && puedeCompletar) {
		const lista = recorrido.length ? recorrido : d.cuentas
		const suya = d.cuentas.find((f) => f.cuenta === url.completar)
		return <Completar filtros={{ idPlaza: d.id_plaza, idServicio: d.id_servicio, procesos: d.procesos.split(',').map(Number), dias: d.dias, desde: d.desde, hasta: d.hasta }} cuenta={url.completar} visita={suya?.fecha_gestion} lista={lista}
			nota={suya?.falla ? `${suya.falla.que} ${suya.falla.hacer} Al volver, toca “Volver a intentar”.` : 'Al volver a la entrega, esta ficha se revisa sola: si cambió algo que se imprime, sale en la lista de las que hay que volver a hacer.'}
			onIr={(f) => poner({ completar: f.cuenta })} onVolver={() => poner({ completar: null })} onCambio={alCambiar} />
	}
	const completar = (f, lista) => { setRecorrido(lista); poner({ completar: f.cuenta, cuenta: null }, { nuevo: true }) }
	const marcaDe = new Map((recibo.data?.fichas ?? []).map((f) => [f.cuenta, f]))
	const marca = puede('fichas_beta_recibo', 'create') && d.estado === 'cerrada'
	const cambioDe = new Map((cambios?.cambios ?? []).map((c) => [c.cuenta, c]))
	const porHacer = (cambios?.cambios ?? []).filter((c) => c.tipo === 'datos').map((c) => c.cuenta)
	const corrige = reabierta && !haciendo && puede('fichas_beta', 'update')
	const filtros = [['', 'Todas', () => true], ['fallas', 'Les falta algo', (f) => Boolean(f.falla) && !f.congelada], ['pdf', 'Su PDF no salió', (f) => Boolean(f.falla) && f.congelada], ['cambiaron', 'Cambiaron después', (f) => cambioDe.has(f.cuenta)], ['corregidas', 'Corregidas', (f) => f.version > 1]].map((x) => [...x, d.cuentas.filter(x[2]).length]).filter(([k, , , n]) => !k || n)
	const [ver, , cumple] = filtros.find(([k]) => k === (url.ver ?? '')) ?? filtros[0]
	const lista = buscarEn(d.cuentas.filter(cumple), url.q)
	const pagina = Math.min(url.pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)))
	const abierta = url.cuenta ? d.cuentas.find((f) => f.cuenta === url.cuenta) : null
	const pedirSe = !cancelada && !d.solicitud && !haciendo && puede('fichas_beta_cierre', 'create')
	const queVa = enQueVa({ ...d, ...(recibo.data ? contar(recibo.data.fichas) : {}) })
	const recibida = yaLaRecibio({ ...d, ...(recibo.data ? contar(recibo.data.fichas) : {}) })
	const loMarcado = () => { setMarcando(null); setVuelta((v) => v + 1) }
	const listo = () => { setPide(null); setCambios(null); refrescar() }
	const cambiaron = cambios?.cambios.length ?? 0
	const nota = recibida && <Alert severity="warning" sx={{ mb: 1.5 }}>{recibida}</Alert>
	const comunes = { onCerrar: () => setPide(null), onListo: listo }
	return (
		<>
			<Accion onClick={() => poner({ abierta: null, cuenta: null, ver: null, pagina: null, q: null }, { nuevo: true })} sx={{ mb: 1 }}>‹ Entregas</Accion>
			{d.solicitud && <Solicitud s={d.solicitud} onAprobar={() => setPide('aprobar')} onRechazar={() => setPide('rechazar')} onRetirar={() => setPide('retirar')} />}
			<Tarjeta id="entrega" titulo={`${fichas(d.fichas)} de ${nombreMes(d.mes)}`} descripcion={`${folios(d)}. ${d.fichas === 1 ? 'La' : 'Las'} generó ${d.quien} el ${cuandoFue(d.creado_en)}.`} acciones={<ChipEstado tipo={queVa[0]}>{queVa[1]}</ChipEstado>}>
				<Estado d={d} />
				<Box component="dl" sx={{ m: 0, mb: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, auto)' }, justifyContent: 'start', columnGap: 5, rowGap: 1.5, ...tnum }}>
					{[['Monto pagado', pesos(d.monto)], ...(d.honorarios === undefined ? [] : [[`Honorarios (${porciento(d.porcentaje)})`, pesos(d.honorarios)], ['IVA', pesos(d.iva)]])].map(([a, b]) => <div key={a}><Box component="dt" sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{a}</Box><Box component="dd" sx={{ m: 0, fontSize: letra.destacado, fontWeight: 500, color: colores.tinta }}>{b}</Box></div>)}
				</Box>
				{haciendo > 0 && (
					<Box sx={{ mb: 2 }}>
						<Typography role="status" sx={{ color: colores.tinta, mb: 1, ...tnum }}>{reabierta ? `Se ${haciendo === 1 ? 'está comprobando 1 ficha corregida' : `están comprobando ${numero(haciendo)} fichas corregidas`}.` : `Comprobadas ${numero(va.congeladas)} de ${fichas(d.fichas)}. Puedes salir de la pantalla: sigue sola.`}</Typography>
						<LinearProgress {...(reabierta ? {} : { variant: 'determinate', value: (va.congeladas / d.fichas) * 100 })} aria-label="Avance de la comprobación" />
					</Box>
				)}
				{!haciendo && pdfs > 0 && !cancelada && (
					<Box data-ayuda="fichas-pdf" sx={{ mb: 2 }}>
						<Typography role="status" sx={{ color: colores.tinta, mb: 1, ...tnum }}>PDF listos: {numero(va.listas)} de {numero(d.fichas)}.{avance ? cuantoFalta(inicio.current, { listas: va.listas, haciendo: pdfs }) : ''} Puedes salir de la pantalla: siguen solos.{va.pdf_fallas > 0 ? ` ${plural(va.pdf_fallas, 'no salió', 'no salieron')}: al terminar los demás verás por qué.` : ''}</Typography>
						<LinearProgress variant="determinate" value={(va.listas / d.fichas) * 100} aria-label="Avance de los PDF" />
					</Box>
				)}
				{sinPdf.length > 0 && !cancelada && !haciendo && !pdfs && <Fallas sonPdf cerrada={d.estado === 'cerrada'} fallas={sinPdf.map((f) => ({ ...f, ...f.falla }))} puedeReintentar={puede('fichas_beta', 'create')} ocupado={accion.cual === 'reintentar'} onReintentar={() => con('reintentar', async () => { await reintentarRequest(id); refrescar() })} />}
				{fallidas.length > 0 && !cancelada && !haciendo && <Fallas fallas={fallidas.map((f) => ({ ...f, ...f.falla }))} puedeCompletar={puedeCompletar} puedeReintentar={puede('fichas_beta', 'create')} ocupado={accion.cual === 'reintentar'} onCompletar={(f) => completar(f, fallidas)} onReintentar={() => con('reintentar', async () => { await reintentarRequest(id); refrescar() })} />}
				{corrige && (
					<Box data-ayuda="fichas-corregir" sx={{ border: `1px solid ${colores.linea}`, borderRadius: 1, p: 2, mb: 2 }}>
						<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta }}>Corregir la entrega</Typography>
						<Typography role="status" sx={{ color: colores.texto2, mt: 0.5, ...tnum }}>
							{accion.cual === 'cambios' ? 'Revisando qué cambió…' : !cambios ? 'Todavía no se ha revisado qué cambió.' : porHacer.length ? `${plural(porHacer.length, 'ficha cambió', 'fichas cambiaron')} desde que se ${porHacer.length === 1 ? 'hizo' : 'hicieron'}. Al volver a ${porHacer.length === 1 ? 'hacerla conserva su folio' : 'hacerlas conservan sus folios'} y la anterior se guarda.` : 'Ninguna ficha tiene cambios por imprimir. Toca una cuenta de la lista para corregir sus fotos, su ubicación o la posición del predio.'}
						</Typography>
						{cambios && cambiaron > porHacer.length && <Typography sx={{ color: colores.aviso, mt: 0.5 }}>{plural(cambiaron - porHacer.length, 'ficha tiene', 'fichas tienen')} diferencias en sus pagos. Eso no se corrige aquí: ábrelas en “Cambiaron después” para ver cuáles.</Typography>}
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
							{porHacer.length > 0 && <Button variant="contained" onClick={() => setPide('corregir')}>{porHacer.length === 1 ? 'Volver a hacer la que cambió' : `Volver a hacer las ${porHacer.length} que cambiaron`}</Button>}
							<Button variant={porHacer.length ? 'outlined' : 'contained'} disabled={fallidas.length > 0} onClick={() => setPide('cerrar')}>Cerrar la entrega otra vez</Button>
						</Box>
					</Box>
				)}
				{accion.error && <Alert severity="error" sx={{ mt: 2 }}>{accion.error}</Alert>}
			</Tarjeta>
			{['cerrada', 'reabierta'].includes(d.estado) && <Tarjeta id="entrega-recibo" titulo="¿Ya las recibió el municipio?" sx={{ mt: 2 }}><Recibo e={d} lectura={recibo} partes={va.partes ?? []} puede={puede} onCambio={loMarcado} onAlDia={recibo.recargar} titulo={false} /></Tarjeta>}
			{['cerrada', 'reabierta'].includes(d.estado) && puede('fichas_beta', 'export') && (
				<Tarjeta id="entrega-archivos" titulo="Entregar en digital" sx={{ mt: 2 }}>
					<Box data-ayuda="fichas-descargar" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
						<BotonesZip partes={haciendo > 0 ? [] : va.partes ?? []} pedir={(n) => zipEntregaRequest(id, n)} nombre={`Fichas ${d.mes}`} disabled={haciendo > 0 || !va.listas} />
						<Button variant="outlined" disabled={excel.bajando || haciendo > 0} onClick={() => excel.bajar(() => excelEntregaRequest(id), `Fichas ${d.mes}.xlsx`)}>{excel.bajando ? 'Descargando…' : 'Descargar la relación (Excel)'}</Button>
					</Box>
					{excel.error && <Alert severity="error" sx={{ mt: 2 }}>{excel.error}</Alert>}
				</Tarjeta>
			)}
			{d.estado === 'cerrada' && puede('fichas_beta', 'export') && va.listas > 0 && <Tarjeta id="entrega-papel" titulo="Entregar en papel" sx={{ mt: 2 }}><Imprimir id={id} mes={d.mes} partes={va.partes ?? []} /></Tarjeta>}
			{(d.estado === 'cerrada' || pedirSe) && (
				<Tarjeta id="entrega-corregir" titulo="¿Hay que corregir algo?" descripcion={d.estado === 'cerrada' ? 'Para corregir una ficha hay que pedir que se reabra la entrega. Lo aprueba otra persona.' : undefined} sx={{ mt: 2 }}>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, rowGap: 1, alignItems: 'center' }}>
						{d.estado === 'cerrada' && <Button variant="outlined" disabled={Boolean(accion.cual)} onClick={buscarCambios}>{accion.cual === 'cambios' ? 'Revisando…' : 'Buscar cambios'}</Button>}
						{pedirSe && (
							<Box data-ayuda="fichas-pedir" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
								{d.estado === 'cerrada' && <Accion onClick={() => setPide('reapertura')}>Pedir reabrirla para corregirla…</Accion>}
								<Accion onClick={() => setPide('cancelacion')}>Pedir cancelarla…</Accion>
							</Box>
						)}
					</Box>
					{cambios && !reabierta && <Alert severity={cambiaron ? 'warning' : 'success'} sx={{ mt: 2 }} action={cambiaron ? <Button color="inherit" size="small" onClick={() => poner({ ver: 'cambiaron', pagina: null })}>{cambiaron === 1 ? 'Verla' : 'Verlas'}</Button> : null}>{cambiaron ? `${plural(cambiaron, 'ficha cambió', 'fichas cambiaron')} desde que se cerró. Lo entregado no se mueve: si hay que corregirlo, pide reabrir la entrega.` : `Ninguna de las ${numero(cambios.revisadas)} fichas ha cambiado desde que se hicieron.`}</Alert>}
				</Tarjeta>
			)}
			<Tarjeta id="entrega-lista" titulo="Ficha por ficha" descripcion={seCorrige ? 'Toca una cuenta para ver su ficha o corregirla.' : 'Toca una cuenta para ver su ficha.'} acciones={<Buscador valor={url.q} onCambio={(q) => poner({ q, pagina: null })} />} sx={{ mt: 2 }}>
				{filtros.length > 1 && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>{filtros.map(([k, t, , n]) => <Pill key={k} texto={t} conteo={numero(n)} activo={k === ver} onClick={() => poner({ ver: k, pagina: null })} />)}</Box>}
				{!lista.length && <Typography role="status" sx={{ color: colores.texto2, py: 2 }}>Ninguna ficha de esta entrega tiene esa cuenta ni ese folio.</Typography>}
				{lista.length > 0 && <TableContainer sx={tablaEnTarjeta}>
					<Table size="small" aria-label="Fichas de la entrega" sx={{ ...compacta, minWidth: 680 }}>
						<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Cuenta</TableCell><TableCell>Folio</TableCell><TableCell>Gestor</TableCell><TableCell sx={celda}>Monto pagado</TableCell><TableCell>Estado</TableCell></TableRow></TableHead>
						<TableBody>
							{lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map((f) => (
								<TableRow key={f.cuenta} hover sx={filaSolida}>
									<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap', ...tnum }}><Accion onClick={() => poner({ cuenta: f.cuenta }, { nuevo: true })} sx={{ minHeight: 24 }}>{f.cuenta}</Accion></TableCell>
									<TableCell sx={tnum}>{folio4(f.consecutivo)}{f.version > 1 ? ', corregida' : ''}</TableCell>
									<TableCell>{f.gestor}</TableCell>
									<TableCell sx={celda}>{pesos(f.total)}</TableCell>
									<TableCell>{cambioDe.has(f.cuenta) ? <ChipEstado tipo="advertencia">Cambió después</ChipEstado> : <ChipEstado tipo={comoVa(f, marcaDe.get(f.cuenta))[0]}>{comoVa(f, marcaDe.get(f.cuenta))[1]}</ChipEstado>}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>}
				<Paginas pagina={pagina} porPagina={POR_PAGINA} total={lista.length} que="fichas" onPagina={(n) => poner({ pagina: n > 1 ? n : null })} />
			</Tarjeta>
			<Plegada id="entrega-con-que" titulo="Con qué se hicieron">
				<Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '220px minmax(0, 1fr)' }, columnGap: 2, rowGap: 0.75, ...tnum }}>
					{[['Días que cuentan después de la visita', enDias(d.dias)], [d.procesos_nombres.length === 1 ? 'Proceso' : 'Procesos', enLista(d.procesos_nombres)], ['Calidad de las fotos', conMayuscula(nombreCalidad(d.calidad_foto))], ...(d.formato ? [['Formato', String(d.formato)]] : [])].map(([a, b]) => <Box key={a} sx={{ display: 'contents' }}><Box component="dt" sx={{ color: colores.texto2 }}>{a}</Box><Box component="dd" sx={{ m: 0, color: colores.tinta }}>{b}</Box></Box>)}
				</Box>
			</Plegada>
			<Historial historial={d.historial} />
			{abierta && <Ficha entrega={d} f={abierta} cambio={cambioDe.get(abierta.cuenta)} marca={marcaDe.get(abierta.cuenta)} onMarcar={marca ? (tipo) => setMarcando({ tipo, una: abierta }) : undefined} onQuitar={puede('fichas_beta_recibo', 'create') && !cancelada ? (tipo) => setMarcando({ quitar: tipo, cuenta: abierta.cuenta }) : undefined} onPdf={(v) => setPdf({ cuenta: abierta.cuenta, version: v?.version ?? null, anterior: v && v.version !== abierta.vigente ? diaDe(v.cuando) : null, folio: folio4(abierta.consecutivo) })} onRegenerar={corrige ? () => setPide('una') : undefined} onCompletar={puedeCompletar ? () => completar(abierta, lista) : undefined} onCerrar={() => poner({ cuenta: null })} />}
			{pdf && <VisorPdf titulo={`Folio ${pdf.folio}, cuenta ${pdf.cuenta}${pdf.anterior ? `, la del ${pdf.anterior}` : ''}`} nombre={`${Number(pdf.folio)}_${pdf.cuenta}${pdf.anterior ? ` del ${pdf.anterior}` : ''}.pdf`} pedir={() => pdfFichaRequest(id, pdf.cuenta, pdf.version)} onCerrar={() => setPdf(null)} />}
			{marcando?.tipo && <Marcar id={id} tipo={marcando.tipo} una={marcando.una} lista={recibo.data?.fichas ?? []} visto={recibo.data?.visto} partes={[]} desde={d.creado_en.slice(0, 10)} onCerrar={() => setMarcando(null)} onListo={loMarcado} onAlDia={recibo.recargar} />}
			{marcando?.quitar && <Deshacer id={id} que={{ cuenta: marcando.cuenta, tipo: marcando.quitar }} tipo={marcando.quitar} cuantas={1} onCerrar={() => setMarcando(null)} onListo={loMarcado} onAlDia={recibo.recargar} />}
			{pide === 'una' && abierta && <Confirmar titulo={`Volver a hacer la ficha ${folio4(abierta.consecutivo)}`} boton="Volver a hacerla" hacer={() => corregirRequest(id, [abierta.cuenta])} {...comunes}>Sale con los datos de hoy y el mismo folio. Los pagos y el porcentaje no cambian. La de ahora se guarda.</Confirmar>}
			{pide === 'corregir' && <Confirmar titulo={`Volver a hacer ${fichas(porHacer.length)}`} boton={`Volver a hacer ${fichas(porHacer.length)}`} hacer={() => corregirRequest(id, porHacer)} {...comunes}>Solo las que cambiaron. Salen con los datos de hoy y sus mismos folios. Los pagos y el porcentaje no cambian. Las de ahora se guardan.</Confirmar>}
			{pide === 'cerrar' && <Confirmar titulo="Cerrar la entrega otra vez" boton="Cerrar la entrega" hacer={() => cerrarRequest(id)} {...comunes}>{porHacer.length > 0 && <Alert severity="warning" sx={{ mb: 1.5 }}>{plural(porHacer.length, 'ficha cambió', 'fichas cambiaron')} y no {porHacer.length === 1 ? 'se ha vuelto' : 'se han vuelto'} a hacer. Se {porHacer.length === 1 ? 'quedaría' : 'quedarían'} como {porHacer.length === 1 ? 'está' : 'están'}.</Alert>}Vuelve a ser la entrega oficial de {nombreMes(d.mes)}. Ya no se podrá cambiar nada sin pedir que se reabra.</Confirmar>}
			{pide === 'reapertura' && <Confirmar titulo={`Pedir que se reabra la entrega de ${nombreMes(d.mes)}`} etiqueta="Qué hay que corregir" boton="Pedir que se reabra" hacer={(m) => pedirRequest(id, 'reapertura', m)} {...comunes}>{nota}Lo tiene que aprobar otra persona. Mientras, todo sigue igual. Al aprobarse, se corrigen los datos y se vuelven a hacer solo las fichas que cambien, con su mismo folio.</Confirmar>}
			{pide === 'cancelacion' && <Confirmar titulo={`Pedir que se cancele la entrega de ${nombreMes(d.mes)}`} etiqueta="Por qué hay que cancelarla" boton="Pedir que se cancele" hacer={(m) => pedirRequest(id, 'cancelacion', m)} {...comunes}>{nota}Lo tiene que aprobar otra persona. Al aprobarse, las {fichas(d.fichas)} dejan de contar y sus pagos se pueden volver a generar con folios nuevos. No se puede deshacer.</Confirmar>}
			{pide === 'aprobar' && d.solicitud && <Confirmar titulo={d.solicitud.tipo === 'reapertura' ? 'Aprobar que se reabra' : 'Aprobar que se cancele'} etiqueta="Comentario (opcional)" obligatorio={false} boton={d.solicitud.tipo === 'reapertura' ? 'Aprobar y reabrir' : 'Aprobar y cancelar la entrega'} hacer={(m) => aprobarRequest(id, m)} {...comunes}>{nota}{d.solicitud.tipo === 'reapertura' ? 'Se podrán corregir sus datos y volver a hacer las fichas que cambien, con su mismo folio. Lo que ya se imprimió se guarda.' : `Las ${fichas(d.fichas)} dejan de contar y sus pagos se pueden volver a generar. Sus folios no se vuelven a usar. No se puede deshacer.`}</Confirmar>}
			{pide === 'rechazar' && d.solicitud && <Confirmar titulo="No aprobar" etiqueta="Por qué no" boton="No aprobar" hacer={(m) => rechazarRequest(id, m)} {...comunes}>La entrega se queda como está. {d.solicitud.quien} verá tu respuesta.</Confirmar>}
			{pide === 'retirar' && d.solicitud && <Confirmar titulo="Retirar lo que pediste" boton="Retirarlo" hacer={() => retirarRequest(id)} {...comunes}>La entrega se queda como está y ya nadie tendrá que decidir.</Confirmar>}
		</>
	)
}
Entrega.propTypes = { ctx: PropTypes.object.isRequired, id: PropTypes.string.isRequired, url: PropTypes.object.isRequired, poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired }

export default Entrega
