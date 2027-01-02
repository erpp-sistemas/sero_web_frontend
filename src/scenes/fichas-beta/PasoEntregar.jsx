// S18 Fichas (beta), paso 4: entregarlas. Por cada entrega del mes, los archivos en digital, lo que se imprime y qué ya recibió y firmó el municipio. Antes de generar, solo la hoja para revisar la impresora.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, LinearProgress, Skeleton, Typography } from '@mui/material'
import { avanceEntregaRequest, excelEntregaRequest, zipEntregaRequest } from '../../api/fichasBeta'
import { Tarjeta } from '../../components/piezas'
import { colores, letra } from '../../tema/nombres'
import { Accion } from '../tableros/gerente/piezas'
import Imprimir from './Imprimir'
import PruebaImpresion from './PruebaImpresion'
import Recibo from './Recibo'
import { contar, fichas, folio4, nombreMes, numero, plural, tnum, useAvance, useDescarga, useLectura, useRecibo } from './comun'
import { BotonesZip } from './piezas'
import { seHace, soloMes, todasDelMes, vivas } from './pasos'

const Parte = ({ titulo, children }) => <Box sx={{ borderTop: `1px solid ${colores.linea}`, mt: 2.5, pt: 2 }}><Typography component="h3" sx={{ fontWeight: 600, color: colores.tinta }}>{titulo}</Typography>{children}</Box>
Parte.propTypes = { titulo: PropTypes.string.isRequired, children: PropTypes.node }

// onSeguir: al marcar la última, el mes pasaría solo a otro paso; quien está marcando se queda aquí.
// Las tres partes de entregar: en digital, en papel y lo que ya recibió y firmó el municipio.
const Archivos = ({ e, puede, onAbrir, onMarcas, onSeguir }) => {
	const { data, error, recargar } = useLectura(`entrega|${e.id_entrega}|${e.estado}`, () => avanceEntregaRequest(e.id_entrega), { base: String(e.id_entrega), falla: 'No se pudieron leer los archivos de la entrega.' })
	const [nuevo, setNuevo] = useState(null)
	const excel = useDescarga()
	const [vuelta, setVuelta] = useState(0)
	const recibo = useRecibo(e.id_entrega, `${e.estado}|${vuelta}`)
	const baja = puede('fichas_beta', 'export')
	const a = nuevo ?? data
	const haciendo = a?.pdf_haciendo ?? 0
	const cuentas = recibo.data?.fichas
	useEffect(() => { if (cuentas) onMarcas(e.id_entrega, contar(cuentas)) }, [cuentas]) // eslint-disable-line react-hooks/exhaustive-deps
	useAvance(haciendo > 0, () => avanceEntregaRequest(e.id_entrega), setNuevo, haciendo > 500 ? 10000 : 2000)
	if (error) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={recargar}>Reintentar</Button>}>{error.mensaje}</Alert>
	if (!a) return <Skeleton variant="rounded" height={120} aria-label="Cargando los archivos" />
	return (
		<>
			<Box data-ayuda="fichas-digital">
				<Typography component="h3" sx={{ fontWeight: 600, color: colores.tinta }}>1. Entregar en digital</Typography>
				{haciendo > 0 && (
					<Box sx={{ my: 1 }}>
						<Typography role="status" sx={{ color: colores.texto2, mb: 1, ...tnum }}>PDF listos: {numero(a.listas)} de {numero(e.fichas)}. Puedes salir de la pantalla: siguen solos.</Typography>
						<LinearProgress variant="determinate" value={(a.listas / e.fichas) * 100} aria-label="Avance de los PDF" />
					</Box>
				)}
				{!haciendo && a.pdf_fallas > 0 && <Alert severity="warning" sx={{ my: 1 }} action={<Button color="inherit" size="small" sx={{ whiteSpace: 'nowrap' }} onClick={onAbrir}>{a.pdf_fallas === 1 ? 'Ver cuál' : 'Ver cuáles'}</Button>}>{plural(a.pdf_fallas, 'PDF no salió', 'PDF no salieron')}.</Alert>}
				{!baja && <Typography sx={{ color: colores.texto2 }}>Para descargarlas o imprimirlas, pide a un administrador el permiso “Fichas (beta) · Descargar”.</Typography>}
				{baja && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
					<BotonesZip principal partes={a.partes ?? []} pedir={(n) => zipEntregaRequest(e.id_entrega, n)} nombre={`Fichas ${e.mes}`} disabled={!a.listas} />
					<Button variant="outlined" disabled={excel.bajando} onClick={() => excel.bajar(() => excelEntregaRequest(e.id_entrega), `Fichas ${e.mes}.xlsx`)}>{excel.bajando ? 'Descargando…' : 'Descargar la relación (Excel)'}</Button>
				</Box>}
				{excel.error && <Alert severity="error" sx={{ mt: 1 }}>{excel.error}</Alert>}
			</Box>
			{baja && e.estado === 'cerrada' && a.listas > 0 && <Parte titulo="2. Entregar en papel"><Imprimir id={e.id_entrega} mes={e.mes} partes={a.partes ?? []} /></Parte>}
			<Parte titulo={`${baja && e.estado === 'cerrada' && a.listas > 0 ? 3 : 2}. ¿Ya las recibió el municipio?`}>
				<Recibo e={e} lectura={recibo} partes={a.partes ?? []} puede={puede} onCambio={() => { onSeguir(); setVuelta((v) => v + 1) }} onAlDia={() => { onSeguir(); recibo.recargar() }} titulo={false} />
			</Parte>
		</>
	)
}
Archivos.propTypes = { e: PropTypes.object.isRequired, puede: PropTypes.func.isRequired, onAbrir: PropTypes.func.isRequired, onMarcas: PropTypes.func.isRequired, onSeguir: PropTypes.func.isRequired }

