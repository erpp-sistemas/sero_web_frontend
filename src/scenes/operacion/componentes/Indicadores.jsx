// S05-H5.1: 4 indicadores de "Hoy en campo" (DESIGN.md › Cifra / KPI: número 300, etiqueta debajo, sin tarjeta pesada).
import PropTypes from 'prop-types'
import { Box, Skeleton, Tooltip, Typography } from '@mui/material'
import { colores } from '../../../tema/seroTheme'
import { montoTablero, motivoSinPagos, numero } from './utilidades'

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

const Variacion = ({ pct, normal, esDia }) => {
	if (pct === null || pct === undefined) return null
	const arriba = pct >= 0
	const comparado = `${esDia ? 'un día normal' : 'un día normal a esta hora'} (${numero(Math.round(normal))})`
	if (pct === 0) return <>Igual que {comparado}</>
	return (
		<>
			<Box component="span" sx={{ color: arriba ? '#1E7A47' : '#B42318', fontWeight: 500 }}>
				{arriba ? '▲' : '▼'} {Math.abs(pct)}% {arriba ? 'más' : 'menos'}
			</Box> que {comparado}
		</>
	)
}
Variacion.propTypes = { pct: PropTypes.number, normal: PropTypes.number, esDia: PropTypes.bool }

// Una línea para todas las cifras (regla e de DESIGN.md): qué es completa, incompleta y esperar fotos.
const reglaVisitas = (evaluando) => 'Visita completa: tiene foto de evidencia y ubicación; si el gestor encontró el predio, también foto de fachada. Incompleta: le falta algo de eso.'
	+ (evaluando ? ' Espera fotos: el gestor todavía no las sube; suele hacerlo en la tarde.' : '')
const unir = (...partes) => partes.filter(Boolean).join(' · ')

const Indicadores = ({ indicadores: i, pagos, pagosError, alCierre = false, conteos = {}, sinAsignar = 0 }) => (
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
				detalle="Registraron entrada, salida o al menos una visita"
				extra={unir(
					`${numero(i.no_trabajaron)} no ${i.no_trabajaron === 1 ? 'trabajó' : 'trabajaron'}`,
					sinAsignar > 0 && `${numero(sinAsignar)} ${sinAsignar === 1 ? 'trabajó' : 'trabajaron'} sin estar ${sinAsignar === 1 ? 'asignado' : 'asignados'}`,
				)}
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
				detalle="Con una visita, o su entrada, en la última hora"
				extra={unir(
					`${numero(i.sin_entrada)} sin registrar entrada`,
					`${numero(i.sin_actividad)} con más de 1 h sin visitas`,
					conteos.termino > 0 && `${numero(conteos.termino)} ya ${conteos.termino === 1 ? 'salió' : 'salieron'}`,
					conteos.aun_no_entra > 0 && `${numero(conteos.aun_no_entra)} aún no ${conteos.aun_no_entra === 1 ? 'entra' : 'entran'}`,
					sinAsignar > 0 && `${numero(sinAsignar)} ${sinAsignar === 1 ? 'trabaja' : 'trabajan'} sin estar ${sinAsignar === 1 ? 'asignado' : 'asignados'}`,
				)}
			/>
		)}
		<Cifra
			valor={numero(i.visitas)}
			etiqueta={alCierre ? 'Visitas del día' : 'Visitas de hoy'}
			extra={i.localizados === undefined ? null : `En ${numero(i.localizados)} encontró el predio · en ${numero(i.no_localizados)} no (no localizado, baldío, abandonado u otro)${i.ubicaciones_corregidas ? ` · ${numero(i.ubicaciones_corregidas)} con ubicación corregida` : ''}`}
			detalle={
				(alCierre ? i.promedio_dia : i.promedio_a_esta_hora) === null ? (
					'Sin días hábiles para comparar'
				) : (
					<>
						<Variacion pct={i.variacion_pct} normal={alCierre ? i.promedio_dia : i.promedio_a_esta_hora} esDia={alCierre} />
						{`, promedio de ${i.dias_promedio} días hábiles`}
					</>
				)
			}
		/>
		{i.evaluando_dia ? (
			// S05-H5.4: durante el día las fotos llegan en lote al final (wifi de la oficina). Textos del 2026-12-12: se cuentan
			// las visitas ya completas; el resto se divide entre las que esperan fotos y las que ya se sabe que están incompletas.
			<Cifra
				valor={
					<>
						{numero(i.completas)}
						<Box component="span" sx={{ color: colores.texto3 }}> / {numero(i.visitas)}</Box>
					</>
				}
				etiqueta="Visitas completas hasta ahora"
				detalle={`${numero(i.por_sincronizar)} ${i.por_sincronizar === 1 ? 'espera' : 'esperan'} fotos`}
				extra={`${numero(i.incompletas)} ${i.incompletas === 1 ? 'incompleta' : 'incompletas'}`}
			/>
		) : (
			<Cifra
				valor={i.pct_completas === null ? '—' : `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(i.pct_completas)}%`}
				etiqueta="Visitas completas"
				detalle={`${numero(i.incompletas)} ${i.incompletas === 1 ? 'incompleta' : 'incompletas'}`}
			/>
		)}
		{pagos ? (
			<Cifra
				valor={montoTablero(pagos.monto)}
				etiqueta="Pagos válidos del mes"
				detalle={motivoSinPagos(pagos, { periodo: 'este mes' }) ?? (
					<Tooltip title={`Pagos del ${pagos.desde.slice(8)} al ${pagos.hasta.slice(8)} con gestión válida (ventana de ${pagos.ventana_dias} días), igual que Reportes › Pagos válidos.`}>
						<span>{numero(pagos.cuentas)} {pagos.cuentas === 1 ? 'cuenta' : 'cuentas'}</span>
					</Tooltip>
				)}
			/>
		) : (
			<Cifra
				valor={pagosError ? '—' : <Skeleton width={120} sx={{ fontSize: 40 }} />}
				etiqueta="Pagos válidos del mes"
				detalle={pagosError ? 'No se pudieron calcular' : 'Calculando…'}
			/>
		)}
		<Typography role="note" sx={{ gridColumn: '1 / -1', fontSize: 13, color: colores.texto2 }}>{reglaVisitas(i.evaluando_dia)}</Typography>
	</Box>
)

Indicadores.propTypes = {
	indicadores: PropTypes.object.isRequired,
	pagos: PropTypes.object,
	pagosError: PropTypes.bool,
	alCierre: PropTypes.bool,
	conteos: PropTypes.object,
	sinAsignar: PropTypes.number,
}

export default Indicadores
