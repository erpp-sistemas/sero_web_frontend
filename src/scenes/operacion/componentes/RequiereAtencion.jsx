// S05-H5.1: "Requiere tu atención": frases ordenadas por gravedad (las ordena el backend), cada una con un enlace que
// filtra la tabla (y el mapa). Si no hay nada, "Todo en orden por ahora".
import PropTypes from 'prop-types'
import { Box, ButtonBase, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { estiloTarjeta } from '../../../components/piezas/estilos'

const ICONO = {
	error: { Icono: ErrorOutlineIcon, color: colores.error },
	advertencia: { Icono: WarningAmberOutlinedIcon, color: colores.aviso },
}

const RequiereAtencion = ({ alertas, diaInhabil, feriado, checar, onFiltrar, onIncidencias, completar, titulo = 'Requiere tu atención', vacio = 'Todo en orden por ahora' }) => (
	<Box component="section" aria-labelledby="titulo-atencion" sx={{ ...estiloTarjeta, mb: 2, overflow: 'hidden' }}>
		<Typography id="titulo-atencion" variant="h2" component="h2" sx={{ color: colores.tinta, px: { xs: 2, md: 2.5 }, pt: { xs: 2, md: 2.5 }, pb: 1 }}>
			{titulo}
		</Typography>
		{feriado && alertas.length > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, px: { xs: 2, md: 2.5 }, pb: 1 }}>Hoy es descanso obligatorio ({feriado}): no hay alertas de entrada.</Typography>}
		{checar && !diaInhabil && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, px: { xs: 2, md: 2.5 }, pb: 1 }}>{checar}</Typography>}
		<Box>
			{alertas.length === 0 ? (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: { xs: 2, md: 2.5 }, pt: 0.5, pb: 2 }}>
					<CheckCircleOutlineIcon sx={{ fontSize: iconos.normal, color: colores.exito }} />
					<Typography sx={{ color: colores.tinta }}>
						{vacio}{diaInhabil ? `. Hoy es ${feriado ? `descanso obligatorio (${feriado})` : 'día inhábil'}: no hay alertas de entrada.` : '.'}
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
								pl: { xs: 2, md: 2.5 },
								pr: { xs: 2, md: 1.5 },
								py: 1.25,
								borderTop: i === 0 ? 'none' : `1px solid ${colores.linea}`,
							}}
						>
							<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, flex: 1, minWidth: 0 }}>
								<Icono sx={{ fontSize: iconos.normal, color, mt: '1px' }} aria-hidden />
								<Typography sx={{ color: colores.tinta }}>{a.texto}</Typography>
							</Box>
							{onIncidencias && ['sin_checar', 'falla_app'].includes(a.tipo) && (
								<ButtonBase
									onClick={() => onIncidencias(a)}
									sx={{ color: colores.marino, fontSize: letra.apoyo, fontWeight: 500, px: 1, minHeight: 32, ml: { xs: 4, sm: 0 }, borderRadius: esquinas.control, '&:hover': { bgcolor: colores.accionSuave } }}
								>
									Justificar o corregir ›
								</ButtonBase>
							)}
							{completar?.(a) && (
								<ButtonBase
									onClick={completar(a).abrir}
									sx={{ color: colores.marino, fontSize: letra.apoyo, fontWeight: 500, px: 1, minHeight: 32, ml: { xs: 4, sm: 0 }, borderRadius: esquinas.control, '&:hover': { bgcolor: colores.accionSuave } }}
								>
									{completar(a).texto}
								</ButtonBase>
							)}
							<ButtonBase
								onClick={() => onFiltrar(a.filtro)}
								sx={{ color: colores.marino, fontSize: letra.apoyo, fontWeight: 500, px: 1, minHeight: 32, ml: { xs: 4, sm: 0 }, borderRadius: esquinas.control, '&:hover': { bgcolor: colores.accionSuave } }}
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
	feriado: PropTypes.string, // S19 (D8): nombre del descanso de ley, si es uno
	checar: PropTypes.string, // S22-a: "Hoy no es obligatorio checar.", una sola vez
	onFiltrar: PropTypes.func.isRequired,
	onIncidencias: PropTypes.func, // S22-b: solo para quien puede ver las incidencias de asistencia
	completar: PropTypes.func, // S22-c: (alerta) => { texto, abrir } si se arregla en Gestiones por completar
	titulo: PropTypes.string,
	vacio: PropTypes.string,
}

export default RequiereAtencion
