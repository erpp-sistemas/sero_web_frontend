// S02-H2.6: cuadrícula de permisos: grupos y pantallas en filas, acciones en columnas.
// La usan la matriz de roles (/roles-y-permisos) y las excepciones de cada persona (/usuarios/:id).
// Tabla compacta (DESIGN.md: tablas operativas grandes): encabezado fijo, casillas reales con etiqueta accesible.
// Va siempre dentro de una Tarjeta: la tabla llega a sus orillas; la columna de la pantalla queda fija al desplazar de lado.
// marca(codigo) → 'agregado' | 'quitado' | null: la celda lleva fondo y un signo (+ / −), nunca solo color.
import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Checkbox, InputAdornment, OutlinedInput, Tooltip, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { altos, colores, esquinas, letra } from '../../tema/nombres'
import { RELLENO, fijaIzquierda, tablaEnTarjeta } from '../piezas/estilos'
import { columnasUsadas, ACCIONES, accionPropia, nombrePropio } from './arbolPermisos'

const MARCAS = {
	agregado: { fondo: colores.exitoFondo, texto: colores.exito, signo: '+', nombre: 'Agregado' },
	quitado: { fondo: colores.errorFondo, texto: colores.error, signo: '−', nombre: 'Quitado' },
}

const normalizar = (t) => (t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const Celda = ({ permiso, etiqueta, valor, marca, bloqueo, deshabilitado, onCambiar }) => {
	if (!permiso) {
		return (
			<Box component="td" sx={{ textAlign: 'center', color: colores.texto3, borderBottom: `1px solid ${colores.linea}`, px: 1 }}>
				{/* S22-g: celda vacía; la nota de arriba lo explica una sola vez. */}
				<Box component="span" sx={visuallyHidden}>No aplica</Box>
			</Box>
		)
	}
	const m = marca ? MARCAS[marca] : null
	const casilla = (
		<Checkbox
			size="small"
			checked={valor}
			disabled={deshabilitado || Boolean(bloqueo)}
			onChange={(e) => onCambiar(permiso, e.target.checked)}
			inputProps={{ 'aria-label': `${etiqueta}${m ? ` (${m.nombre.toLowerCase()})` : ''}${bloqueo ? `. ${bloqueo}` : ''}` }}
			sx={{ p: 0.5, color: colores.texto3, '&.Mui-checked': { color: colores.marino }, '&.Mui-checked.Mui-disabled': { color: colores.texto3 } }}
		/>
	)
	return (
		<Box component="td" sx={{ textAlign: 'center', borderBottom: `1px solid ${colores.linea}`, px: 1, bgcolor: m?.fondo, whiteSpace: 'nowrap' }}>
			{bloqueo && !deshabilitado ? (
				<Tooltip title={bloqueo}>
					<span>{casilla}</span>
				</Tooltip>
			) : (
				casilla
			)}
			{m && (
				<Box component="span" aria-hidden sx={{ color: m.texto, fontSize: letra.apoyo, fontWeight: 500, ml: 0.25 }}>
					{m.signo}
				</Box>
			)}
		</Box>
	)
}

Celda.propTypes = {
	permiso: PropTypes.string,
	etiqueta: PropTypes.string,
	valor: PropTypes.bool,
	marca: PropTypes.oneOf(['agregado', 'quitado', null]),
	bloqueo: PropTypes.string,
	deshabilitado: PropTypes.bool,
	onCambiar: PropTypes.func,
}

// Leyenda visible arriba de la tabla: cada marca con su muestra real (fondo + signo) y su significado.
const Leyenda = ({ textos }) => (
	<Box component="ul" aria-label="Qué significan las marcas" sx={{ listStyle: 'none', p: 0, m: 0, mb: 1.5, display: 'flex', flexWrap: 'wrap', gap: { xs: 1, sm: 2.5 }, fontSize: letra.apoyo, color: colores.texto2 }}>
		{['agregado', 'quitado'].map((clave) => (
			<Box component="li" key={clave} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
				<Box component="span" aria-hidden sx={{ width: 22, height: 20, borderRadius: esquinas.miniatura, bgcolor: MARCAS[clave].fondo, color: MARCAS[clave].texto, fontWeight: 500, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
					{MARCAS[clave].signo}
				</Box>
				{textos[clave]}
			</Box>
		))}
		<Box component="li" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
			<Box component="span" aria-hidden sx={{ width: 22, height: 20, borderRadius: esquinas.miniatura, border: `1px solid ${colores.linea}`, bgcolor: colores.tarjeta }} />
			{textos.sinColor}
		</Box>
	</Box>
)

Leyenda.propTypes = {
	textos: PropTypes.shape({ agregado: PropTypes.string, quitado: PropTypes.string, sinColor: PropTypes.string }).isRequired,
}

// tablaEnTarjeta sin sus márgenes de la primera celda: aquí la sangría distingue el grupo de sus pantallas.
const marcoTabla = { ...tablaEnTarjeta, '& tr > :first-of-type': {}, '& tr > :last-child': { pr: 1.5 } }
const SANGRIA = { xs: 3.5, md: 4.5 }

const visuallyHidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }

const CuadriculaPermisos = ({ grupos, acciones = ACCIONES, valor, onCambiar, marca, bloqueo, deshabilitado, alto = 520, idTabla = 'cuadricula-permisos', leyenda }) => {
	const [buscar, setBuscar] = useState('')
	const columnas = useMemo(() => columnasUsadas(grupos, acciones), [grupos, acciones])
	const visibles = useMemo(() => {
		const b = normalizar(buscar.trim())
		if (!b) return grupos
		return grupos
			.map((g) => (normalizar(g.nombre).includes(b) ? g : { ...g, pantallas: g.pantallas.filter((p) => normalizar(p.nombre).includes(b)) }))
			.filter((g) => normalizar(g.nombre).includes(b) || g.pantallas.length)
	}, [grupos, buscar])

	const celdas = (recurso, nombre) =>
		columnas.map((col) => {
			const a = recurso.acciones.find((x) => x.accion === col.codigo)
			return (
				<Celda
					key={col.codigo}
					permiso={a?.codigo}
					etiqueta={nombrePropio(a) ?? `${col.nombre} en ${nombre}`}
					valor={a ? valor(a.codigo) : false}
					marca={a && marca ? marca(a.codigo) : null}
					bloqueo={a && bloqueo ? bloqueo(a.codigo, valor(a.codigo)) : null}
					deshabilitado={deshabilitado}
					onCambiar={onCambiar}
				/>
			)
		})

	const encabezado = { position: 'sticky', top: 0, zIndex: 1, bgcolor: colores.banda, borderBottom: `1px solid ${colores.linea}`, fontSize: letra.nota, fontWeight: 500, color: colores.texto3, px: 1, py: 1 }

	return (
		<Box>
			<OutlinedInput
				value={buscar}
				onChange={(e) => setBuscar(e.target.value)}
				placeholder="Buscar pantalla o grupo"
				size="small"
				inputProps={{ 'aria-label': 'Buscar pantalla o grupo', 'aria-controls': idTabla }}
				startAdornment={
					<InputAdornment position="start">
						<SearchIcon fontSize="small" sx={{ color: colores.texto3 }} />
					</InputAdornment>
				}
				sx={{ mb: 1.5, width: { xs: '100%', sm: 320 }, height: altos.control, bgcolor: colores.tarjeta }}
			/>
			<Typography sx={{ fontSize: letra.nota, color: colores.texto2, mb: 1 }}>Una casilla vacía es una acción que esa pantalla no tiene.</Typography>
			{leyenda && <Leyenda textos={leyenda} />}
			<Box sx={{ ...marcoTabla, maxHeight: alto, overflow: 'auto', bgcolor: colores.tarjeta }}>
				<Box component="table" id={idTabla} sx={{ borderCollapse: 'separate', borderSpacing: 0, width: '100%', minWidth: 150 + columnas.length * 80, fontSize: letra.apoyo }}>
					<Box component="thead">
						<Box component="tr">
							<Box component="th" scope="col" sx={{ ...encabezado, ...fijaIzquierda, bgcolor: colores.banda, textAlign: 'left', zIndex: 3, minWidth: 150, px: RELLENO }}>
								Pantalla
							</Box>
							{columnas.map((c) => (
								<Box component="th" scope="col" key={c.codigo} sx={{ ...encabezado, textAlign: 'center', width: 80, lineHeight: 1.2, fontSize: letra.chica, px: 0.5 }}>
									{c.nombre}
									{c.es_especial && (
										<Box component="span" sx={{ display: 'block', textTransform: 'none', letterSpacing: 0, color: colores.aviso, fontSize: letra.chica }}>
											no se deshace
										</Box>
									)}
								</Box>
							))}
						</Box>
					</Box>
					<Box component="tbody">
						{visibles.length === 0 && (
							<Box component="tr">
								<Box component="td" colSpan={columnas.length + 1} sx={{ p: 3, textAlign: 'center', color: colores.texto2, fontSize: letra.cuerpo }}>
									Ninguna pantalla coincide con “{buscar}”.
								</Box>
							</Box>
						)}
						{visibles.map((g) => [
							<Box component="tr" key={g.codigo} sx={{ bgcolor: colores.banda }}>
								<Box component="th" scope="row" sx={{ ...fijaIzquierda, textAlign: 'left', px: RELLENO, py: 0.5, borderBottom: `1px solid ${colores.linea}`, fontSize: letra.nota, fontWeight: 500, color: colores.texto3 }}>
									{g.nombre}
									{g.tipo === 'grupo' && <Box component="span" sx={visuallyHidden}> (grupo del menú)</Box>}
								</Box>
								{celdas(g, g.tipo === 'grupo' ? `grupo ${g.nombre}` : g.nombre)}
							</Box>,
							...g.pantallas.map((p) => (
								<Box component="tr" key={p.codigo} sx={{ bgcolor: colores.tarjeta, '&:hover': { bgcolor: colores.banda } }}>
									<Box component="th" scope="row" sx={{ ...fijaIzquierda, textAlign: 'left', pl: SANGRIA, pr: 1, py: 0.25, borderBottom: `1px solid ${colores.linea}`, fontWeight: 400, color: colores.tinta, fontSize: letra.apoyo }}>
										{p.nombre}
										{/* Qué significa cada columna genérica en esta pantalla ("Editar: Corregir") */}
										{(() => {
											const propias = columnas.map((col) => [col.nombre, accionPropia(p.acciones.find((x) => x.accion === col.codigo), col.nombre)]).filter(([, c]) => c)
											return propias.map(([col, c]) => (
												<Box component="span" key={col} sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>
													{col}: {c}
												</Box>
											))
										})()}
									</Box>
									{celdas(p, p.nombre)}
								</Box>
							)),
						])}
					</Box>
				</Box>
			</Box>
			<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 1 }}>
				Marcar una acción marca también “Ver” de su pantalla y de su grupo; quitar “Ver” quita las acciones que dependen de él.
			</Typography>
		</Box>
	)
}

CuadriculaPermisos.propTypes = {
	grupos: PropTypes.arrayOf(
		PropTypes.shape({
			codigo: PropTypes.string.isRequired,
			nombre: PropTypes.string,
			tipo: PropTypes.string, // 'grupo' = sección del menú; S19: 'modulo' sin sección (Inicio, Salud del sistema)
			acciones: PropTypes.array.isRequired,
			pantallas: PropTypes.array.isRequired,
		}),
	).isRequired,
	acciones: PropTypes.array,
	valor: PropTypes.func.isRequired,
	onCambiar: PropTypes.func.isRequired,
	marca: PropTypes.func,
	bloqueo: PropTypes.func,
	deshabilitado: PropTypes.bool,
	alto: PropTypes.number,
	idTabla: PropTypes.string,
	leyenda: PropTypes.shape({ agregado: PropTypes.string, quitado: PropTypes.string, sinColor: PropTypes.string }),
}

export default CuadriculaPermisos
