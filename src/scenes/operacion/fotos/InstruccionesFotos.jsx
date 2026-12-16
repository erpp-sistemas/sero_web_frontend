// S05-H5.16-c: cómo deben mandar las fotos los gestores ("CUENTA TIPO FECHA"). Se puede plegar (se recuerda) y copiar
// como texto listo para pegar en el grupo.
import { useState } from 'react'
import { Box, Button, ButtonBase, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { colores } from '../../../tema/seroTheme'
import { mono } from './comun'

const TEXTO = `Cómo mandar las fotos:
Una foto por mensaje. En el pie de foto escribe: CUENTA TIPO FECHA

101-1-338080 F 09/12     (F = fachada)
101-1-338080 E 09/12     (E = evidencia)

La fecha es el día de la visita, no el día en que la mandas.

Si todas las fotos son de las visitas de un mismo día, puedes omitir la fecha:
101-1-338080 F
101-1-338080 E
Y avisa en el mensaje qué día fueron las visitas (por ejemplo: "Fotos del 14/12"); quien las sube elige esa fecha en la pantalla.

Evita:
- Varias fotos juntas con un solo texto.
- Mandar la foto sin la cuenta o sin F/E.
- Fotos de iPhone en formato HEIC: en Ajustes > Cámara > Formatos elige "Más compatible" (JPG).`

const CLAVE = 'sero.fotos.instrucciones'

const InstruccionesFotos = () => {
	const [abierta, setAbierta] = useState(() => localStorage.getItem(CLAVE) !== 'cerrada')
	const [copiado, setCopiado] = useState('')
	const alternar = () => setAbierta((v) => { localStorage.setItem(CLAVE, v ? 'cerrada' : 'abierta'); return !v })
	const copiar = async () => {
		try {
			await navigator.clipboard.writeText(TEXTO)
			setCopiado('Copiado. Pégalo en el grupo de WhatsApp.')
		} catch {
			setCopiado('No se pudo copiar: selecciona el texto y cópialo.')
		}
		setTimeout(() => setCopiado(''), 5000)
	}
	return (
		<Box component="section" aria-labelledby="titulo-instrucciones" sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px', mb: 3 }}>
			<ButtonBase onClick={alternar} aria-expanded={abierta} sx={{ width: '100%', justifyContent: 'flex-start', gap: 1, px: 2, py: 1.25 }}>
				<ExpandMoreIcon sx={{ fontSize: 18, color: colores.marino, transform: abierta ? 'none' : 'rotate(-90deg)' }} />
				<Typography id="titulo-instrucciones" sx={{ fontSize: 16, fontWeight: 500, color: colores.tinta }}>¿Cómo deben enviar las fotos?</Typography>
			</ButtonBase>
			{abierta && (
				<Box sx={{ px: 2, pb: 2, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between' }}>
					<Box>
						<Typography sx={{ color: colores.texto2, mb: 0.5 }}>Una foto por mensaje. En el pie de foto: <b>CUENTA TIPO FECHA</b> (la fecha es el día de la visita).</Typography>
						<Typography sx={{ ...mono, color: colores.tinta }}>101-1-338080 F 09/12 &nbsp;&nbsp;F = fachada</Typography>
						<Typography sx={{ ...mono, color: colores.tinta }}>101-1-338080 E 09/12 &nbsp;&nbsp;E = evidencia</Typography>
						<Typography sx={{ fontSize: 12, color: colores.texto3, mt: 0.5 }}>En un nombre de archivo la fecha lleva guion: <Box component="span" sx={mono}>101-1-338080 F 09-12.jpg</Box>.</Typography>
						<Typography sx={{ fontSize: 12, color: colores.texto3 }}>Si todas son del mismo día, elige abajo la “Fecha de las visitas” y los archivos pueden llamarse solo <Box component="span" sx={mono}>101-1-338080 F.jpg</Box>.</Typography>
					</Box>
					<Box sx={{ textAlign: 'right' }}>
						<Button variant="outlined" onClick={copiar}>Copiar instrucciones</Button>
						<Typography aria-live="polite" sx={{ fontSize: 12, color: colores.texto3, mt: 0.5, minHeight: 18 }}>{copiado}</Typography>
					</Box>
				</Box>
			)}
		</Box>
	)
}

export default InstruccionesFotos
