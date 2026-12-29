// S18: lo generado de verdad en este módulo, por mes. Lo de Fichas actual sigue en sus pantallas.
import PropTypes from 'prop-types'
import { Alert, Button, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import { entregasRequest } from '../../api/fichasBeta'
import { Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import { colores, letra } from '../../tema/nombres'
import { celda } from '../tableros/gerente/comun'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { ESTADO_ENTREGA, cuandoFue, folio4, nombreMes, numero, pesos, porciento, tnum, useAvance, useLectura } from './comun'


const Entregas = ({ ctx, onAbrir }) => {
	const base = `${ctx.idPlaza}|${ctx.idServicio}`
	const { data, error, recargar } = useLectura(base, () => entregasRequest(ctx), { base, falla: 'No se pudieron cargar las entregas.' })
	useAvance(Boolean(data?.entregas.some((e) => e.estado === 'generando')), async () => ({}), recargar)
	if (error) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={recargar}>Reintentar</Button>}>{error.mensaje}</Alert>
	if (!data) return <EsqueletoTabla columnas={6} filas={4} />
	if (!data.entregas.length) return <EstadoPantalla icono={Inventory2OutlinedIcon} titulo="Todavía no hay entregas hechas aquí" descripcion="Las que se hicieron en Fichas actual siguen en Fichas técnicas › Registro." />
	return (
		<Tarjeta id="fichas-entregas" data-ayuda="fichas-entregas" titulo="Entregas" descripcion="Las fichas generadas en este módulo. Las de Fichas actual siguen en Fichas técnicas › Registro.">
			<TableContainer sx={tablaEnTarjeta}>
				<Table size="small" aria-label="Entregas" sx={{ ...compacta, minWidth: 690 }}>
					<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Mes</TableCell><TableCell sx={celda}>Fichas</TableCell><TableCell sx={celda}>Monto pagado</TableCell><TableCell sx={celda}>Honorarios más IVA</TableCell><TableCell>Quién</TableCell><TableCell>Estado</TableCell></TableRow></TableHead>
					<TableBody>
						{data.entregas.map((e) => (
							<TableRow key={e.id_entrega} hover sx={filaSolida}>
								<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap' }}>
									<ButtonBase onClick={() => onAbrir(e.id_entrega)} sx={{ font: 'inherit', color: colores.accion, fontWeight: 500, '&:hover': { textDecoration: 'underline' } }}>{nombreMes(e.mes)} ›</ButtonBase>
									<Typography sx={{ fontSize: letra.nota, color: colores.texto2, ...tnum }}>Folios {folio4(e.folio_desde)} a {folio4(e.folio_hasta)}</Typography>
								</TableCell>
								<TableCell sx={celda}>{numero(e.fichas)}</TableCell>
								<TableCell sx={celda}>{pesos(e.monto)}</TableCell>
								<TableCell sx={celda}>{pesos(e.honorarios + e.iva)}<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>Con {porciento(e.porcentaje)}</Typography></TableCell>
								<TableCell>{e.quien}<Typography sx={{ fontSize: letra.nota, color: colores.texto2, whiteSpace: 'nowrap', ...tnum }}>{cuandoFue(e.creado_en)}</Typography></TableCell>
								<TableCell sx={{ whiteSpace: 'nowrap' }}><ChipEstado tipo={ESTADO_ENTREGA[e.estado][0]}>{ESTADO_ENTREGA[e.estado][1]}</ChipEstado></TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		</Tarjeta>
	)
}
Entregas.propTypes = { ctx: PropTypes.object.isRequired, onAbrir: PropTypes.func.isRequired }

export default Entregas
