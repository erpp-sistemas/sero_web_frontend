// S15-d: cómo quedaría el reparto, antes de "Qué va a cambiar". No guarda nada: enseña cuántas le tocan a cada quien, para cuántos días y por dónde.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, ButtonBase, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { Tarjeta } from '../../components/piezas'
import { compacta, tablaEnTarjeta } from '../../components/piezas/estilos'
import LimiteMapa from '../../components/mapa/LimiteMapa'
import { colores, letra } from '../../tema/nombres'
import { celda, tnum } from '../tableros/gerente/comun'
import MapaReparto from './MapaReparto'
import { cuentas, numero, plural } from './comun'

const enLista = new Intl.ListFormat('es', { type: 'conjunction' })
const EN_ANCHO = { display: { xs: 'none', sm: 'table-cell' } }
const donde = (p) => {
	if (!p.n) return ''
	const l = p.principales.slice(0, 2).map((c) => c.colonia)
	return p.colonias > l.length ? `${l.join(', ')} y ${p.colonias - l.length === 1 ? 'una más' : `${numero(p.colonias - l.length)} más`}` : enLista.format(l)
}
const dias = (n) => plural(n, 'día', 'días')

const Reparto = ({ propuesta: d, enviando, error, onRevisar, onVolver }) => {
	const [elegida, setElegida] = useState(() => d.personas.find((p) => p.n)?.id_usuario)
	const sinRitmo = d.personas.filter((p) => p.visitas_por_dia === null)
	const sinParte = d.personas.filter((p) => !p.n)
	return (
		<Tarjeta id="titulo-reparto" data-ayuda="asignacion-reparto" titulo="Cómo quedaría repartido"
			descripcion={`${cuentas(d.total)} entre ${plural(d.personas.length - sinParte.length, 'gestor', 'gestores')}, con la tarea ${d.tarea}. Todavía no se guarda nada.`}>
			<TableContainer sx={{ ...tablaEnTarjeta, mb: 2 }}>
				<Table size="small" aria-label="Cuántas le tocan a cada gestor" sx={{ ...compacta, '& td, & th': { ...compacta['& td, & th'], px: '10px', verticalAlign: 'top' } }}>
					<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell>Gestor</TableCell><TableCell sx={celda}>Le tocan</TableCell><TableCell sx={{ ...celda, ...EN_ANCHO }}>Tendría</TableCell><TableCell sx={{ ...celda, whiteSpace: 'normal' }}>Le alcanzarían para</TableCell><TableCell sx={EN_ANCHO}>Dónde</TableCell></TableRow></TableHead>
					<TableBody>
						{d.personas.map((p) => (
							<TableRow key={p.id_usuario} hover selected={p.id_usuario === elegida}>
								<TableCell sx={{ minWidth: 130 }}>
									<ButtonBase onClick={() => setElegida(p.id_usuario)} disabled={!p.n} aria-pressed={p.id_usuario === elegida} title="Ver sus cuentas en el mapa" sx={{ font: 'inherit', textAlign: 'left', color: p.n ? colores.accion : colores.tinta, fontWeight: 500, '&:hover': { textDecoration: 'underline' } }}>{p.nombre}</ButtonBase>
									{!p.app && <Typography sx={{ fontSize: letra.nota, color: colores.aviso }}>Sin acceso a la app</Typography>}
								</TableCell>
								<TableCell sx={{ ...celda, fontWeight: 500, color: colores.tinta }}>{numero(p.n)}</TableCell>
								<TableCell sx={{ ...celda, ...EN_ANCHO }}>{numero(p.tendria)}<Typography component="div" sx={{ fontSize: letra.nota, color: colores.texto3 }}>hoy tiene {numero(p.tiene)}</Typography></TableCell>
								<TableCell sx={celda}>{p.alcanzaria_dias === null ? <Box component="span" sx={{ color: colores.texto2, whiteSpace: 'normal' }}>No se puede calcular</Box> : <>{dias(p.alcanzaria_dias)}<Typography component="div" sx={{ fontSize: letra.nota, color: colores.texto3 }}>{p.tiene ? `hoy, para ${dias(p.alcanza_dias)}` : 'hoy no tiene'}</Typography></>}</TableCell>
								<TableCell sx={{ ...EN_ANCHO, maxWidth: 320, overflowWrap: 'anywhere', fontSize: letra.apoyo }}>{donde(p)}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
			<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mb: 2, fontSize: letra.apoyo, color: colores.texto2, display: 'grid', gap: 0.5, ...tnum }}>
				{sinParte.length > 0 && <li>{enLista.format(sinParte.map((p) => p.nombre))} no {sinParte.length === 1 ? 'recibe' : 'reciben'} nada: {d.cuantas === 'cabe' ? `ya ${sinParte.length === 1 ? 'tiene' : 'tienen'} cuentas para más días que los demás` : 'son menos bloques que personas'}.</li>}
				{d.cuantas === 'cabe' && sinRitmo.length > 0 && <li>{enLista.format(sinRitmo.map((p) => p.nombre))} no {sinRitmo.length === 1 ? 'tiene' : 'tienen'} visitas recientes: {d.ritmo_normal ? `se calculó con lo normal del equipo, ${numero(d.ritmo_normal)} visitas por día` : 'se emparejó por el número de cuentas'}.</li>}
				{d.partidas > 0 && <li>{plural(d.partidas, 'colonia se partió', 'colonias se partieron')} por calles: {d.partidas === 1 ? 'tenía' : 'tenían'} demasiadas cuentas para una sola persona.</li>}
				{d.sin_posicion > 0 && <li>{plural(d.sin_posicion, 'cuenta no tiene', 'cuentas no tienen')} posición: {d.sin_posicion === 1 ? 'va' : 'van'} con las de su colonia.</li>}
				{d.no_asignables > 0 && <li>{plural(d.no_asignables, 'cuenta de tu lista no se puede', 'cuentas de tu lista no se pueden')} asignar. En “Qué va a cambiar” dice por qué.</li>}
			</Box>
			{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
				<Button variant="contained" disabled={enviando || !d.total} onClick={onRevisar}>{enviando ? 'Revisando…' : 'Ver qué va a cambiar'}</Button>
				<Button variant="outlined" disabled={enviando} onClick={onVolver}>Cambiar el reparto</Button>
			</Box>
			{d.total > 0 && (
				<Box>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
						<Typography component="h3" id="reparto-quien" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta }}>Por dónde andaría</Typography>
						<TextField select size="small" value={elegida} onChange={(e) => setElegida(e.target.value)} SelectProps={{ SelectDisplayProps: { 'aria-labelledby': 'reparto-quien' } }} sx={{ flex: '0 1 280px', minWidth: 200 }}>
							{d.personas.filter((p) => p.n).map((p) => <MenuItem key={p.id_usuario} value={p.id_usuario}>{p.nombre}</MenuItem>)}
						</TextField>
					</Box>
					<LimiteMapa alto={380}><MapaReparto personas={d.personas} elegida={elegida} /></LimiteMapa>
				</Box>
			)}
		</Tarjeta>
	)
}
Reparto.propTypes = { propuesta: PropTypes.object.isRequired, enviando: PropTypes.bool, error: PropTypes.string, onRevisar: PropTypes.func.isRequired, onVolver: PropTypes.func.isRequired }

export default Reparto
