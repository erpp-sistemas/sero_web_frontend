// Asignaciones de la persona que ya no existen en el catálogo de plazas, servicios y procesos (decisión 3 de
// docs/decisiones/usuarios-foto-y-asignaciones-inexistentes.md). El árbol solo dibuja lo que existe, así que estas no
// se veían ni se podían quitar. Se conservan hasta que se quiten y se guarde (la app todavía las lee: regla 10); al
// guardar, la auditoría registra cuáles se quitaron.
import PropTypes from 'prop-types'
import { Box, Button, Typography } from '@mui/material'
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { ChipEstado } from './comunes'
import { claveAlcance } from './utilidades'

const ESTADO = { desactivada: 'desactivado', no_existe: 'ya no existe' }
const porQue = (a) => {
	const partes = []
	if (a.estado_plaza !== 'activa') partes.push(`plaza ${ESTADO[a.estado_plaza]}`.replace('desactivado', 'desactivada'))
	if (a.estado_servicio !== 'activa') partes.push(`servicio ${ESTADO[a.estado_servicio]}`)
	if (a.estado_proceso !== 'activa') partes.push(`proceso ${ESTADO[a.estado_proceso]}`)
	return partes.length ? partes.join(' · ') : 'esa plaza ya no tiene ese servicio y proceso'
}

const AsignacionesInexistentes = ({ lista, seleccion, deshabilitado = false, onCambiar }) => {
	if (!lista.length) return null
	const quitar = (clave) => {
		const nueva = new Set(seleccion)
		nueva.delete(clave)
		onCambiar(nueva)
	}
	const devolver = (clave) => onCambiar(new Set([...seleccion, clave]))
	const quedan = lista.filter((a) => seleccion.has(claveAlcance(a.id_plaza, a.id_servicio, a.id_proceso))).length
	return (
		<Box component="section" aria-labelledby="titulo-inexistentes" sx={{ mb: 2, p: 2, border: `1px solid ${colores.avisoLinea}`, bgcolor: colores.avisoFondo, borderRadius: esquinas.tarjeta }}>
			<Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
				<WarningAmberOutlinedIcon sx={{ fontSize: iconos.medio, color: colores.aviso }} aria-hidden />
				<Typography id="titulo-inexistentes" sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta }}>
					Asignaciones que ya no existen en el catálogo ({quedan})
				</Typography>
			</Box>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.5, mb: 1 }}>
				No aparecen en el árbol de abajo. Se conservan tal cual (la app todavía las lee) hasta que las quites y guardes los cambios.
			</Typography>
			<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
				{lista.map((a) => {
					const clave = claveAlcance(a.id_plaza, a.id_servicio, a.id_proceso)
					const sigue = seleccion.has(clave)
					const nombre = `${a.plaza ?? `Plaza ${a.id_plaza}`} › ${a.servicio ?? `Servicio ${a.id_servicio}`} › ${a.proceso ?? `Proceso ${a.id_proceso}`}`
					return (
						<Box component="li" key={clave} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', py: 0.75, borderTop: `1px solid ${colores.avisoLinea}` }}>
							<Typography sx={{ fontSize: letra.apoyo, color: sigue ? colores.tinta : colores.texto3, textDecoration: sigue ? 'none' : 'line-through', flex: '1 1 260px' }}>
								{nombre}
							</Typography>
							<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{porQue(a)}</Typography>
							{sigue ? (
								<Button size="small" disabled={deshabilitado} onClick={() => quitar(clave)} sx={{ height: 32, color: colores.error, bgcolor: colores.errorFondo, '&:hover': { bgcolor: colores.errorFondo, borderColor: colores.errorLinea } }} aria-label={`Quitar ${nombre}`}>
									Quitar
								</Button>
							) : (
								<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
									<ChipEstado tipo="advertencia">Se quitará al guardar</ChipEstado>
									<Button size="small" disabled={deshabilitado} onClick={() => devolver(clave)} sx={{ height: 28, color: colores.marino }}>Deshacer</Button>
								</Box>
							)}
						</Box>
					)
				})}
			</Box>
		</Box>
	)
}

AsignacionesInexistentes.propTypes = {
	lista: PropTypes.array.isRequired,
	seleccion: PropTypes.instanceOf(Set).isRequired,
	deshabilitado: PropTypes.bool,
	onCambiar: PropTypes.func.isRequired,
}

export default AsignacionesInexistentes
