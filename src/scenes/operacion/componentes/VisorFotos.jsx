// S05-H5.2: visor de fotos de una visita (DESIGN.md › Visor de fotos): imagen, metadatos en mono (cuenta, hora, tipo) y
// anterior/siguiente. S05-H5.3: dice de dónde viene la foto (campo, subida desde la web o agregada desde Operación). Las URL vienen firmadas del backend; si vencen, src/utils/renovarFotosVencidas las renueva.
import PropTypes from 'prop-types'
import { Box, Dialog, IconButton, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { colores } from '../../../tema/seroTheme'
import { etiquetaFoto, hora } from './utilidades'
import { origenFoto, textoHoraFoto } from './ajustesFotos'

const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 12 }

const VisorFotos = ({ abierto, fotos, indice, cuenta, onCambiar, onCerrar }) => {
	const foto = fotos[indice]
	return (
		<Dialog open={abierto && Boolean(foto)} onClose={onCerrar} maxWidth="md" fullWidth aria-label={`Fotos de la cuenta ${cuenta}`}>
			{foto && (
				<Box sx={{ position: 'relative', bgcolor: colores.tinta }}>
					<IconButton onClick={onCerrar} aria-label="Cerrar" sx={{ position: 'absolute', top: 8, right: 8, color: '#fff', bgcolor: 'rgba(15,35,64,.5)', zIndex: 1 }}>
						<CloseIcon />
					</IconButton>
					<Box component="img" src={foto.url} alt={`${etiquetaFoto(foto.tipo)} de la cuenta ${cuenta}`} sx={{ display: 'block', width: '100%', maxHeight: '70vh', objectFit: 'contain' }} />
					{fotos.length > 1 && (
						<>
							<IconButton onClick={() => onCambiar((indice - 1 + fotos.length) % fotos.length)} aria-label="Foto anterior" sx={{ position: 'absolute', top: '45%', left: 8, color: '#fff', bgcolor: 'rgba(15,35,64,.5)' }}>
								<ChevronLeftIcon />
							</IconButton>
							<IconButton onClick={() => onCambiar((indice + 1) % fotos.length)} aria-label="Foto siguiente" sx={{ position: 'absolute', top: '45%', right: 8, color: '#fff', bgcolor: 'rgba(15,35,64,.5)' }}>
								<ChevronRightIcon />
							</IconButton>
						</>
					)}
					<Box sx={{ bgcolor: colores.blanco, px: 2, py: 1.5, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
						<Typography sx={{ fontSize: 14, fontWeight: 500, color: colores.tinta }}>{etiquetaFoto(foto.tipo)}</Typography>
						<Typography sx={{ ...mono, color: colores.texto2 }}>{cuenta}</Typography>
						<Typography sx={{ ...mono, color: foto.hora_fuente === 'asignada' ? colores.texto3 : colores.texto2 }}>{foto.hora_fuente ? textoHoraFoto(foto) : hora(foto.hora)}</Typography>
						{foto.en_ficha && <Typography sx={{ fontSize: 12, color: colores.tinta }}>★ Sale en la ficha</Typography>}
						{foto.origen !== undefined && (
							<Typography sx={{ fontSize: 12, color: foto.subida_web ? colores.marino : colores.texto3, fontWeight: foto.subida_web ? 500 : 400 }}>{origenFoto(foto)}</Typography>
						)}
						<Typography sx={{ fontSize: 12, color: colores.texto3, ml: 'auto' }}>
							{indice + 1} de {fotos.length}
						</Typography>
					</Box>
				</Box>
			)}
		</Dialog>
	)
}

VisorFotos.propTypes = {
	abierto: PropTypes.bool,
	fotos: PropTypes.array.isRequired,
	indice: PropTypes.number,
	cuenta: PropTypes.string,
	onCambiar: PropTypes.func.isRequired,
	onCerrar: PropTypes.func.isRequired,
}

export default VisorFotos
