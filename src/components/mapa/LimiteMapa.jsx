// Límite de error para mapas: si el mapa falla (WebGL no disponible, contexto perdido o cualquier error al dibujarlo),
// solo esa zona muestra el aviso con "Reintentar"; el resto de la pantalla sigue funcionando.
import { Component } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, Typography } from '@mui/material'
import MapOutlinedIcon from '@mui/icons-material/MapOutlined'
import { colores, esquinas, iconos, letra } from '../../tema/nombres'
import { DETALLE_WEBGL } from '../../utils/mapaSeguro'

export const AvisoMapa = ({ alto = 360, titulo = 'No se pudo cargar el mapa en este navegador', detalle, onReintentar }) => (
	<Box
		role="status"
		sx={{ height: alto, border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: colores.banda, px: 2, textAlign: 'center' }}
	>
		<MapOutlinedIcon sx={{ fontSize: iconos.aviso, color: colores.deshabilitado }} aria-hidden />
		<Typography sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, mt: 1 }}>{titulo}</Typography>
		{detalle && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.5, maxWidth: 420 }}>{detalle}</Typography>}
		{onReintentar && (
			<Button variant="outlined" onClick={onReintentar} sx={{ mt: 2 }}>
				Reintentar
			</Button>
		)}
	</Box>
)
AvisoMapa.propTypes = { alto: PropTypes.number, titulo: PropTypes.string, detalle: PropTypes.string, onReintentar: PropTypes.func }

class LimiteMapa extends Component {
	constructor(props) {
		super(props)
		this.state = { error: false, intento: 0 }
	}

	static getDerivedStateFromError() {
		return { error: true }
	}

	componentDidCatch(error) {
		console.error('Mapa: error al dibujarlo:', error?.message)
	}

	render() {
		if (this.state.error) {
			return (
				<AvisoMapa
					alto={this.props.alto}
					detalle={DETALLE_WEBGL}
					onReintentar={() => this.setState((s) => ({ error: false, intento: s.intento + 1 }))}
				/>
			)
		}
		// La clave cambia en cada reintento: el mapa se vuelve a crear desde cero.
		return <Box key={this.state.intento} sx={{ minWidth: 0 }}>{this.props.children}</Box>
	}
}

LimiteMapa.propTypes = { children: PropTypes.node, alto: PropTypes.number }

export default LimiteMapa
