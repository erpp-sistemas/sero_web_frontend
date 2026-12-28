// S22-d: "¿Qué hay que atender?" de Hoy en campo. Cada aviso (los arma el servidor, ordenados por gravedad) abre un panel con sus casos y la
// acción, o lleva a Gestiones por completar. Sin avisos: "Todo en orden por ahora".
import PropTypes from 'prop-types'
import { Box, ButtonBase, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { estiloTarjeta } from '../../../components/piezas/estilos'

const ICONO = {
	error: { Icono: ErrorOutlineIcon, color: colores.error },
	advertencia: { Icono: WarningAmberOutlinedIcon, color: colores.aviso },
	info: { Icono: InfoOutlinedIcon, color: colores.texto3 },
}
const orilla = { xs: 2, md: 2.5 }

const RequiereAtencion = ({ titulo, alertas, notas = [], vacio = 'Todo en orden por ahora.', textoAccion, onAbrir }) => (
	<Box component="section" aria-labelledby="titulo-atencion" sx={{ ...estiloTarjeta, mb: 2, overflow: 'hidden' }}>
		<Typography id="titulo-atencion" variant="h2" component="h2" sx={{ color: colores.tinta, px: orilla, pt: orilla, pb: 1 }}>
			{titulo}
		</Typography>
		{notas.map((n) => <Typography key={n} sx={{ fontSize: letra.apoyo, color: colores.texto2, px: orilla, pb: 1 }}>{n}</Typography>)}
		{alertas.length === 0 ? (
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: orilla, pt: 0.5, pb: 2 }}>
				<CheckCircleOutlineIcon sx={{ fontSize: iconos.normal, color: colores.exito }} />
				<Typography sx={{ color: colores.tinta }}>{vacio}</Typography>
			</Box>
		) : (
			<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
				{alertas.map((a, i) => {
					const { Icono, color } = ICONO[a.gravedad] ?? ICONO.advertencia
					return (
						<Box
							component="li"
							key={a.tipo}
							sx={{ display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 0.5, sm: 1.5 }, pl: orilla, pr: { xs: 2, md: 1.5 }, py: 1.25, borderTop: i === 0 ? 'none' : `1px solid ${colores.linea}` }}
						>
							<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, flex: 1, minWidth: 0 }}>
								<Icono sx={{ fontSize: iconos.normal, color, mt: '1px' }} aria-hidden />
								<Typography sx={{ color: colores.tinta }}>{a.texto}</Typography>
							</Box>
							<ButtonBase
								onClick={() => onAbrir(a)}
								aria-label={`${textoAccion(a).replace(' ›', '')}: ${a.texto}`}
								sx={{ color: colores.marino, fontSize: letra.apoyo, fontWeight: 500, px: 1, minHeight: 32, ml: { xs: 4, sm: 0 }, whiteSpace: 'nowrap', borderRadius: esquinas.control, '&:hover': { bgcolor: colores.accionSuave } }}
							>
								{textoAccion(a)}
							</ButtonBase>
						</Box>
					)
				})}
			</Box>
		)}
	</Box>
)

RequiereAtencion.propTypes = {
	titulo: PropTypes.string.isRequired,
	alertas: PropTypes.arrayOf(PropTypes.shape({ tipo: PropTypes.string, gravedad: PropTypes.string, texto: PropTypes.string })).isRequired,
	notas: PropTypes.arrayOf(PropTypes.string), // feriado y "Hoy no es obligatorio checar", una sola vez
	vacio: PropTypes.string,
	textoAccion: PropTypes.func.isRequired,
	onAbrir: PropTypes.func.isRequired,
}

export default RequiereAtencion
