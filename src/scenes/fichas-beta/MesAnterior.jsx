// S18 Fichas (beta) › Entregas: un mes que se entregó antes de usar esta pantalla. Sus fichas salen tal como se guardaron entonces: no se vuelven a hacer ni se cambia nada.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import { mesAnteriorRequest, pdfAnteriorRequest, zipAnteriorRequest } from '../../api/fichasBeta'
import { Pill, Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import { colores, letra } from '../../tema/nombres'
import { celda } from '../tableros/gerente/comun'
import { Accion, Paginas } from '../tableros/gerente/piezas'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { buscarEn, fichas, folio4, nombreMes, numero, pesos, tnum, useLectura } from './comun'
import { diaDe } from './pasos'
import { Buscador, BotonesZip, VisorPdf } from './piezas'

const POR_PAGINA = 50
const unaAntes = (f) => f.anteriores.filter((a) => a.archivo).length === 1
const elDia = (cuando) => `${diaDe(cuando)} a las ${cuando.slice(11, 16)}`

// Una cuenta que se generó varias veces: cuál se está viendo y cómo ver las otras. cual: null es la última; si no, el lugar en f.anteriores.
const Veces = ({ f, cual, onVer }) => {
	const quedan = f.anteriores.map((a, i) => ({ ...a, i })).filter((a) => a.archivo)
	const perdidas = f.anteriores.length - quedan.length
	const a = cual === null ? null : f.anteriores[cual]
	const otras = quedan.filter((x) => x.i !== cual)
	return (
		<>
			<Typography sx={{ color: colores.tinta, ...tnum }}>Se generó {numero(f.anteriores.length + 1)} veces. {a ? `Esta es una anterior, del ${elDia(a.cuando)}.` : 'Esta es la última.'}{a && !f.archivo ? ' El archivo de la última ya no está guardado.' : ''}{!a && perdidas > 0 ? perdidas === 1 ? f.anteriores.length === 1 ? ' La anterior ya no está guardada.' : ' Una de las anteriores ya no está guardada.' : quedan.length ? ` ${numero(perdidas)} de las anteriores ya no están guardadas.` : ' Las anteriores ya no están guardadas.' : ''}</Typography>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, alignItems: 'center', ...tnum }}>
				{a && f.archivo && <Accion onClick={() => onVer(null)}>Ver la última</Accion>}
				{f.anteriores.length === 1 ? !a && otras.length > 0 && <Accion onClick={() => onVer(0)}>Ver la anterior</Accion> : otras.length > 0 && (
					<>
						<Typography sx={{ color: colores.texto2 }}>{a ? 'Ver otra:' : otras.length === 1 ? 'Ver la del:' : 'Ver las anteriores:'}</Typography>
						{otras.map((x) => <Accion key={x.i} aria-label={`Ver la del ${elDia(x.cuando)}`} onClick={() => onVer(x.i)}>{elDia(x.cuando)}</Accion>)}
					</>
				)}
			</Box>
		</>
	)
}
Veces.propTypes = { f: PropTypes.object.isRequired, cual: PropTypes.number, onVer: PropTypes.func.isRequired }

