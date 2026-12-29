// S05-H5.16-c: cómo deben mandar las fotos los gestores ("CUENTA TIPO FECHA"). Se puede plegar (se recuerda) y copiar
// como texto listo para pegar en el grupo.
import { useState } from 'react'
import { Box, Button, ButtonBase, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { RELLENO, estiloTarjeta } from '../../../components/piezas/estilos'
import { mono } from './comun'

const TEXTO = `Cómo mandar las fotos:
Una foto por mensaje. En el pie de foto escribe: CUENTA TIPO FECHA

101-1-338080 F 09-12     (F = fachada)
101-1-338080 E 09-12     (E = evidencia)

La fecha (día-mes) es el día de la visita, no el día en que la mandas.

Si todas las fotos son de las visitas de un mismo día, puedes omitir la fecha:
101-1-338080 F
101-1-338080 E
Y avisa en el mensaje qué día fueron las visitas (por ejemplo: "Fotos del 14-12"); quien las sube elige esa fecha en la pantalla.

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
		<Box component="section" aria-labelledby="titulo-instrucciones" data-ayuda="fotos-instrucciones" sx={{ ...estiloTarjeta, mb: 2 }}>
			<ButtonBase onClick={alternar} aria-expanded={abierta} sx={{ width: '100%', justifyContent: 'flex-start', gap: 1, px: RELLENO, py: 1.5, borderRadius: esquinas.tarjeta }}>
				<ExpandMoreIcon sx={{ fontSize: iconos.medio, color: colores.marino, transform: abierta ? 'none' : 'rotate(-90deg)' }} />
				<Typography id="titulo-instrucciones" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta }}>¿Cómo deben enviar las fotos?</Typography>
			</ButtonBase>
			{abierta && (
				<Box sx={{ px: RELLENO, pb: RELLENO, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between' }}>
					<Box>
						<Typography sx={{ color: colores.texto2, mb: 0.5 }}>Una foto por mensaje. En el pie de foto: <b>CUENTA TIPO FECHA</b> (la fecha, día-mes, es el día de la visita).</Typography>
						<Typography sx={{ ...mono, color: colores.tinta }}>101-1-338080 F 09-12 &nbsp;&nbsp;F = fachada</Typography>
						<Typography sx={{ ...mono, color: colores.tinta }}>101-1-338080 E 09-12 &nbsp;&nbsp;E = evidencia</Typography>
						<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.5 }}>Si todas son del mismo día, elige abajo la “Fecha de las visitas” y los archivos pueden llamarse solo <Box component="span" sx={mono}>101-1-338080 F.jpg</Box>.</Typography>
					</Box>
					<Box sx={{ display: 'flex', flexDirection: 'row-reverse', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
						<Button variant="outlined" onClick={copiar}>Copiar instrucciones</Button>
						<Typography aria-live="polite" sx={{ fontSize: letra.nota, color: colores.texto3 }}>{copiado}</Typography>
					</Box>
				</Box>
			)}
		</Box>
	)
}

export default InstruccionesFotos
