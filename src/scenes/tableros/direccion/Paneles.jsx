// S08-e Paneles laterales: el semáforo de una plaza (o de todas) y de dónde sale la comisión. Nada se vuelve a pedir: ya vino con el tablero.
import PropTypes from 'prop-types'
import { Box, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import { colores } from '../../../tema/seroTheme'
import { enDias } from '../../../hooks/useDiasPagos'
import { ORDEN_SEMAFORO, SEMAFORO, celda, fecha, nombrePeriodo, numero, pct, pctDe, pesos, textoAdeudo, tnum } from '../gerente/comun'
import PanelLateral from '../gerente/PanelLateral'
import { Punto } from '../gerente/piezas'

const tabla = { '& td, & th': { fontSize: 13, px: '8px', verticalAlign: 'top' } }

export const PanelSemaforo = ({ d, plaza, abrir, onCerrar }) => {
	const cartera = plaza ? plaza.cartera : d.total.cartera
	const cuentas = (c) => (plaza ? plaza.semaforo[c].cuentas : d.total.semaforo[c])
	const conAdeudo = Boolean(plaza?.adeudo?.mes)
	return (
		<PanelLateral titulo={`Semáforo de ${plaza ? plaza.nombre : 'todas las plazas'}`} subtitulo={`${numero(cartera.cuentas)} cuentas al ${fecha(d.hoy)}, con ${enDias(d.dias)}`} onCerrar={onCerrar}>
			<>
				<Typography sx={{ color: colores.texto2, mb: 2, ...tnum }}><Box component="span" sx={{ color: colores.tinta, fontWeight: 500 }}>{numero(cartera.vigentes)} ({pct(cartera.pct)})</Box> tienen gestión válida vigente: todas menos las negras y las grises.</Typography>
				<Table size="small" aria-label="Cuentas por color" sx={tabla}>
					<TableHead><TableRow><TableCell>Color</TableCell><TableCell sx={celda}>Cuentas</TableCell><TableCell sx={celda}>%</TableCell>{conAdeudo && <TableCell sx={celda}>Adeudo</TableCell>}</TableRow></TableHead>
					<TableBody>
						{ORDEN_SEMAFORO.map((c) => (
							<TableRow key={c}>
								<TableCell>
									<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', color: colores.tinta, fontWeight: 500 }}><Punto color={c} lado={12} />{SEMAFORO[c].texto}</Box>
									<Typography sx={{ fontSize: 12, color: colores.texto2 }}>{SEMAFORO[c].explica(d.dias, d.hoy, d.hoy)}</Typography>
								</TableCell>
								<TableCell sx={celda}>{numero(cuentas(c))}</TableCell><TableCell sx={celda}>{pct(pctDe(cuentas(c), cartera.cuentas))}</TableCell>{conAdeudo && <TableCell sx={celda}>{pesos(plaza.semaforo[c].adeudo)}</TableCell>}
							</TableRow>
						))}
					</TableBody>
				</Table>
				{plaza?.adeudo && <Typography sx={{ fontSize: 13, color: colores.texto2, mt: 1.5 }}>{textoAdeudo(plaza.adeudo)}</Typography>}
				{abrir && <Button variant="contained" onClick={() => abrir('territorio')} sx={{ mt: 2 }}>Ver las colonias en el Tablero de Gerente</Button>}
			</>
		</PanelLateral>
	)
}
PanelSemaforo.propTypes = { d: PropTypes.object.isRequired, plaza: PropTypes.object, abrir: PropTypes.func, onCerrar: PropTypes.func.isRequired }

export const PanelComision = ({ d, plazas, onCerrar }) => {
	const con = plazas.filter((p) => p.comision)
	const sin = plazas.filter((p) => !p.comision)
	const t = d.total.comision
	return (
		<PanelLateral titulo="Comisión estimada" subtitulo={`Pagos válidos de ${nombrePeriodo(d.pagos.periodo)}, con ${enDias(d.dias)}`} onCerrar={onCerrar}>
			<>
				<Typography sx={{ color: colores.texto2, mb: 2 }}>Pagos válidos por el porcentaje de cada plaza. Es una estimación: la comisión real sale de las fichas que se entregan.</Typography>
				{con.length > 0 && (
					<TableContainer>
						<Table size="small" aria-label="Comisión por plaza" sx={{ ...tabla, minWidth: 480 }}>
							<TableHead><TableRow><TableCell>Plaza</TableCell><TableCell sx={celda}>Válidos</TableCell><TableCell sx={celda}>%</TableCell><TableCell sx={celda}>Comisión</TableCell><TableCell sx={celda}>IVA aparte</TableCell></TableRow></TableHead>
							<TableBody>
								{con.map((p) => (
									<TableRow key={`${p.id_plaza}-${p.id_servicio}`}>
										<TableCell>{p.nombre}</TableCell>
										{p.pagos.pagos ? <><TableCell sx={celda}>{pesos(p.pagos.monto)}</TableCell><TableCell sx={celda}>{numero(p.comision.porcentaje * 100)}%</TableCell><TableCell sx={celda}>{pesos(p.comision.comision)}</TableCell><TableCell sx={celda}>{pesos(p.comision.iva)}</TableCell></> : <TableCell colSpan={4} sx={{ color: colores.texto2 }}>Sin pagos cargados</TableCell>}
									</TableRow>
								))}
								{con.length > 1 && <TableRow sx={{ '& td': { fontWeight: 500, color: colores.tinta } }}><TableCell colSpan={3}>Total</TableCell><TableCell sx={celda}>{pesos(t.comision)}</TableCell><TableCell sx={celda}>{pesos(t.iva)}</TableCell></TableRow>}
							</TableBody>
						</Table>
					</TableContainer>
				)}
				{sin.length > 0 && <Typography sx={{ color: colores.texto2, mt: 2 }}>Sin porcentaje definido, fuera del total: {sin.map((p) => p.nombre).join(', ')}.</Typography>}
			</>
		</PanelLateral>
	)
}
PanelComision.propTypes = { d: PropTypes.object.isRequired, plazas: PropTypes.array.isRequired, onCerrar: PropTypes.func.isRequired }
