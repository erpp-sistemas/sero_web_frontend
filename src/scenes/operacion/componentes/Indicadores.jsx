// S05-H5.1: 4 indicadores de "Hoy en campo" (DESIGN.md › Cifra / KPI: número 300, etiqueta debajo, sin tarjeta pesada).
import PropTypes from 'prop-types'
import { Box, Skeleton, Tooltip, Typography } from '@mui/material'
import { colores, letra, pesoLetra } from '../../../tema/nombres'
import SelectorDias from '../../../components/pagos/SelectorDias'
import { enDias } from '../../../hooks/useDiasPagos'
import { montoTablero, motivoSinPagos, numero } from './utilidades'

const Cifra = ({ valor, etiqueta, detalle, extra, children, renglon = false }) => (
	<Box sx={{ minWidth: 0, py: { xs: 1, md: 0 }, ...(renglon ? { gridColumn: { xs: '1 / -1', lg: 'auto' } } : {}) }}>
		<Typography sx={{ fontSize: { xs: letra.cifraMedia, md: letra.cifraMayor }, fontWeight: pesoLetra.titulo, lineHeight: 1.03, letterSpacing: '-0.02em', color: colores.tinta, fontFeatureSettings: '"tnum"' }}>
			{valor}
		</Typography>
		<Typography sx={{ color: colores.texto2, mt: 1 }}>{etiqueta}</Typography>
		{detalle && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 0.25 }}>{detalle}</Typography>}
		{extra && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 0.25 }}>{extra}</Typography>}
		{children}
	</Box>
)
Cifra.propTypes = { valor: PropTypes.node, etiqueta: PropTypes.node, detalle: PropTypes.node, extra: PropTypes.node, children: PropTypes.node, renglon: PropTypes.bool }

const Variacion = ({ pct, normal, esDia }) => {
	if (pct === null || pct === undefined) return null
	const arriba = pct >= 0
	const comparado = `${esDia ? 'un día normal' : 'un día normal a esta hora'} (${numero(Math.round(normal))})`
	if (pct === 0) return <>Igual que {comparado}</>
	return (
		<>
			<Box component="span" sx={{ color: arriba ? colores.exito : colores.error, fontWeight: 500 }}>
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

const Indicadores = ({ indicadores: i, pagos, pagosError, dias, alCierre = false, conteos = {}, sinAsignar = 0 }) => (
	<Box
		component="section"
		aria-label="Indicadores de hoy"
		sx={{
			display: 'grid',
			// La tarjeta de pagos lleva el monto completo y los chips de días: renglón propio hasta 1200 px.
			gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr)) minmax(270px, 1.4fr)' },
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
		<Cifra
			renglon
			valor={pagos ? montoTablero(pagos.monto) : pagosError || dias.error ? '—' : <Skeleton width={120} sx={{ fontSize: letra.cifraMayor }} />}
			etiqueta="Pagos válidos del mes"
			detalle={!pagos ? (pagosError ? 'No se pudieron calcular' : dias.error ? null : 'Calculando…') : motivoSinPagos(pagos, { periodo: 'este mes' }) ?? (
				<Tooltip title={`Pagos del ${pagos.desde.slice(8)} al ${pagos.hasta.slice(8)} con gestión válida (hasta ${enDias(pagos.ventana_dias)} después de la visita), igual que Pagos válidos (beta).`}>
					<span>{numero(pagos.cuentas)} {pagos.cuentas === 1 ? 'cuenta' : 'cuentas'}</span>
				</Tooltip>
			)}
			extra={pagos ? `Calculado con ${enDias(pagos.ventana_dias)}` : null}
		>
			<Box sx={{ mt: 1 }}>
				<SelectorDias key={dias.clave} preferencia={dias} valor={dias.dias} onCambio={dias.elegir} conBoton etiqueta="Días válidos después de la visita" etiquetaVisible={false} />
			</Box>
		</Cifra>
		<Typography role="note" sx={{ gridColumn: '1 / -1', fontSize: letra.apoyo, color: colores.texto2 }}>{reglaVisitas(i.evaluando_dia)}</Typography>
	</Box>
)

Indicadores.propTypes = {
	indicadores: PropTypes.object.isRequired,
	pagos: PropTypes.object,
	pagosError: PropTypes.bool,
	dias: PropTypes.object.isRequired,
	alCierre: PropTypes.bool,
	conteos: PropTypes.object,
	sinAsignar: PropTypes.number,
}

export default Indicadores
