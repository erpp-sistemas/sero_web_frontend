// S15: la bitácora. Cada asignación, reasignación, quita y deshacer hechos en este módulo; clic abre el detalle con Deshacer.
import PropTypes from 'prop-types'
import { Alert, Box, Button, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import { movimientosRequest } from '../../api/asignacionBeta'
import { Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import { colores, letra } from '../../tema/nombres'
import { celda, tnum } from '../tableros/gerente/comun'
import { Paginas } from '../tableros/gerente/piezas'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { ESTADO_LOTE, OPERACION, cuandoFue, numero, useLectura } from './comun'

const resumen = (gente) => (gente.length === 0 ? '—' : gente.length === 1 ? gente[0].nombre : `${gente[0].nombre} y ${gente.length - 1} más`)

const Movimientos = ({ ctx, pagina, onPagina, onAbrir, version }) => {
	const base = `${ctx.idPlaza}|${ctx.idServicio}`
	const { data: d, actual, error, recargar } = useLectura(`${base}|${pagina}|${version}`, () => movimientosRequest(ctx, pagina), { base, falla: 'No se pudieron cargar los movimientos.' })
	if (error) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={recargar}>Reintentar</Button>}>{error.mensaje}</Alert>
	if (!d) return <EsqueletoTabla columnas={6} />
	if (!d.total) return <EstadoPantalla icono={HistoryOutlinedIcon} titulo="Todavía no hay movimientos" descripcion="Aquí queda cada asignación hecha en este módulo, con quién la hizo y Deshacer. Lo hecho en Asignación › Manual no sale aquí." />
	return (
		<Tarjeta id="titulo-movimientos" data-ayuda="asignacion-lista-movimientos" titulo="Movimientos" descripcion="Lo hecho en este módulo. Lo de Asignación › Manual y Administrador de cuentas no sale aquí." aria-busy={!actual} sx={{ opacity: actual ? 1 : 0.6 }}>
			<TableContainer sx={tablaEnTarjeta}>
				<Table size="small" aria-label="Movimientos" sx={{ ...compacta, minWidth: 820 }}>
					<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Movimiento</TableCell><TableCell sx={celda}>Cuentas</TableCell><TableCell>De</TableCell><TableCell>Para</TableCell><TableCell>Quién</TableCell><TableCell>Estado</TableCell></TableRow></TableHead>
					<TableBody>
						{d.movimientos.map((m) => (
							<TableRow key={m.id} hover sx={filaSolida}>
								<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap' }}>
									{m.operacion === 'deshacer'
										? <Box component="span" sx={{ fontWeight: 500, color: colores.tinta }}>Deshacer</Box>
										: <ButtonBase onClick={() => onAbrir(m.id)} sx={{ font: 'inherit', color: colores.accion, fontWeight: 500, '&:hover': { textDecoration: 'underline' } }}>{OPERACION[m.operacion]} ›</ButtonBase>}
									<Typography sx={{ fontSize: letra.nota, color: colores.texto2, ...tnum }}>{cuandoFue(m.aplicado_en)}</Typography>
								</TableCell>
								<TableCell sx={celda}>{numero(m.aplicadas)}</TableCell>
								<TableCell>{resumen(m.de)}</TableCell>
								<TableCell>{resumen(m.para)}</TableCell>
								<TableCell>{m.quien ?? '—'}</TableCell>
								<TableCell sx={{ whiteSpace: 'nowrap' }}>{m.operacion === 'deshacer' ? <ButtonBase onClick={() => onAbrir(m.id_lote_deshecho)} sx={{ font: 'inherit', color: colores.accion, '&:hover': { textDecoration: 'underline' } }}>Ver lo que deshizo ›</ButtonBase> : <ChipEstado tipo={ESTADO_LOTE[m.estado].tipo}>{ESTADO_LOTE[m.estado].texto}</ChipEstado>}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
			<Paginas pagina={pagina} porPagina={d.por_pagina} total={d.total} que="movimientos" onPagina={onPagina} cargando={!actual} />
		</Tarjeta>
	)
}
Movimientos.propTypes = { ctx: PropTypes.object.isRequired, pagina: PropTypes.number.isRequired, onPagina: PropTypes.func.isRequired, onAbrir: PropTypes.func.isRequired, version: PropTypes.number }

export default Movimientos
