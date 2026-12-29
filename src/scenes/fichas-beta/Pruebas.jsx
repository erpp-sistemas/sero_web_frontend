// S18: las pruebas de las últimas 24 horas. Son de quien las hizo; se borran solas.
import PropTypes from 'prop-types'
import { Alert, Button, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined'
import { pruebasRequest } from '../../api/fichasBeta'
import { Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import { enDias } from '../../hooks/useDiasPagos'
import { colores, letra } from '../../tema/nombres'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { ESTADO_PRUEBA, enLista, enMexico, fichas, nombreMes, nombresDe, porciento, tnum, useLectura } from './comun'

const resultado = (r) => {
	if (!r.hay_entrega) return `${fichas(r.nuevo.fichas)}. No había con qué comparar`
	const partes = [r.distintas && `${r.distintas} con algún cambio`, r.solo_entregada && `${r.solo_entregada} que ya no salen`, r.solo_nueva && `${r.solo_nueva} de más`].filter(Boolean)
	return partes.length ? `${r.iguales} iguales, ${partes.join(', ')}` : `Las ${r.iguales} iguales`
}

const Pruebas = ({ ctx, procesosServicio, onAbrir, onMes }) => {
	const { data, error, recargar } = useLectura('pruebas', pruebasRequest, { falla: 'No se pudieron cargar las pruebas.' })
	if (error) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={recargar}>Reintentar</Button>}>{error.mensaje}</Alert>
	if (!data) return <EsqueletoTabla columnas={5} filas={4} />
	const lista = data.pruebas.filter((p) => p.parametros.place_id === ctx.idPlaza && p.parametros.service_id === ctx.idServicio)
	if (!lista.length) return <EstadoPantalla icono={FactCheckOutlinedIcon} titulo="No tienes pruebas" descripcion="Elige un mes y haz una prueba. Aquí queda 24 horas; luego se borra sola." accion={<Button variant="contained" onClick={onMes}>Ir al mes</Button>} />
	return (
		<Tarjeta id="fichas-pruebas" titulo="Tus pruebas" descripcion="Solo las ves tú. Se borran solas a las 24 horas.">
			<TableContainer sx={tablaEnTarjeta}>
				<Table size="small" aria-label="Pruebas" sx={{ ...compacta, minWidth: 720 }}>
					<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Mes</TableCell><TableCell>Con</TableCell><TableCell>Resultado</TableCell><TableCell>Hecha</TableCell><TableCell>Estado</TableCell></TableRow></TableHead>
					<TableBody>
						{lista.map((p) => (
							<TableRow key={p.id} hover sx={filaSolida}>
								<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap' }}><ButtonBase onClick={() => onAbrir(p.id)} sx={{ font: 'inherit', color: colores.accion, fontWeight: 500, '&:hover': { textDecoration: 'underline' } }}>{nombreMes(p.parametros.mes)} ›</ButtonBase></TableCell>
								<TableCell sx={{ whiteSpace: 'nowrap', ...tnum }}>{enDias(p.parametros.dias)} y {porciento(p.parametros.porcentaje)}<Typography component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto2, whiteSpace: 'normal' }}>{enLista(nombresDe(p.parametros.procesos, procesosServicio))}</Typography></TableCell>
								<TableCell sx={tnum}>{resultado(p.resumen)}</TableCell>
								<TableCell sx={{ whiteSpace: 'nowrap', ...tnum }}>{enMexico(p.creada_en)}</TableCell>
								<TableCell><ChipEstado tipo={ESTADO_PRUEBA[p.estado][0]}>{ESTADO_PRUEBA[p.estado][1]}</ChipEstado></TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		</Tarjeta>
	)
}
Pruebas.propTypes = { ctx: PropTypes.object.isRequired, procesosServicio: PropTypes.array.isRequired, onAbrir: PropTypes.func.isRequired, onMes: PropTypes.func.isRequired }

export default Pruebas
