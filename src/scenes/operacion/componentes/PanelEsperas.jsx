// S22-e: las esperas de más de 45 minutos de un gestor en el periodo: cuándo, dónde y qué visita hubo antes y después. No acusa: una espera
// puede ser traslado, comida o falta de señal. Las horas ya vienen calculadas con la foto cuando la visita se guardó después (D11).
import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Skeleton, Typography } from '@mui/material'
import PanelLateral from '../../tableros/gerente/PanelLateral'
import { Accion } from '../../tableros/gerente/piezas'
import { colores, letra } from '../../../tema/nombres'
import { operacionEsperasRequest } from '../../../api/operacion'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { diaTexto, fraseEspera, hora, notasEspera } from './desempeno'

const apoyo = { fontSize: letra.apoyo, color: colores.texto2, fontFeatureSettings: '"tnum"' }

const Visita = ({ cuando, v }) => (
	<Typography sx={apoyo}>
		{cuando}, a las {hora(v.hora)}: cuenta {v.cuenta ?? 'sin número'}{v.domicilio ? `, en ${v.domicilio}` : ''}.
	</Typography>
)
Visita.propTypes = { cuando: PropTypes.string.isRequired, v: PropTypes.object.isRequired }

const PanelEsperas = ({ nombre, idUsuario, contexto, desde, hasta, onCerrar, onVerDia }) => {
	const [estado, setEstado] = useState({ lista: null, error: '' })
	const cargar = useCallback(() => {
		setEstado({ lista: null, error: '' })
		operacionEsperasRequest(contexto, idUsuario, desde, hasta)
			.then(({ data }) => setEstado({ lista: data.esperas, error: '' }))
			.catch((e) => setEstado({ lista: null, error: mensajeDeError(e, 'No se pudieron cargar las esperas.') }))
	}, [contexto, idUsuario, desde, hasta])
	useEffect(() => { cargar() }, [cargar])
	const { lista, error } = estado

	return (
		<PanelLateral titulo={nombre} subtitulo="Esperas de más de 45 minutos entre dos visitas" onCerrar={onCerrar}>
			<Typography sx={{ ...apoyo, mb: 1.5 }}>Una espera no quiere decir que no trabajó: puede ser un traslado, la comida o falta de señal.</Typography>
			{error && <Alert severity="error" action={<Button color="inherit" size="small" onClick={cargar}>Reintentar</Button>}>{error}</Alert>}
			{!lista && !error && (
				<Box aria-busy="true" aria-label="Cargando las esperas">{Array.from({ length: 4 }).map((_, k) => <Skeleton key={k} height={56} />)}</Box>
			)}
			{lista?.length === 0 && <Typography sx={{ color: colores.tinta }}>No tuvo esperas de más de 45 minutos en este periodo.</Typography>}
			<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
				{(lista ?? []).map((e) => (
					<Box component="li" key={e.desde} sx={{ py: 1.25, borderTop: `1px solid ${colores.linea}` }}>
						<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{diaTexto(e.fecha)}</Typography>
						<Typography sx={{ color: colores.tinta, fontFeatureSettings: '"tnum"' }}>{fraseEspera(e)}</Typography>
						{notasEspera(e).map((n) => <Typography key={n} sx={apoyo}>{n}</Typography>)}
						<Visita cuando="Antes" v={e.antes} />
						<Visita cuando="Después" v={e.despues} />
						<Accion onClick={() => onVerDia(e.fecha)} aria-label={`Ver el ${diaTexto(e.fecha).toLowerCase()} de ${nombre}`}>Ver su día ›</Accion>
					</Box>
				))}
			</Box>
		</PanelLateral>
	)
}
PanelEsperas.propTypes = {
	nombre: PropTypes.string.isRequired, idUsuario: PropTypes.number.isRequired, contexto: PropTypes.object.isRequired,
	desde: PropTypes.string.isRequired, hasta: PropTypes.string.isRequired, onCerrar: PropTypes.func.isRequired, onVerDia: PropTypes.func.isRequired,
}

export default PanelEsperas
