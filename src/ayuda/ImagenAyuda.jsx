// S21-b: una imagen de la ayuda, en el tema que se está viendo. Al tocarla se ve grande; Atrás la cierra y deja el panel.
// Las genera `npm run ayuda:imagenes` con datos inventados. Si no carga, no se muestra: los pasos escritos bastan.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Box, ButtonBase, Dialog, IconButton } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import useCapa from '../hooks/useCapa'
import { useHoja } from '../tema/hojas'
import { colores, esquinas } from '../tema/nombres'

const Grande = ({ src, alt, ancho, onCerrar }) => {
	const cerrar = useCapa(true, onCerrar)
	return (
		<Dialog open onClose={() => cerrar()} maxWidth={false} aria-label={alt} PaperProps={{ sx: { m: 1, maxWidth: 'calc(100% - 16px)', maxHeight: 'calc(100% - 16px)' } }}>
			<Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 0.5 }}>
				<IconButton onClick={() => cerrar()} aria-label="Cerrar imagen" size="small"><CloseIcon /></IconButton>
			</Box>
			{/* En teléfono va a su tamaño y se desliza de lado: así las letras se leen. */}
			<Box tabIndex={0} sx={{ overflow: 'auto' }}>
				<Box component="img" src={src} alt={alt} sx={{ display: 'block', maxWidth: 'none', height: 'auto', width: { xs: ancho, sm: `min(${Math.round(ancho * 1.4)}px, calc(100vw - 40px))` } }} />
			</Box>
		</Dialog>
	)
}
Grande.propTypes = { src: PropTypes.string.isRequired, alt: PropTypes.string.isRequired, ancho: PropTypes.number.isRequired, onCerrar: PropTypes.func.isRequired }

// medida: { ancho, alto, v } de src/ayuda/imagenes/<módulo>.js.
const ImagenAyuda = ({ modulo, nombre, alt, medida }) => {
	const tema = useHoja() === 'oscuro' ? 'oscuro' : 'claro'
	const [grande, setGrande] = useState(false)
	const [falla, setFalla] = useState(null) // la dirección que no cargó
	if (!medida) return null
	const src = `/ayuda/${modulo}/${nombre}.${tema}.webp?v=${medida.v}`
	if (falla === src) return null
	return (
		<>
			<ButtonBase onClick={() => setGrande(true)} aria-label={`Ver grande: ${alt}`} aria-haspopup="dialog"
				sx={{ display: 'block', width: '100%', maxWidth: medida.ancho, borderRadius: esquinas.control, border: `1px solid ${colores.linea}`, overflow: 'hidden', '&.Mui-focusVisible': { outline: `2px solid ${colores.accion}`, outlineOffset: 2 } }}>
				<Box component="img" src={src} alt="" loading="lazy" decoding="async" width={medida.ancho} height={medida.alto} onError={() => setFalla(src)}
					sx={{ display: 'block', width: '100%', height: 'auto' }} />
			</ButtonBase>
			{grande && <Grande src={src} alt={alt} ancho={medida.ancho} onCerrar={() => setGrande(false)} />}
		</>
	)
}
ImagenAyuda.propTypes = { modulo: PropTypes.string.isRequired, nombre: PropTypes.string.isRequired, alt: PropTypes.string.isRequired, medida: PropTypes.shape({ ancho: PropTypes.number, alto: PropTypes.number, v: PropTypes.string }) }

export default ImagenAyuda
