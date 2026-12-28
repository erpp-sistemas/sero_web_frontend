// Por qué un pago cuenta o no, sin salir de la ficha: las mismas condiciones de Pagos válidos (beta), una por renglón, y la visita
// con la que se comparó. No calcula nada distinto: usa lo que ya trae la ficha.
import PropTypes from 'prop-types'
import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, ButtonBase, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import CloseIcon from '@mui/icons-material/Close'
import RemoveIcon from '@mui/icons-material/Remove'
import PanelLateral from '../tableros/gerente/PanelLateral'
import { ChipEstado } from '../usuarios/componentes/comunes'
import { enDias } from '../../hooks/useDiasPagos'
import { colores, esquinas, fuentes, letra } from '../../tema/nombres'
import { pesos } from '../../utils/dinero'
import { fecha, hora } from './comun'
import { enFrases } from './frases'

const DIA = 86400000
const diasEntre = (desde, hasta) => Math.round((Date.parse(`${hasta.slice(0, 10)}T00:00:00Z`) - Date.parse(`${desde.slice(0, 10)}T00:00:00Z`)) / DIA)

// cumple: true | false | null (no se llega a revisar).
const condiciones = (p, dias) => {
	const paso = ['no_cartera', 'sin_gestion', 'posterior', 'fuera_de_rango', 'periodo_no_valido'].indexOf(p.estado)
	const de = (n) => (paso === -1 || paso > n ? true : paso === n ? false : null)
	const n = p.fecha_visita ? diasEntre(p.fecha_visita, p.fecha) : null
	return [
		{ texto: 'La cuenta está en el padrón', cumple: de(0) },
		{ texto: 'La cuenta tiene una visita', cumple: paso === 2 ? true : de(1) },
		{ texto: 'La visita fue antes del pago', cumple: de(2) },
		{ texto: `Pagó dentro de ${enDias(dias)} después de la visita`, cumple: de(3), dato: n !== null && n >= 0 ? `Pagó ${n === 0 ? 'el mismo día' : `${enDias(n)} después`}` : null },
		{ texto: 'El periodo pagado trae un año', cumple: de(4), dato: p.periodo ? `Periodo: ${p.periodo}` : null },
	]
}

const Marca = ({ cumple }) => {
	if (cumple === null) return <RemoveIcon titleAccess="No se revisa" sx={{ fontSize: 18, color: colores.texto3, mt: '2px' }} />
	return cumple
		? <CheckIcon titleAccess="Sí" sx={{ fontSize: 18, color: colores.exito, mt: '2px' }} />
		: <CloseIcon titleAccess="No" sx={{ fontSize: 18, color: colores.error, mt: '2px' }} />
}
Marca.propTypes = { cumple: PropTypes.bool }

const PanelPago = ({ pago, visita, dias, verDinero, enlacePagos, onVerFoto, onCerrar }) => (
	<PanelLateral titulo={verDinero ? `Pago de ${pesos(pago.monto)}` : 'Pago'} subtitulo={`El ${fecha(pago.fecha)}${pago.recibo ? `, recibo ${pago.recibo}` : ''}`} onCerrar={onCerrar}>
		<Box sx={{ mb: 1 }}>{pago.valido ? <ChipEstado tipo="exito">Válido</ChipEstado> : <ChipEstado tipo="neutro">No cuenta</ChipEstado>}</Box>
		<Typography sx={{ color: colores.tinta, mb: 2 }}>{pago.motivo}.</Typography>

		<Typography component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, mb: 0.5 }}>Lo que se revisa</Typography>
		<Box component="ul" sx={{ m: 0, mb: 2, p: 0, listStyle: 'none' }}>
			{condiciones(pago, dias).map((c) => (
				<Box component="li" key={c.texto} sx={{ display: 'flex', gap: 1, py: 0.75, borderTop: `1px solid ${colores.linea}` }}>
					<Marca cumple={c.cumple} />
					<Box>
						<Typography sx={{ fontSize: letra.cuerpo, color: c.cumple === null ? colores.texto3 : colores.tinta }}>{c.texto}</Typography>
						{c.dato && c.cumple !== null && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{c.dato}</Typography>}
					</Box>
				</Box>
			))}
		</Box>

		<Typography component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, mb: 0.5 }}>La visita</Typography>
		{pago.fecha_visita ? (
			<>
				<Typography sx={{ color: colores.tinta }}>{fecha(pago.fecha_visita)}{visita ? ` a las ${hora(visita.hora)}` : ''}</Typography>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{enFrases([pago.gestor && `La hizo ${pago.gestor}`, visita?.estatus_predio])}</Typography>
				{visita?.falta && <Typography sx={{ fontSize: letra.apoyo, color: colores.aviso }}>A la visita le falta: {visita.falta}. El pago cuenta igual; la falta importa para su ficha técnica.</Typography>}
				{visita?.fotos?.some((f) => f.principal) && (
					<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mt: 1 }}>
						{visita.fotos.map((f, i) => f.principal && (
							<ButtonBase key={f.id} onClick={() => onVerFoto(visita, i)} aria-label={`Ver la foto ${f.nombre}`} sx={{ flexDirection: 'column', alignItems: 'flex-start', borderRadius: esquinas.control }}>
								<Box component="img" src={f.url} alt="" sx={{ width: 120, height: 120, objectFit: 'cover', borderRadius: esquinas.control, border: `1px solid ${colores.linea}`, bgcolor: colores.banda }} />
								<Box component="span" sx={{ fontSize: letra.nota, color: colores.texto2, mt: 0.5, fontFamily: fuentes.texto }}>{f.tipo === 'fachada' ? 'Fachada' : 'Evidencia'}</Box>
							</ButtonBase>
						))}
					</Box>
				)}
			</>
		) : <Typography sx={{ color: colores.texto2 }}>No hay ninguna visita para este pago.</Typography>}

		{enlacePagos && <Box sx={{ mt: 2.5 }}><Button variant="outlined" component={RouterLink} to={enlacePagos}>Revisar en Pagos válidos (beta)</Button></Box>}
	</PanelLateral>
)
PanelPago.propTypes = { pago: PropTypes.object.isRequired, visita: PropTypes.object, dias: PropTypes.number.isRequired, verDinero: PropTypes.bool, enlacePagos: PropTypes.string, onVerFoto: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired }

export default PanelPago
