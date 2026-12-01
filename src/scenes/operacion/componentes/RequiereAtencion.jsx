// S05-H5.1: "Requiere tu atención": frases ordenadas por gravedad (las ordena el backend), cada una con un enlace que
// filtra la tabla (y el mapa). Si no hay nada, "Todo en orden por ahora".
import PropTypes from 'prop-types'
import { Box, ButtonBase, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import { colores } from '../../../tema/seroTheme'

const ICONO = {
	error: { Icono: ErrorOutlineIcon, color: '#B42318' },
	advertencia: { Icono: WarningAmberOutlinedIcon, color: '#9A5B00' },
}

const RequiereAtencion = ({ alertas, diaInhabil, onFiltrar, titulo = 'Requiere tu atención', vacio = 'Todo en orden por ahora' }) => (
	<Box component="section" aria-labelledby="titulo-atencion" sx={{ mb: 4 }}>
		<Typography id="titulo-atencion" variant="overline" component="h2" sx={{ textTransform: 'uppercase', display: 'block', mb: 1 }}>
			{titulo}
		</Typography>
		<Box sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px' }}>
			{alertas.length === 0 ? (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1.5 }}>
					<CheckCircleOutlineIcon sx={{ fontSize: 20, color: '#1E7A47' }} />
					<Typography sx={{ color: colores.tinta }}>
						{vacio}{diaInhabil ? '. Hoy es día inhábil: no hay alertas de entrada.' : '.'}
					</Typography>
				</Box>
			) : (
				alertas.map((a, i) => {
					const { Icono, color } = ICONO[a.gravedad] ?? ICONO.advertencia
					return (
						<Box
							key={a.tipo}
							sx={{
								display: 'flex',
								alignItems: { xs: 'flex-start', sm: 'center' },
								flexDirection: { xs: 'column', sm: 'row' },
								gap: { xs: 0.5, sm: 1.5 },
								px: 2,
								py: 1.25,
								borderTop: i === 0 ? 'none' : `1px solid ${colores.linea}`,
							}}
						>
							<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, flex: 1, minWidth: 0 }}>
								<Icono sx={{ fontSize: 20, color, mt: '1px' }} aria-hidden />
								<Typography sx={{ color: colores.tinta }}>{a.texto}</Typography>
							</Box>
							<ButtonBase
								onClick={() => onFiltrar(a.filtro)}
								sx={{ color: colores.marino, fontSize: 14, px: 1, py: 0.5, ml: { xs: 4, sm: 0 }, borderRadius: '4px', '&:hover': { bgcolor: colores.banda } }}
							>
								Ver en la tabla ›
							</ButtonBase>
						</Box>
					)
				})
			)}
		</Box>
	</Box>
)

RequiereAtencion.propTypes = {
	alertas: PropTypes.arrayOf(PropTypes.shape({ tipo: PropTypes.string, gravedad: PropTypes.string, texto: PropTypes.string, filtro: PropTypes.string })).isRequired,
	diaInhabil: PropTypes.bool,
	onFiltrar: PropTypes.func.isRequired,
	titulo: PropTypes.string,
	vacio: PropTypes.string,
}

export default RequiereAtencion