const MesAnterior = ({ ctx, mes, url, poner, puede }) => {
	const base = `${ctx.idPlaza}|${ctx.idServicio}|${mes}`
	const { data: d, error, recargar } = useLectura(base, () => mesAnteriorRequest(ctx, mes), { base, falla: 'No se pudieron cargar las fichas de ese mes.' })
	const [pdf, setPdf] = useState(null) // { f, cual }: la ficha abierta y cuál de las veces que se generó
	const volver = () => poner({ antes: null, ver: null, pagina: null, q: null }, { nuevo: true })
	if (error) return error.status === 404 ? <EstadoPantalla icono={Inventory2OutlinedIcon} titulo={error.mensaje} accion={<Button variant="outlined" onClick={volver}>Ver las entregas</Button>} /> : <Alert severity="error" action={<Button color="inherit" size="small" onClick={recargar}>Reintentar</Button>}>{error.mensaje}</Alert>
	if (!d) return <EsqueletoTabla columnas={5} />
	const soloSin = url.ver === 'sin_archivo' && d.sin_archivo > 0
	const lista = buscarEn(soloSin ? d.cuentas.filter((f) => !f.archivo) : d.cuentas, url.q)
	const repetidas = d.cuentas.filter((f) => f.anteriores).length
	const ver = (f) => setPdf({ f, cual: null })
	const pagina = Math.min(url.pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)))
	return (
		<>
			<Accion onClick={volver} sx={{ mb: 1 }}>‹ Entregas</Accion>
			<Tarjeta id="mes-anterior" titulo={`${fichas(d.fichas)} de ${nombreMes(mes)}`} descripcion="Se entregó antes de empezar a usar esta pantalla. Las fichas salen tal como se entregaron." acciones={<ChipEstado tipo="neutro">Ya se entregó</ChipEstado>}>
				<Box component="dl" sx={{ m: 0, mb: 2, ...tnum }}><Box component="dt" sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Monto pagado</Box><Box component="dd" sx={{ m: 0, fontSize: letra.destacado, fontWeight: 500, color: colores.tinta }}>{pesos(d.monto)}</Box></Box>
				{d.sin_archivo > 0 && <Alert severity="warning" sx={{ mb: 2 }} action={d.sin_archivo < d.fichas && !soloSin ? <Button color="inherit" size="small" sx={{ whiteSpace: 'nowrap' }} onClick={() => poner({ ver: 'sin_archivo', pagina: null, q: null })}>{d.sin_archivo === 1 ? 'Ver cuál' : 'Ver cuáles'}</Button> : null}>{d.sin_archivo === d.fichas ? 'Los archivos de estas fichas ya no están guardados.' : d.sin_archivo === 1 ? 'El archivo de 1 ficha ya no está guardado.' : `Los archivos de ${numero(d.sin_archivo)} fichas ya no están guardados.`}</Alert>}
				{puede('fichas_beta', 'export') && d.partes.length > 0 && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}><BotonesZip principal partes={d.partes} pedir={(n) => zipAnteriorRequest(ctx, mes, n)} nombre={`Fichas ${mes}`} /></Box>}
			</Tarjeta>
			<Tarjeta id="anterior-lista" titulo="Ficha por ficha" descripcion="Busca una cuenta para ver solo su ficha." acciones={<Buscador valor={url.q} onCambio={(q) => poner({ q, pagina: null })} />} sx={{ mt: 2 }}>
				{d.sin_archivo > 0 && d.sin_archivo < d.fichas && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}><Pill texto="Todas" conteo={numero(d.fichas)} activo={!soloSin} onClick={() => poner({ ver: null, pagina: null })} /><Pill texto="Sin su archivo" conteo={numero(d.sin_archivo)} activo={soloSin} onClick={() => poner({ ver: 'sin_archivo', pagina: null })} /></Box>}
				{repetidas > 0 && <Typography sx={{ color: colores.texto2, fontSize: letra.apoyo, mb: 1.5, ...tnum }}>{repetidas === 1 ? '1 cuenta se generó más de una vez. Aquí y en el ZIP está la última. Al ver la ficha puedes abrir también las anteriores.' : `${numero(repetidas)} cuentas se generaron más de una vez. Aquí y en el ZIP está la última de cada una. Al ver la ficha puedes abrir también las anteriores.`}</Typography>}
				{!lista.length ? <Typography role="status" sx={{ color: colores.texto2, py: 2 }}>Ninguna ficha de {nombreMes(mes)} tiene esa cuenta ni ese folio.</Typography> : (
					<>
						<TableContainer sx={tablaEnTarjeta}>
							<Table size="small" aria-label={`Fichas de ${nombreMes(mes)}`} sx={{ ...compacta, minWidth: 640 }}>
								<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Cuenta</TableCell><TableCell>Folio</TableCell><TableCell>Gestor</TableCell><TableCell sx={celda}>Monto pagado</TableCell><TableCell>Ficha</TableCell></TableRow></TableHead>
								<TableBody>
									{lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map((f) => (
										<TableRow key={f.cuenta} hover sx={filaSolida}>
											<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap', ...tnum }}>{f.cuenta}</TableCell>
											<TableCell sx={tnum}>{f.consecutivo === null ? '' : folio4(f.consecutivo)}</TableCell>
											<TableCell>{f.gestor}</TableCell>
											<TableCell sx={celda}>{pesos(f.total)}</TableCell>
											<TableCell>{f.archivo ? <Accion aria-label={`Ver la ficha de la cuenta ${f.cuenta}`} onClick={() => ver(f)} sx={{ minHeight: 24 }}>Ver la ficha</Accion> : <><Box component="span" sx={{ color: colores.aviso }}>Su archivo ya no está guardado</Box>{f.anteriores?.some((a) => a.archivo) && <Accion aria-label={`Ver ${unaAntes(f) ? 'la ficha anterior' : 'las fichas anteriores'} de la cuenta ${f.cuenta}`} onClick={() => setPdf({ f, cual: f.anteriores.findIndex((a) => a.archivo) })} sx={{ minHeight: 24, display: 'block' }}>{unaAntes(f) ? 'Ver la anterior' : 'Ver las anteriores'}</Accion>}</>}</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</TableContainer>
						<Paginas pagina={pagina} porPagina={POR_PAGINA} total={lista.length} que="fichas" onPagina={(n) => poner({ pagina: n > 1 ? n : null })} />
					</>
				)}
			</Tarjeta>
			{pdf && (
				<VisorPdf titulo={`${pdf.f.consecutivo === null || pdf.cual !== null ? 'Cuenta' : `Folio ${folio4(pdf.f.consecutivo)}, cuenta`} ${pdf.f.cuenta}`} nombre={`${pdf.f.consecutivo ?? 'Ficha'}_${pdf.f.cuenta}${pdf.cual === null ? '' : ` del ${diaDe(pdf.f.anteriores[pdf.cual].cuando)}`}.pdf`}
					clave={String(pdf.cual)} pedir={() => pdfAnteriorRequest(ctx, mes, pdf.f.cuenta, pdf.cual === null ? undefined : pdf.cual + 1)} onCerrar={() => setPdf(null)}
					nota={pdf.f.anteriores && <Veces f={pdf.f} cual={pdf.cual} onVer={(cual) => setPdf({ f: pdf.f, cual })} />} />
			)}
		</>
	)
}
MesAnterior.propTypes = { ctx: PropTypes.object.isRequired, mes: PropTypes.string.isRequired, url: PropTypes.object.isRequired, poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired }

export default MesAnterior
