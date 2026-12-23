// S08: cuentas con adeudo del mes que no están en el padrón. Van aparte del semáforo: sin domicilio no se pueden ubicar ni asignar. Muchas son cuentas
// del padrón cuyo número cambió Excel por una fecha; aquí se dice cuál parece ser, sin corregir nada.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Skeleton, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import { tableroFueraExcelRequest, tableroFueraRequest } from '../../../api/tableroGerente'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { colores, letra } from '../../../tema/nombres'
import { celda, errorDescarga, guardarArchivo, numero, pesos, plural, textoAdeudo, tnum } from './comun'
import PanelLateral from './PanelLateral'
import { Paginas } from './piezas'

const POR_PAGINA = 50 // la del servidor

const PanelFuera = ({ ctx, clave, onCerrar, puedeExportar }) => {
	const [pagina, setPagina] = useState(1)
	const [intento, setIntento] = useState(0)
	const [estado, setEstado] = useState({}) // { clave, l } | { clave, error }
	const [bajando, setBajando] = useState(false)
	const [error, setError] = useState('')
	useEffect(() => {
		let vivo = true
		tableroFueraRequest(ctx, pagina)
			.then(({ data }) => { if (vivo) setEstado({ clave, l: data }) })
			.catch((e) => { if (vivo) setEstado({ clave, error: mensajeDeError(e, 'No se pudieron cargar las cuentas.') }) })
		return () => { vivo = false }
	}, [clave, pagina, intento]) // eslint-disable-line react-hooks/exhaustive-deps
	const l = estado.clave === clave ? estado.l : null
	const fallo = estado.clave === clave ? estado.error : null
	const bajar = async () => {
		setBajando(true)
		setError('')
		try { guardarArchivo(await tableroFueraExcelRequest(ctx), `cuentas-fuera-del-padron-${ctx.fecha || ctx.hoy}.xlsx`) } catch (e) { setError(await errorDescarga(e)) } finally { setBajando(false) }
	}
	return (
		<PanelLateral titulo="Con adeudo, fuera del padrón" subtitulo={l ? plural(l.total, 'cuenta', 'cuentas') : fallo ? '' : 'Cargando…'} onCerrar={onCerrar}>
			<>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>El corte de adeudo las trae, pero no están en el padrón: no tienen domicilio y no se pueden asignar.</Typography>
				{l?.reconocidas > 0 && (
					<Alert severity="info" sx={{ mb: 2 }}>
						{numero(l.reconocidas)} de {numero(l.total)} parecen cuentas que sí están en el padrón, con el número cambiado por una fecha. Excel lo hace solo al abrir el corte: “3004-1-1” queda como “01/01/3004”. Para evitarlo, pide el corte con la columna de la cuenta como texto.
					</Alert>
				)}
				{puedeExportar && <Button variant="contained" startIcon={<FileDownloadOutlinedIcon />} disabled={!l?.total || bajando} onClick={bajar} sx={{ mb: 2 }}>{bajando ? 'Preparando…' : 'Descargar la lista'}</Button>}
				{error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
				{l?.adeudo?.mes && <Typography sx={{ fontSize: letra.nota, color: colores.texto3, mb: 1 }}>{textoAdeudo(l.adeudo)}</Typography>}
				{fallo ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => { setEstado({}); setIntento((i) => i + 1) }}>Reintentar</Button>}>{fallo}</Alert>
					: !l ? <Box aria-busy="true" aria-label="Cargando las cuentas">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={36} />)}</Box>
						: l.total === 0 ? <Typography sx={{ color: colores.texto2 }}>Ninguna: todas las cuentas con adeudo de ese mes están en el padrón.</Typography> : (
							<>
								<Table size="small" aria-label="Cuentas fuera del padrón" sx={{ '& td, & th': { fontSize: letra.apoyo, px: '8px', verticalAlign: 'top' }, tableLayout: 'fixed' }}>
									<TableHead><TableRow><TableCell>En el corte</TableCell><TableCell>Parece ser</TableCell>{l.ve_adeudo && <TableCell sx={{ ...celda, width: 124 }}>Adeudo</TableCell>}</TableRow></TableHead>
									<TableBody>
										{l.cuentas.map((c) => (
											<TableRow key={c.cuenta}>
												<TableCell sx={{ overflowWrap: 'anywhere', color: colores.tinta, ...tnum }}>{c.cuenta}</TableCell>
												<TableCell sx={{ overflowWrap: 'anywhere', ...tnum }}>{c.parece ?? 'No se reconoce'}{c.colonia && <Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{c.colonia}</Typography>}</TableCell>
												{l.ve_adeudo && <TableCell sx={celda}>{pesos(c.adeudo)}</TableCell>}
											</TableRow>
										))}
									</TableBody>
								</Table>
								<Paginas pagina={pagina} porPagina={POR_PAGINA} total={l.total} que="cuentas" onPagina={setPagina} />
							</>
						)}
			</>
		</PanelLateral>
	)
}
PanelFuera.propTypes = { ctx: PropTypes.object.isRequired, clave: PropTypes.string.isRequired, onCerrar: PropTypes.func.isRequired, puedeExportar: PropTypes.bool }

export default PanelFuera
