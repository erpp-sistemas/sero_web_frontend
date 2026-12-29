// S21-a: lo que abre el botón "?": qué es, para qué sirve y cómo se hace cada cosa. Solo las tareas que la persona puede hacer.
// S21-c: también se abre desde Ctrl+K (con la respuesta arriba) y desde una novedad. Fuera de su pantalla ofrece "Ir a …" (onIr).
import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Skeleton, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import PanelLateral from '../scenes/tableros/gerente/PanelLateral'
import { colores, letra, pesoLetra } from '../tema/nombres'
import ImagenAyuda from './ImagenAyuda'
import { enPantalla } from './pantalla'
import { puntosDe, tareasDe } from './reglas'

const Titulo = ({ children, sx }) => <Typography component="h3" sx={{ fontSize: letra.destacado, fontWeight: pesoLetra.titulo, color: colores.tinta, mt: 3, mb: 1, ...sx }}>{children}</Typography>
Titulo.propTypes = { children: PropTypes.node, sx: PropTypes.object }

const Tarea = ({ tarea, modulo, frases, fotos, abierta, onAbrir, onDonde, onIr }) => {
	const donde = abierta && !onIr ? tarea.donde.find((d) => enPantalla(d.marca)) : null // si no hay a dónde señalar, no se ofrece
	const id = `ayuda-${tarea.clave}`
	return (
		<Accordion disableGutters elevation={0} square expanded={abierta} onChange={(_, si) => onAbrir(si ? tarea.clave : null)}
			TransitionProps={{ unmountOnExit: true }} sx={{ bgcolor: 'transparent', border: 0, borderBottom: `1px solid ${colores.linea}`, borderRadius: 0, boxShadow: 'none', '&::before': { display: 'none' } }}>
			<AccordionSummary expandIcon={<ExpandMoreIcon />} id={id} aria-controls={`${id}-pasos`} sx={{ px: 0, minHeight: 48 }}>
				<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{tarea.titulo}</Typography>
			</AccordionSummary>
			<AccordionDetails id={`${id}-pasos`} sx={{ px: 0, pt: 0, pb: 2 }}>
				<Box component="ol" sx={{ m: 0, pl: 2.5, display: 'grid', gap: 1, color: colores.texto2, '& li': { listStyle: 'decimal' }, '& li::marker': { color: colores.tinta, fontWeight: 500 } }}>
					{tarea.pasos.map((p) => <li key={p}><Typography component="span">{p}</Typography></li>)}
				</Box>
				{tarea.cuidado && <Typography sx={{ mt: 1.5, color: colores.texto2 }}><Box component="strong" sx={{ fontWeight: 500, color: colores.tinta }}>Ten en cuenta:</Box> {tarea.cuidado}</Typography>}
				{donde && <Button variant="outlined" size="small" sx={{ mt: 2 }} onClick={() => onDonde({ marca: donde.marca, titulo: tarea.titulo, texto: donde.texto })}>Muéstrame dónde</Button>}
				{onIr && <Button variant="outlined" size="small" sx={{ mt: 2 }} onClick={() => onIr(tarea)}>Ir {frases.a}</Button>}
				{tarea.imagenes?.length > 0 && (
					<Box sx={{ mt: 2, display: 'grid', gap: 1.5 }}>
						{tarea.imagenes.map((i) => <ImagenAyuda key={i.nombre} modulo={modulo} nombre={i.nombre} alt={i.alt} medida={fotos?.[i.nombre]} />)}
						<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Imagen de ejemplo, con datos inventados. Los números son los de los pasos. Tócala para verla grande.</Typography>
					</Box>
				)}
			</AccordionDetails>
		</Accordion>
	)
}
Tarea.propTypes = {
	tarea: PropTypes.object.isRequired, modulo: PropTypes.string.isRequired, frases: PropTypes.object.isRequired, fotos: PropTypes.object,
	abierta: PropTypes.bool.isRequired, onAbrir: PropTypes.func.isRequired, onDonde: PropTypes.func, onIr: PropTypes.func,
}

const Contenido = ({ modulo, frases, contenido, tiene, busqueda, tarea, conRecorrido, onDonde, onRecorrido, onIr }) => {
	const { tareas, abierta: primera } = useMemo(() => tareasDe(contenido.tareas, tiene, busqueda, tarea), [contenido, tiene, busqueda, tarea])
	const [abierta, setAbierta] = useState(primera)
	const respuesta = Boolean(tarea) && primera === tarea // preguntó algo: lo primero que ve es cómo se hace
	const queEs = (
		<>
			<Typography sx={{ fontSize: letra.lectura, color: colores.tinta, mt: respuesta ? 3 : 0 }}>{contenido.queEs}</Typography>
			{onIr && !respuesta && <Button variant="contained" sx={{ mt: 2 }} onClick={() => onIr(null)}>Ir {frases.a}</Button>}
			<Titulo>Para qué sirve</Titulo>
			<Box component="ul" sx={{ m: 0, pl: 2.5, display: 'grid', gap: 0.5, color: colores.texto2, '& li': { listStyle: 'disc' } }}>
				{puntosDe(contenido.paraQue, tiene).map((x) => <li key={x}><Typography component="span">{x}</Typography></li>)}
			</Box>
		</>
	)
	// A quien solo ve y no tiene tareas no se le muestra el apartado vacío.
	const como = tareas.length > 0 && (
		<>
			<Titulo sx={{ mb: 0, mt: respuesta ? 0 : 3 }}>Cómo se hace</Titulo>
			{tareas.map((t) => <Tarea key={t.clave} tarea={t} modulo={modulo} frases={frases} fotos={contenido.fotos} abierta={t.clave === abierta} onAbrir={setAbierta} onDonde={onDonde} onIr={onIr} />)}
		</>
	)
	return (
		<>
			{respuesta ? <>{como}{queEs}</> : <>{queEs}{como}</>}
			{conRecorrido && <Button onClick={onRecorrido} sx={{ mt: 2, ml: -1 }}>Volver a ver el recorrido</Button>}
		</>
	)
}
Contenido.propTypes = {
	modulo: PropTypes.string.isRequired, frases: PropTypes.object.isRequired, contenido: PropTypes.object.isRequired, tiene: PropTypes.func.isRequired, busqueda: PropTypes.string,
	tarea: PropTypes.string, conRecorrido: PropTypes.bool, onDonde: PropTypes.func, onRecorrido: PropTypes.func, onIr: PropTypes.func,
}

// vez: cambia cada que se pide otra respuesta con el panel abierto.
const PanelAyuda = ({ modulo, frases, contenido, error, control, onCerrar, vez, ...resto }) => (
	<PanelLateral titulo={`Ayuda ${frases.de}`} onCerrar={onCerrar} control={control}>
		{contenido ? <Contenido key={vez ?? 0} modulo={modulo} frases={frases} contenido={contenido} {...resto} /> : error
			? <Alert severity="error">No se pudo cargar la ayuda. Vuelve a cargar la página e intenta de nuevo.</Alert>
			: <Box aria-busy="true" aria-label="Cargando la ayuda">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} height={40} />)}</Box>}
	</PanelLateral>
)
PanelAyuda.propTypes = { modulo: PropTypes.string.isRequired, frases: PropTypes.object.isRequired, contenido: PropTypes.object, error: PropTypes.bool, control: PropTypes.object, onCerrar: PropTypes.func.isRequired, vez: PropTypes.number }

export default PanelAyuda
