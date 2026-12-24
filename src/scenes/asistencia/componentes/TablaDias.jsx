// S14-a1: los días de una persona. Tabla en pantallas anchas y lista en teléfono. La hora corregida va con la original debajo; lo que falta, "—".
import PropTypes from 'prop-types'
import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery, useTheme } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { ORILLA, RELLENO, compacta, fijaDerecha, fijaDerechaEncabezado, fijaIzquierda, fijaIzquierdaEncabezado, filaSolida, tablaAlFinal } from '../../../components/piezas/estilos'
import { Accion } from '../../tableros/gerente/piezas'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { TIPO_ESTADO, fechaCorta, hora, horas, tnum } from './utilidades'

const Hora = ({ d, campo }) => {
	const corregida = d.corregidos.includes(campo)
	return (
		<>
			<Box component="span" sx={{ color: d.vigente[campo] ? colores.tinta : colores.texto3, fontWeight: corregida ? 500 : 400 }}>{hora(d.vigente[campo], d.fecha) ?? '—'}</Box>
			{corregida && <Box component="span" sx={{ display: 'block', maxWidth: 120, fontSize: letra.nota, color: colores.texto2 }}>corregida · original {hora(d.original[campo], d.fecha) ?? 'sin registro'}</Box>}
		</>
	)
}
Hora.propTypes = { d: PropTypes.object, campo: PropTypes.string }
const Comida = ({ d }) => (d.vigente.comida_inicio || d.vigente.comida_fin
	? <>{hora(d.vigente.comida_inicio, d.fecha) ?? '—'} a {hora(d.vigente.comida_fin, d.fecha) ?? '—'}{d.corregidos.some((c) => c.startsWith('comida')) && <Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto2 }}>corregida</Box>}</>
	: <Box component="span" sx={{ color: colores.texto3 }}>—</Box>)
Comida.propTypes = { d: PropTypes.object }

const Estado = ({ d, espera }) => (
	<>
		<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
			<ChipEstado tipo={TIPO_ESTADO[d.estado]}>{d.estado_texto}</ChipEstado>
			{espera && <ChipEstado tipo="info">Corrección por aprobar</ChipEstado>}
		</Box>
		{d.notas.length > 0 && <Typography sx={{ fontSize: letra.nota, color: colores.texto2, mt: 0.25 }}>{d.notas.join(' ')}</Typography>}
	</>
)
Estado.propTypes = { d: PropTypes.object, espera: PropTypes.bool }

// Con 1024 px no cabe esa columna: va como texto debajo del estado.
const soloAncha = { display: { xs: 'none', lg: 'table-cell' } }

const TablaDias = ({ dias, pendientes, onVer }) => {
	const telefono = useMediaQuery(useTheme().breakpoints.down('sm'))
	const lista = [...dias].reverse()
	const espera = (d) => pendientes.has(d.fecha)
	if (telefono) {
		return (
			<Box component="ul" aria-label="Días del periodo" sx={{ listStyle: 'none', m: 0, p: 0, mx: ORILLA, mb: ORILLA }}>
				{lista.map((d) => (
					<Box component="li" key={d.fecha} sx={{ px: RELLENO, py: 1.25, borderTop: `1px solid ${colores.linea}` }}>
						<Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, alignItems: 'baseline' }}>
							<Typography sx={{ fontWeight: 500, color: colores.tinta, ...tnum }}><Box component="span" sx={{ display: 'inline-block', '&::first-letter': { textTransform: 'uppercase' } }}>{d.dia}</Box> {fechaCorta(d.fecha)}</Typography>
							<Accion onClick={() => onVer(d.fecha)} aria-label={`Ver ${d.dia} ${fechaCorta(d.fecha)}`}>Ver ›</Accion>
						</Box>
						{d.vigente.entrada || d.vigente.salida ? (
							<Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 1, my: 0.5, fontSize: letra.cuerpo, color: colores.tinta, ...tnum }}>
								{[['Entrada', <Hora key="e" d={d} campo="entrada" />], ['Salida', <Hora key="s" d={d} campo="salida" />], ['Horas', d.minutos === null ? '—' : horas(d.minutos)]].map(([t, v]) => (
									<Box key={t}><Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{t}</Typography>{v}</Box>
								))}
							</Box>
						) : null}
						<Estado d={d} espera={espera(d)} />
						{d.como && <Typography sx={{ fontSize: letra.nota, color: colores.texto2, mt: 0.25 }}>Registrado con: {d.como}</Typography>}
					</Box>
				))}
			</Box>
		)
	}
	return (
		<TableContainer sx={{ ...tablaAlFinal, ...compacta }}>
			<Table size="small" aria-label="Días del periodo" sx={{ minWidth: 700, ...tnum }}>
				<TableHead>
					<TableRow>
						<TableCell sx={{ ...fijaIzquierdaEncabezado, width: 150 }}>Día</TableCell>
						<TableCell>Entrada</TableCell><TableCell>Comida</TableCell><TableCell>Salida</TableCell><TableCell align="right">Horas</TableCell><TableCell sx={soloAncha}>Se registró con</TableCell><TableCell sx={{ minWidth: 190 }}>Estado</TableCell>
						<TableCell sx={fijaDerechaEncabezado}><Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Acción</Box></TableCell>
					</TableRow>
				</TableHead>
				<TableBody>
					{lista.map((d) => (
						<TableRow key={d.fecha} hover sx={filaSolida}>
							<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap', color: colores.tinta }}>{d.dia.slice(0, 3)} {fechaCorta(d.fecha)}</TableCell>
							<TableCell><Hora d={d} campo="entrada" /></TableCell>
							<TableCell sx={{ whiteSpace: 'nowrap' }}><Comida d={d} /></TableCell>
							<TableCell><Hora d={d} campo="salida" /></TableCell>
							<TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{horas(d.minutos)}</TableCell>
							<TableCell sx={{ ...soloAncha, whiteSpace: 'nowrap', color: d.como ? colores.tinta : colores.texto3 }}>{d.como ?? '—'}</TableCell>
							<TableCell><Estado d={d} espera={espera(d)} />{d.como && <Typography sx={{ display: { lg: 'none' }, fontSize: letra.nota, color: colores.texto2 }}>Con: {d.como}</Typography>}</TableCell>
							<TableCell align="right" sx={fijaDerecha}><Accion onClick={() => onVer(d.fecha)} aria-label={`Ver ${d.dia} ${fechaCorta(d.fecha)}`} sx={{ minHeight: 24, whiteSpace: 'nowrap' }}>Ver ›</Accion></TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</TableContainer>
	)
}
TablaDias.propTypes = { dias: PropTypes.array.isRequired, pendientes: PropTypes.instanceOf(Set).isRequired, onVer: PropTypes.func.isRequired }
export default TablaDias
