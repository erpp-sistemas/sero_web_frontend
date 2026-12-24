// S08-d Calidad de evidencia: qué le falta a las visitas del periodo y a las posiciones de los predios, y dónde se resuelve cada cosa.
import PropTypes from 'prop-types'
import { Box, Button, Typography } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import { colores, letra, pesoLetra } from '../../../tema/nombres'
import { nombrePeriodo, numero, pct, plural, tnum } from './comun'
import { Accion, Cambio, Cifra, Seccion } from './piezas'

// La cifra ya está dentro de la tarjeta de la sección.
const SIN_TARJETA = { bgcolor: 'transparent', border: 0, boxShadow: 'none', p: 0 }

const Fila = ({ n, titulo, detalle, accion }) => (
	<Box component="li" sx={{ display: 'grid', gridTemplateColumns: { xs: '64px minmax(0, 1fr)', md: '72px minmax(0, 1fr) auto' }, columnGap: 2, alignItems: 'center', py: 1.25, borderTop: `1px solid ${colores.linea}` }}>
		<Typography sx={{ fontSize: letra.subtitulo, fontWeight: pesoLetra.titulo, textAlign: 'right', color: n ? colores.tinta : colores.texto3, ...tnum }}>{numero(n)}</Typography>
		<Box sx={{ minWidth: 0 }}>
			<Typography sx={{ color: colores.tinta }}>{titulo}</Typography>
			{detalle && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{detalle}</Typography>}
		</Box>
		{accion && n > 0 && <Accion onClick={accion.hacer} sx={{ gridColumn: { xs: 2, md: 3 }, mx: 0 }}>{accion.texto} ›</Accion>}
	</Box>
)
Fila.propTypes = { n: PropTypes.number, titulo: PropTypes.string, detalle: PropTypes.node, accion: PropTypes.object }

const Evidencia = ({ d, enlaces, contra, verVisitas }) => {
	const pos = d.posiciones
	const conSugerencia = (x) => (x.con_sugerencia ? ` ${plural(x.con_sugerencia, 'tiene', 'tienen')} una posición sugerida lista para usar.` : '')
	return (
		<Seccion id="evidencia" titulo="Calidad de evidencia" descripcion="Una visita completa lleva foto de evidencia y ubicación; si el predio se localizó, también foto de fachada. Sin eso no hay ficha."
			acciones={enlaces.descargas ? <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={enlaces.descargas}>Descargar gestiones</Button> : null}>
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '240px minmax(0, 1fr)' }, gap: 4, alignItems: 'start' }}>
				<Cifra sx={SIN_TARJETA} valor={pct(d.pct_completas)} etiqueta="Visitas completas"
					detalle={d.visitas ? <>{numero(d.completas)} de {numero(d.completas + d.incompletas)} ya revisadas<br /><Cambio actual={d.pct_completas} anterior={d.anterior.pct_completas} contra={contra} puntos sinAntes="Sin visitas en el periodo anterior" /></> : `Sin visitas en ${nombrePeriodo(d.periodo)}`} />
				<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', '& > li:first-of-type': { borderTop: { lg: 'none' } } }}>
					<Fila n={d.incompletas} titulo="Visitas incompletas"
						detalle={d.incompletas ? `${numero(d.sin_evidencia)} sin evidencia, ${numero(d.sin_fachada)} sin fachada y ${numero(d.sin_ubicacion)} sin ubicación (a una visita le puede faltar más de una cosa). De ${plural(d.gestores_incompletas, 'gestor', 'gestores')}.` : 'A ninguna le falta nada.'}
						accion={{ texto: 'Ver por gestor', hacer: () => verVisitas('incompletas') }} />
					<Fila n={d.por_sincronizar} titulo="Visitas que esperan sus fotos" detalle="Son de hoy y el gestor aún no las sube. Mañana, si siguen así, cuentan como incompletas."
						accion={{ texto: 'Ver por gestor', hacer: () => verVisitas('esperan') }} />
					<Fila n={pos.sin_posicion.total} titulo="Cuentas sin posición en el mapa" detalle={`Su ficha sale con “Mapa no disponible”.${conSugerencia(pos.sin_posicion)}`} accion={enlaces.posiciones && { texto: 'Corregir', hacer: () => enlaces.posiciones('sin_posicion') }} />
					<Fila n={pos.aproximadas.total} titulo="Cuentas con punto compartido" detalle={`Varias cuentas tienen el mismo punto: es el de la calle, no el del predio.${conSugerencia(pos.aproximadas)}`} accion={enlaces.posiciones && { texto: 'Corregir', hacer: () => enlaces.posiciones('aproximadas') }} />
					<Fila n={pos.fuera_del_area.total} titulo="Cuentas con el punto fuera de la plaza" detalle={`Su posición está mal capturada.${conSugerencia(pos.fuera_del_area)}`} accion={enlaces.posiciones && { texto: 'Corregir', hacer: () => enlaces.posiciones('fuera_del_area') }} />
				</Box>
			</Box>
			{enlaces.fotos && (
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 2 }}>
					¿Te mandaron las fotos por otro medio? <Accion onClick={enlaces.fotos} sx={{ minHeight: 24, mx: 0 }}>Subirlas en Fotos de las visitas ›</Accion>
				</Typography>
			)}
		</Seccion>
	)
}
Evidencia.propTypes = { d: PropTypes.object.isRequired, enlaces: PropTypes.object.isRequired, contra: PropTypes.string, verVisitas: PropTypes.func.isRequired }

export default Evidencia
