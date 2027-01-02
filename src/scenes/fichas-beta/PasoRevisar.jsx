// S18 Fichas (beta), paso 2: cómo van a quedar. No es obligatorio. "Prepararlas todas en PDF" las hace con la marca PRUEBA y se borran a las 24 horas; "Revisar
// las que faltan" recorre sus fotos con la misma revisión de Pagos válidos (beta).
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, LinearProgress, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import { avancePruebaRequest, detenerPruebaRequest, pdfPruebaRequest, prepararRequest, pruebasRequest, reintentarPruebaRequest, zipPruebaRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { Pill, Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import { colores, letra } from '../../tema/nombres'
import { celda } from '../tableros/gerente/comun'
import { Accion, Paginas } from '../tableros/gerente/piezas'
import { ChipEstado } from '../usuarios/componentes/comunes'
import { enMexico, fecha, fichas, numero, pesos, plural, tnum, useAvance } from './comun'
import { Cuenta } from './PasoCompletar'
import Fallas from './Fallas'
import { BotonesZip, VisorPdf } from './piezas'

const POR_PAGINA = 50
const MUCHAS = 1000 // desde cuántas se avisa que cada una usa un mapa

const PasoRevisar = ({ ctx, d, url, poner, puede, onRevision }) => {
	const listas = useMemo(() => d.cuentas.filter((f) => !f.falta.length), [d])
	const sin = listas.filter((f) => f.revision !== 'revisada')
	const todas = d.cuentas
	const verRevision = puede('pagos_validos_beta', 'read')
	const [prueba, setPrueba] = useState(null) // la última de este mes, de quien la ve
	const [pidiendo, setPidiendo] = useState('')
	const [error, setError] = useState('')
	const [pdf, setPdf] = useState(null)
	const leer = async () => {
		const { data } = await pruebasRequest()
		const mia = data.pruebas.find((p) => p.modo === 'revisar' && p.parametros.mes === d.mes && p.parametros.place_id === ctx.idPlaza && p.parametros.service_id === ctx.idServicio)
		setPrueba(mia ? { ...mia, ...(await avancePruebaRequest(mia.id)).data } : null)
	}
	useEffect(() => { leer().catch(() => {}) }, [d.mes]) // eslint-disable-line react-hooks/exhaustive-deps
	const generando = prueba?.estado === 'generando'
	useAvance(generando, () => avancePruebaRequest(prueba.id), (a) => setPrueba((p) => ({ ...p, ...a })), (prueba?.pdf?.total ?? 0) > 500 ? 10000 : 2000)
	const con = async (cual, fn) => {
		setPidiendo(cual)
		setError('')
		try { await fn(); await leer() } catch (e) { setError(mensajeDeError(e, 'No se pudieron preparar los PDF.')) } finally { setPidiendo('') }
	}
	const hechas = new Set(prueba?.cuentas ?? [])
	const fijar = () => { if (url.paso !== 'revisar') poner({ paso: 'revisar' }) }
	const recorrer = (f, lista) => { fijar(); onRevision(f, lista) }
	const ver = url.ver === 'sin' && sin.length ? 'sin' : ''
	const lista = ver ? sin : listas
	const pagina = Math.min(url.pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)))
	const fallas = prueba?.pdf?.fallas ?? []
	// Lo preparado es de cuando se hizo: si cambió con qué se cuenta, ya no es lo que va a salir.
	const deAntes = prueba && (prueba.parametros.dias !== d.dias || prueba.parametros.procesos.join() !== d.procesos.join())
	return (
		<Tarjeta id="paso-revisar" data-ayuda="fichas-revisar" titulo="¿Cómo van a quedar las fichas?" descripcion={!listas.length ? 'Todavía no hay fichas listas para revisar.' : sin.length ? `Has revisado ${numero(listas.length - sin.length)} de ${numero(listas.length)}. Puedes generar sin revisarlas todas.` : 'Ya revisaste todas las fichas.'}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
				{sin.length > 0 && verRevision && <Button variant="contained" onClick={() => recorrer(sin[0], sin)}>{sin.length === 1 ? 'Revisar la que falta' : 'Revisar las que faltan'}</Button>}
				<Button variant="outlined" data-ayuda="fichas-preparar" disabled={Boolean(pidiendo) || generando || !todas.length} onClick={() => { fijar(); con('preparar', () => prepararRequest(ctx, d.mes)) }}>{pidiendo === 'preparar' ? 'Preparando…' : prueba && !generando ? 'Volver a prepararlas todas en PDF' : 'Prepararlas todas en PDF'}</Button>
				<Button variant={sin.length && verRevision ? 'text' : 'contained'} onClick={() => poner({ paso: 'generar', ver: null, pagina: null }, { nuevo: true })}>Seguir a Generar</Button>
			</Box>
			{todas.length > MUCHAS && <Alert severity="info" sx={{ mb: 2 }}>Cada ficha que ves usa un mapa del servicio de mapas, que tiene un límite al mes.</Alert>}
			{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
			{prueba?.pdf && (
				<Box sx={{ border: `1px solid ${colores.linea}`, borderRadius: 1, p: 2, mb: 2 }}>
					{generando ? (
						<>
							<Typography role="status" sx={{ color: colores.tinta, mb: 1, ...tnum }}>Preparadas {numero(prueba.pdf.listos)} de {fichas(prueba.pdf.total)}. Tardan unos minutos. Puedes salir de la pantalla. Se borran solas a las 24 horas.</Typography>
							<LinearProgress variant="determinate" value={prueba.pdf.total ? (prueba.pdf.listos / prueba.pdf.total) * 100 : 0} aria-label="Avance de los PDF" />
							<Button sx={{ mt: 1.5 }} variant="outlined" disabled={Boolean(pidiendo)} onClick={() => con('detener', () => detenerPruebaRequest(prueba.id))}>Detener</Button>
						</>
					) : (
						<>
							<Typography sx={{ color: colores.tinta, ...tnum }}>{prueba.estado === 'detenida' ? `Se detuvo con ${numero(prueba.pdf.listos)} de ${fichas(prueba.pdf.total)}.` : `${plural(prueba.pdf.listos, 'ficha preparada', 'fichas preparadas')} el ${enMexico(prueba.creada_en)}.`} Llevan la marca PRUEBA y no tienen folio. Se borran solas a las 24 horas.</Typography>
							{deAntes && <Typography sx={{ color: colores.aviso, mt: 0.5 }}>Se hicieron con otros días u otros procesos. Vuelve a prepararlas para ver cómo saldrán ahora.</Typography>}
							{prueba.pdf.sin_mapa > 0 && <Typography sx={{ color: colores.texto2, mt: 0.5 }}>{plural(prueba.pdf.sin_mapa, 'ficha salió sin mapa', 'fichas salieron sin mapa')}: el servicio de mapas no respondió. En la entrega se intenta hasta tenerlo.</Typography>}
							{prueba.pdf.listos > 0 && puede('fichas_beta', 'export') && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}><BotonesZip partes={prueba.partes ?? []} pedir={(n) => zipPruebaRequest(prueba.id, n)} nombre={`PRUEBA fichas ${d.mes}`} /></Box>}
							{fallas.length > 0 && <Box sx={{ mt: 2 }}><Fallas sonPdf fallas={fallas} puedeCompletar={verRevision} puedeReintentar ocupado={pidiendo === 'reintentar'} onCompletar={(f) => recorrer(todas.find((x) => x.cuenta === f.cuenta) ?? f, todas)} onReintentar={() => con('reintentar', () => reintentarPruebaRequest(prueba.id))} /></Box>}
						</>
					)}
				</Box>
			)}
			{listas.length > 0 && (
				<>
					{sin.length > 0 && sin.length < listas.length && <Box role="group" aria-label="Qué fichas ver" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}><Pill texto="Todas" conteo={numero(listas.length)} activo={!ver} onClick={() => poner({ ver: null, pagina: null })} /><Pill texto="Sin revisar" conteo={numero(sin.length)} activo={ver === 'sin'} onClick={() => poner({ ver: 'sin', pagina: null })} /></Box>}
					{!prueba?.pdf && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1 }}>Para ver cada ficha como va a salir, primero prepáralas en PDF.</Typography>}
					<TableContainer sx={tablaEnTarjeta}>
						<Table size="small" aria-label="Fichas listas" sx={{ ...compacta, minWidth: 680 }}>
							<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Cuenta</TableCell><TableCell>Gestor</TableCell><TableCell>Visita</TableCell><TableCell sx={celda}>Monto pagado</TableCell><TableCell>Revisión</TableCell><TableCell>Qué hacer</TableCell></TableRow></TableHead>
							<TableBody>
								{lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map((f) => (
									<TableRow key={f.cuenta} hover sx={filaSolida}>
										<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap', ...tnum }}><Cuenta cuenta={f.cuenta} puede={puede} /></TableCell>
										<TableCell>{f.gestor}</TableCell>
										<TableCell sx={{ whiteSpace: 'nowrap', ...tnum }}>{fecha(f.fecha_gestion)}</TableCell>
										<TableCell sx={celda}>{pesos(f.total)}</TableCell>
										<TableCell><ChipEstado tipo={f.revision === 'revisada' ? 'exito' : 'neutro'}>{f.revision === 'revisada' ? 'Revisada' : 'Sin revisar'}</ChipEstado></TableCell>
										<TableCell sx={{ whiteSpace: 'nowrap' }}>
											<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
												{hechas.has(f.cuenta) && <Accion onClick={() => setPdf(f.cuenta)} aria-label={`Ver la ficha de la cuenta ${f.cuenta}`}>Ver la ficha</Accion>}
												{verRevision && <Accion onClick={() => recorrer(f, lista)} aria-label={`Revisar las fotos de la cuenta ${f.cuenta}`}>Revisar fotos</Accion>}
											</Box>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
					<Paginas pagina={pagina} porPagina={POR_PAGINA} total={lista.length} que="fichas" onPagina={(n) => poner({ pagina: n > 1 ? n : null })} />
				</>
			)}
			{pdf && <VisorPdf titulo={`Cuenta ${pdf}. Así va a salir la ficha. Lleva la marca PRUEBA y no tiene folio.`} nombre={`PRUEBA ${pdf}.pdf`} pedir={() => pdfPruebaRequest(prueba.id, pdf)} onCerrar={() => setPdf(null)} />}
		</Tarjeta>
	)
}
PasoRevisar.propTypes = { ctx: PropTypes.object.isRequired, d: PropTypes.object.isRequired, url: PropTypes.object.isRequired, poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired, onRevision: PropTypes.func.isRequired }

export default PasoRevisar
