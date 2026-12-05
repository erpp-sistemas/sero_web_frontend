// S05-H5.1: 4 indicadores de "Hoy en campo" (DESIGN.md › Cifra / KPI: número 300, etiqueta debajo, sin tarjeta pesada).
import PropTypes from 'prop-types'
import { Box, Skeleton, Tooltip, Typography } from '@mui/material'
import { colores } from '../../../tema/seroTheme'
import { montoTablero, numero } from './utilidades'

const Cifra = ({ valor, etiqueta, detalle, extra, children }) => (
	<Box sx={{ minWidth: 0, py: { xs: 1, md: 0 } }}>
		<Typography sx={{ fontSize: { xs: 32, md: 40 }, fontWeight: 300, lineHeight: 1.03, letterSpacing: '-0.02em', color: colores.tinta, fontFeatureSettings: '"tnum"' }}>
			{valor}
		</Typography>
		<Typography sx={{ color: colores.texto2, mt: 1 }}>{etiqueta}</Typography>
		{detalle && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 0.25 }}>{detalle}</Typography>}
		{extra && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 0.25 }}>{extra}</Typography>}
		{children}
	</Box>
)
Cifra.propTypes = { valor: PropTypes.node, etiqueta: PropTypes.node, detalle: PropTypes.node, extra: PropTypes.node, children: PropTypes.node }

const Variacion = ({ pct }) => {
	if (pct === null || pct === undefined) return null
	const arriba = pct >= 0
	return (
		<Box component="span" sx={{ color: arriba ? '#1E7A47' : '#B42318', fontWeight: 500 }}>
			{arriba ? '▲' : '▼'} {Math.abs(pct)}% {arriba ? 'arriba' : 'abajo'}
		</Box>
	)
}
Variacion.propTypes = { pct: PropTypes.number }

const Indicadores = ({ indicadores: i, pagos, pagosError, alCierre = false, reglaLote = 20 }) => (
	<Box
		component="section"
		aria-label="Indicadores de hoy"
		sx={{
			display: 'grid',
			gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' },
			columnGap: 4,
			rowGap: 3,
			pb: 4,
			mb: 4,
			borderBottom: `1px solid ${colores.linea}`,
		}}
	>
		{alCierre ? (
			<Cifra
				valor={
					<>
						{numero(i.trabajaron)}
						<Box component="span" sx={{ color: colores.texto3 }}> / {numero(i.asignados)}</Box>
					</>
				}
				etiqueta="Gestores que trabajaron / asignados"
				detalle={`${numero(i.no_trabajaron)} no ${i.no_trabajaron === 1 ? 'trabajó' : 'trabajaron'}`}
			/>
		) : (
			<Cifra
				valor={
					<>
						{numero(i.trabajando)}
						<Box component="span" sx={{ color: colores.texto3 }}> / {numero(i.asignados)}</Box>
					</>
				}
				etiqueta="Gestores trabajando / asignados"
				detalle={`${numero(i.sin_entrada)} sin entrada · ${numero(i.sin_actividad)} sin actividad`}
			/>
		)}
		<Cifra
			valor={numero(i.visitas)}
			etiqueta={alCierre ? 'Visitas del día' : 'Visitas de hoy'}
			extra={i.localizados === undefined ? null : `${numero(i.localizados)} ${i.localizados === 1 ? 'predio localizado' : 'predios localizados'} · ${numero(i.no_localizados)} no ${i.no_localizados === 1 ? 'localizado' : 'localizados'}${i.ubicaciones_corregidas ? ` · ${numero(i.ubicaciones_corregidas)} con ubicación corregida` : ''}`}
			detalle={
				(alCierre ? i.promedio_dia : i.promedio_a_esta_hora) === null ? (
					'Sin días hábiles para comparar'
				) : (
					<Tooltip title={alCierre ? `Un día promedio de los últimos ${i.dias_promedio} días hábiles: ${numero(i.promedio_dia)} visitas` : `Promedio de los últimos ${i.dias_promedio} días hábiles a esta misma hora: ${numero(i.promedio_a_esta_hora)} visitas`}>
						<span>
							<Variacion pct={i.variacion_pct} /> vs. {alCierre ? 'un día promedio' : 'promedio'} ({numero(Math.round(alCierre ? i.promedio_dia : i.promedio_a_esta_hora))})
						</span>
					</Tooltip>
				)
			}
		/>
		{i.evaluando_dia ? (
			// S05-H5.4: durante el día las fotos llegan en lote al final (wifi de la oficina); se mide cuántas visitas ya
			// tienen sus fotos sincronizadas y, de esas, cuántas están completas.
			<Cifra
				valor={
					<>
						{numero(i.sincronizadas)}
						<Box component="span" sx={{ color: colores.texto3 }}> / {numero(i.visitas)}</Box>
					</>
				}
				etiqueta="Fotos sincronizadas"
				detalle={
					<Tooltip title={`Una visita queda "por sincronizar" mientras su gestor no suba fotos después de ella (lote terminado hace más de ${reglaLote} min). Mañana se evalúa todo. Regla: predio localizado con fachada, evidencia y ubicación; otro estatus con evidencia y ubicación.`}>
						<span>
							{i.sincronizadas > 0
								? `${numero(i.completas)} completas · ${numero(i.incompletas)} ${i.incompletas === 1 ? 'incompleta' : 'incompletas'}`
								: 'Las fotos suelen llegar en la tarde'}
						</span>
					</Tooltip>
				}
			/>
		) : (
			<Cifra
				valor={i.pct_completas === null ? '—' : `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(i.pct_completas)}%`}
				etiqueta="Visitas completas"
				detalle={
					<Tooltip title="Predio localizado: fachada, evidencia y ubicación. Otro estatus: evidencia y ubicación (no se pide fachada porque no se encontró el predio). Se evalúa al día siguiente, con todas las fotos que llegaron.">
						<span>
							{numero(i.incompletas)} {i.incompletas === 1 ? 'incompleta' : 'incompletas'}
						</span>
					</Tooltip>
				}
			/>
		)}
		{pagos ? (
			<Cifra
				valor={montoTablero(pagos.monto)}
				etiqueta="Pagos válidos del mes"
				detalle={
					<Tooltip title={`Pagos del ${pagos.desde.slice(8)} al ${pagos.hasta.slice(8)} con gestión válida (ventana de ${pagos.ventana_dias} días), igual que Reportes › Pagos válidos.`}>
						<span>{numero(pagos.cuentas)} {pagos.cuentas === 1 ? 'cuenta' : 'cuentas'}</span>
					</Tooltip>
				}
			/>
		) : (
			<Cifra
				valor={pagosError ? '—' : <Skeleton width={120} sx={{ fontSize: 40 }} />}
				etiqueta="Pagos válidos del mes"
				detalle={pagosError ? 'No se pudieron calcular' : 'Calculando…'}
			/>
		)}
	</Box>
)

Indicadores.propTypes = {
	indicadores: PropTypes.object.isRequired,
	pagos: PropTypes.object,
	pagosError: PropTypes.bool,
	alCierre: PropTypes.bool,
	reglaLote: PropTypes.number,
}

export default Indicadores
