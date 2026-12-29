// S15-d: elegir colonias. Cada una dice cuántas cuentas tiene, cuántas están por visitar y cuántas ya tienen gestor.
import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Checkbox, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, TextField, Typography } from '@mui/material'
import { compacta, tablaEnTarjeta } from '../../components/piezas/estilos'
import { colores, letra } from '../../tema/nombres'
import { celda } from '../tableros/gerente/comun'
import { Paginas } from '../tableros/gerente/piezas'
import { numero, plural } from './comun'

const POR_PAGINA = 10 // pocas, para que “Lo que llevas elegido” quede a la vista debajo en pantallas chicas
const COLUMNAS = [['por_visitar', 'Sin visitar o vencidas'], ['cuentas', 'Cuentas'], ['con_gestor', 'Ya tienen gestor']]
const EN_ANCHO = { display: { xs: 'none', sm: 'table-cell' } } // en teléfono van debajo del nombre
const sinAcentos = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const PorColonia = ({ colonias, dias, elegidas, onAlternar }) => {
	const [texto, setTexto] = useState('')
	const [orden, setOrden] = useState(['por_visitar', 'desc'])
	const [pagina, setPagina] = useState(1)
	const [campo, sentido] = orden
	const filas = useMemo(() => {
		const buscado = sinAcentos(texto.trim())
		return colonias.filter((c) => !buscado || sinAcentos(c.colonia).includes(buscado))
			.sort((a, b) => (campo === 'colonia' ? a.colonia.localeCompare(b.colonia, 'es') : a[campo] - b[campo]) * (sentido === 'asc' ? 1 : -1) || a.colonia.localeCompare(b.colonia, 'es'))
	}, [colonias, texto, campo, sentido])
	const enPagina = Math.min(pagina, Math.max(1, Math.ceil(filas.length / POR_PAGINA)))
	const encabezado = (c, t) => <TableSortLabel hideSortIcon active={campo === c} direction={campo === c ? sentido : 'desc'} onClick={() => { setOrden([c, campo === c && sentido === 'desc' ? 'asc' : c === 'colonia' && campo !== c ? 'asc' : 'desc']); setPagina(1) }}>{t}</TableSortLabel>
	return (
		<Box data-ayuda="asignacion-colonias">
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>Sin visitar o vencidas: nunca se han visitado o ya pasaron más de {dias} días de su última visita.</Typography>
			<TextField size="small" fullWidth value={texto} onChange={(e) => { setTexto(e.target.value); setPagina(1) }} placeholder={`Buscar entre ${plural(colonias.length, 'colonia', 'colonias')}`} inputProps={{ 'aria-label': 'Buscar colonia' }} sx={{ mb: 1.5 }} />
			{filas.length === 0 ? <Typography sx={{ color: colores.texto2, py: 2 }}>Ninguna colonia con ese nombre.</Typography> : (
				<>
					<TableContainer sx={{ ...tablaEnTarjeta, mx: 0 }}>
						<Table size="small" aria-label="Colonias" sx={{ ...compacta, tableLayout: 'fixed' }}>
							<TableHead><TableRow sx={{ bgcolor: colores.banda }}>
								<TableCell sx={{ width: 48 }}><span style={{ position: 'absolute', clip: 'rect(0 0 0 0)' }}>Elegir</span></TableCell>
								<TableCell sortDirection={campo === 'colonia' ? sentido : false}>{encabezado('colonia', 'Colonia')}</TableCell>
								{COLUMNAS.map(([c, t], i) => <TableCell key={c} sx={{ ...celda, whiteSpace: 'normal', width: i ? 104 : { xs: 96, sm: 128 }, ...(i ? EN_ANCHO : {}) }} sortDirection={campo === c ? sentido : false}>{encabezado(c, t)}</TableCell>)}
							</TableRow></TableHead>
							<TableBody>
								{filas.slice((enPagina - 1) * POR_PAGINA, enPagina * POR_PAGINA).map((c) => {
									const si = elegidas.includes(c.colonia)
									return (
										<TableRow key={c.colonia} hover selected={si} onClick={() => onAlternar(c.colonia)} sx={{ cursor: 'pointer' }}>
											<TableCell><Checkbox size="small" checked={si} onClick={(e) => e.stopPropagation()} onChange={() => onAlternar(c.colonia)} inputProps={{ 'aria-label': `Elegir ${c.colonia}` }} sx={{ p: 0.5, ml: -0.5 }} /></TableCell>
											<TableCell sx={{ overflowWrap: 'anywhere', color: colores.tinta }}>
												{c.colonia}
												<Typography component="div" sx={{ display: { sm: 'none' }, fontSize: letra.nota, color: colores.texto3 }}>{plural(c.cuentas, 'cuenta', 'cuentas')}{c.con_gestor > 0 && `, ${numero(c.con_gestor)} con gestor`}</Typography>
											</TableCell>
											{COLUMNAS.map(([k], i) => <TableCell key={k} sx={{ ...celda, ...(i ? EN_ANCHO : {}) }}>{numero(c[k])}</TableCell>)}
										</TableRow>
									)
								})}
							</TableBody>
						</Table>
					</TableContainer>
					<Paginas pagina={enPagina} porPagina={POR_PAGINA} total={filas.length} que="colonias" onPagina={setPagina} />
				</>
			)}
		</Box>
	)
}
PorColonia.propTypes = { colonias: PropTypes.array.isRequired, dias: PropTypes.number.isRequired, elegidas: PropTypes.array.isRequired, onAlternar: PropTypes.func.isRequired }

export default PorColonia