const PasoEntregar = ({ ctx, d, poner, puede, onEntrega, onMarcas }) => {
	const hechas = vivas(d).filter((e) => !seHace(e))
	const baja = puede('fichas_beta', 'export')
	if (!hechas.length) {
		return (
			<>
				<Tarjeta id="paso-entregar" data-ayuda="fichas-entregar" titulo="¿Ya se pueden entregar?" descripcion={baja ? 'Todavía no hay fichas que entregar. Mientras, puedes revisar la impresora.' : 'Todavía no hay fichas que entregar.'} />
				{baja && <PruebaImpresion ctx={ctx} mes={d.mes} />}
			</>
		)
	}
	const { pendientes } = todasDelMes(d)
	const incompletas = d.conteos.incompletas.fichas
	const fuera = pendientes === 1 ? 'Quedó 1 ficha fuera.' : `Quedaron ${fichas(pendientes)} fuera.`
	const queHacer = incompletas ? `${pendientes === 1 ? 'Complétala' : 'Complétalas'} y genera otra entrega de ${soloMes(d.mes)}.` : `Genera otra entrega de ${soloMes(d.mes)}.`
	return (
		<>
			{hechas.map((e, i) => (
				<Tarjeta key={e.id_entrega} id={`paso-entregar-${e.id_entrega}`} data-ayuda={i ? undefined : 'fichas-entregar'} sx={{ mb: 2 }}
					titulo={e.fichas === 1 ? `La ficha de ${nombreMes(d.mes)} está generada, con el folio ${folio4(e.folio_desde)}.` : `Las ${fichas(e.fichas)} de ${nombreMes(d.mes)} están generadas, con los folios ${folio4(e.folio_desde)} a ${folio4(e.folio_hasta)}.`}>
					{e.estado === 'reabierta' && <Alert severity="warning" sx={{ mb: 2 }} action={<Button color="inherit" size="small" sx={{ whiteSpace: 'nowrap' }} onClick={() => onEntrega(e.id_entrega)}>Seguir corrigiendo</Button>}>Está abierta para corregirla. Para imprimirla, primero hay que volver a cerrarla.</Alert>}
					<Archivos e={e} puede={puede} onAbrir={() => onEntrega(e.id_entrega)} onMarcas={onMarcas} onSeguir={() => poner({ paso: 'entregar' })} />
					<Typography component="div" sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 2 }}>Para ver cada ficha, corregirla o saber qué ha pasado: <Accion onClick={() => onEntrega(e.id_entrega)} sx={{ minHeight: 24 }}>Abrir la entrega</Accion></Typography>
				</Tarjeta>
			))}
			{pendientes > 0 && <Alert severity="info" action={<Button color="inherit" size="small" sx={{ whiteSpace: 'nowrap' }} onClick={() => poner({ paso: incompletas ? 'completar' : 'generar', ver: null }, { nuevo: true })}>{incompletas ? pendientes === 1 ? 'Completarla' : 'Completarlas' : 'Ir a Generar'}</Button>}>{fuera} {queHacer}</Alert>}
		</>
	)
}
PasoEntregar.propTypes = { ctx: PropTypes.object.isRequired, d: PropTypes.object.isRequired, poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired, onEntrega: PropTypes.func.isRequired, onMarcas: PropTypes.func.isRequired }

export default PasoEntregar
