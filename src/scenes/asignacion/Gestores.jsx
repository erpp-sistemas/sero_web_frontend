// S15 etapa a: la carga de cada gestor, antes de asignar. Clic en un gestor abre su panel (quitar y reasignar).
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, ButtonBase, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, TextField, Typography } from '@mui/material'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'
import SelectorDias from '../../components/pagos/SelectorDias'
import { Cifra, Pill, Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaAlFinal } from '../../components/piezas/estilos'
import { colores, letra } from '../../tema/nombres'
import { celda, rangoTexto } from '../tableros/gerente/comun'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { AvisoAdeudo } from './Cambio'
import { ESTADO_PERSONA, SIN_TOCAR, numero, plural } from './comun'

const REJILLA = { display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, my: 2 }
// S22-g: primero lo que se decide (para cuántos días le alcanza). "Asignadas hoy" se ve al abrir al gestor.
const COLUMNAS = [
	['alcanza_dias', 'Le alcanza para'], ['asignadas', 'Asignadas'], ['vencidas', 'Vencidas'], ['sin_tocar', 'Sin tocar'], ['visitas_por_dia', 'Visitas por día'],
]
const sinAcentos = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const Gestores = ({ lectura, preferencia, sinTocar, onSinTocar, orden, onOrden, onAbrir }) => {
	const [texto, setTexto] = useState('')
	const { data: d, actual, error } = lectura
	const filtros = (
		<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'flex-end' }}>
			<SelectorDias preferencia={preferencia} valor={preferencia.dias} onCambio={preferencia.elegir} conBoton etiqueta="Vencidas: días después de la visita" />
			<Box role="group" aria-label="Sin tocar: más de cuántos días">
				<Typography aria-hidden="true" sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 0.5 }}>Sin tocar: más de</Typography>
				<Box sx={{ display: 'flex', gap: 0.75 }}>{SIN_TOCAR.map((n) => <Pill key={n} activo={n === sinTocar} texto={`${n} días`} onClick={() => onSinTocar(n)} />)}</Box>
			</Box>
		</Box>
	)
	if (error && !actual) {
		if (error.codigo === 'preparando') return <EstadoPantalla icono={HourglassEmptyIcon} titulo="Preparando los datos" descripcion={error.mensaje} accion={<Button variant="outlined" onClick={lectura.recargar}>Volver a intentar</Button>} />
		return <Alert severity="error" action={<Button color="inherit" size="small" onClick={lectura.recargar}>Reintentar</Button>}>{error.mensaje}</Alert>
	}
	if (!d) return <>{filtros}<Box sx={REJILLA}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={110} />)}</Box><EsqueletoTabla columnas={6} /></>

	const { total } = d
	const [campo, sentido] = orden
	const buscado = sinAcentos(texto.trim())
	const filas = d.gestores.filter((g) => !buscado || sinAcentos(g.nombre).includes(buscado))
		.sort((a, b) => (campo === 'nombre' ? a.nombre.localeCompare(b.nombre, 'es') : (a[campo] ?? -1) - (b[campo] ?? -1)) * (sentido === 'asc' ? 1 : -1) || a.nombre.localeCompare(b.nombre, 'es'))
	const ordenar = (c) => onOrden(c, campo === c && sentido === 'desc' ? 'asc' : c === 'nombre' && campo !== c ? 'asc' : 'desc')
	const encabezado = (c, t) => <TableSortLabel hideSortIcon active={campo === c} direction={campo === c ? sentido : 'desc'} onClick={() => ordenar(c)}>{t}</TableSortLabel>
	const conCuentas = d.gestores.filter((g) => g.asignadas).length

	return (
		<Box aria-busy={!actual} sx={{ '& > *': { opacity: 1 } }}>
			{filtros}
			<Box sx={{ opacity: actual ? 1 : 0.45, transition: 'opacity 150ms' }}>
				<Box data-ayuda="asignacion-carga" sx={REJILLA}>
					<Cifra valor={numero(total.asignadas)} etiqueta={total.asignadas === 1 ? 'cuenta asignada' : 'cuentas asignadas'} detalle={`a ${plural(conCuentas, 'persona', 'personas')}`} onValor={total.asignadas ? () => onAbrir('todos') : undefined} etiquetaValor="Ver todas las cuentas asignadas" />
					<Cifra valor={numero(total.vencidas)} etiqueta={total.vencidas === 1 ? 'vencida' : 'vencidas'} detalle={`más de ${d.dias} días desde la última visita: si pagan, ya no es válido`} onValor={total.vencidas ? () => onAbrir('todos', 'vencidas') : undefined} etiquetaValor="Ver las vencidas" />
					<Cifra valor={numero(total.sin_tocar)} etiqueta={`sin tocar en más de ${d.sin_tocar_dias} días`} detalle="ni se visitaron ni se volvieron a asignar" onValor={total.sin_tocar ? () => onAbrir('todos', 'sin_tocar') : undefined} etiquetaValor="Ver las que nadie ha tocado" />
					<Cifra valor={numero(total.no_vigentes)} etiqueta="de quien ya no puede trabajarlas" detalle="dadas de baja, de prueba, de sistema o sin este servicio" onValor={total.no_vigentes ? () => onAbrir('todos', 'no_vigentes') : undefined} etiquetaValor="Ver las de quien ya no puede trabajarlas" />
				</Box>
				<AvisoAdeudo adeudo={d.adeudo_app} sx={{ mb: 2 }} />
				{d.gestores.length === 0 ? <EstadoPantalla icono={GroupsOutlinedIcon} titulo="No hay gestores en este servicio" descripcion="Asígnales el servicio en Usuarios para poder darles cuentas." /> : (
					<Tarjeta id="titulo-gestores" data-ayuda="asignacion-gestores" titulo="Gestores"
						descripcion={`Le alcanza para: cuentas asignadas entre visitas por día. Visitas por día: promedio de los días con visitas${d.ritmo.desde ? `, ${rangoTexto(d.ritmo.desde, d.ritmo.hasta)}` : ''}.${d.solo_equipo ? ' Ves solo a tu equipo.' : ''}`}
						acciones={<TextField size="small" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar gestor" inputProps={{ 'aria-label': 'Buscar gestor' }} sx={{ width: { xs: '100%', sm: 220 } }} />}>
						{filas.length === 0 ? <Typography sx={{ color: colores.texto2 }}>Ningún gestor con ese nombre.</Typography> : (
							<TableContainer sx={tablaAlFinal}>
								<Table size="small" aria-label="Carga por gestor" sx={{ ...compacta, minWidth: 700, '& td, & th': { ...compacta['& td, & th'], px: '10px' } }}>
									<TableHead><TableRow sx={{ bgcolor: colores.banda }}>
										<TableCell sx={fijaIzquierdaEncabezado} sortDirection={campo === 'nombre' ? sentido : false}>{encabezado('nombre', 'Gestor')}</TableCell>
										{COLUMNAS.map(([c, t]) => <TableCell key={c} sx={{ ...celda, whiteSpace: 'normal' }} sortDirection={campo === c ? sentido : false}>{encabezado(c, t)}</TableCell>)}
									</TableRow></TableHead>
									<TableBody>
										{filas.map((g) => (
											<TableRow key={g.id_usuario} hover sx={filaSolida}>
												<TableCell sx={{ ...fijaIzquierda, minWidth: { xs: 160, sm: 200 }, maxWidth: { xs: 170, sm: 320 } }}>
													<ButtonBase onClick={() => onAbrir(g.id_usuario)} disabled={!g.asignadas} sx={{ font: 'inherit', textAlign: 'left', color: g.asignadas ? colores.accion : colores.tinta, fontWeight: 500, '&:hover': { textDecoration: 'underline' } }}>{g.nombre}</ButtonBase>
													{g.estado && <Box sx={{ mt: 0.25 }} title={ESTADO_PERSONA[g.estado].detalle}><ChipEstado tipo="advertencia">{ESTADO_PERSONA[g.estado].texto}</ChipEstado></Box>}
													{!g.estado && !g.app && <Box sx={{ mt: 0.25 }} title="No verá sus cuentas hasta que se le dé acceso en Usuarios"><ChipEstado tipo="neutro">Sin acceso a la app</ChipEstado></Box>}
												</TableCell>
												<TableCell sx={celda}>{g.alcanza_dias === null ? <Box component="span" sx={{ color: colores.texto2 }}>No se puede calcular</Box> : plural(g.alcanza_dias, 'día hábil', 'días hábiles')}</TableCell>
												<TableCell sx={celda}>{numero(g.asignadas)}{g.en_app < g.asignadas && <Typography component="div" sx={{ fontSize: letra.nota, color: colores.texto3 }}>{numero(g.asignadas - g.en_app)} sin adeudo</Typography>}</TableCell>
												<TableCell sx={celda}>{numero(g.vencidas)}</TableCell>
												<TableCell sx={celda}>{numero(g.sin_tocar)}</TableCell>
												<TableCell sx={celda}>{g.visitas_por_dia === null ? 'Sin visitas' : numero(g.visitas_por_dia)}</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</TableContainer>
						)}
					</Tarjeta>
				)}
			</Box>
		</Box>
	)
}
Gestores.propTypes = { lectura: PropTypes.object.isRequired, preferencia: PropTypes.object.isRequired, sinTocar: PropTypes.number.isRequired, onSinTocar: PropTypes.func.isRequired, orden: PropTypes.array.isRequired, onOrden: PropTypes.func.isRequired, onAbrir: PropTypes.func.isRequired }

export default Gestores
