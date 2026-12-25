// Fotos de una visita sin salir de la ficha: la misma pantalla de Fotos de las visitas › Una por una (misma API, permisos, bitácora,
// "Hacer principal" y deshacer; escribe en la tabla de fotos de siempre) en un panel, con la cuenta fija. Con `dia`, solo las
// visitas de ese día; sin él, las que muestra esa pantalla. `encima`: texto de contexto arriba (p. ej. qué cambio se revisa).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import PanelLateral from '../../scenes/tableros/gerente/PanelLateral'
import UnaPorUna from '../../scenes/operacion/fotos/UnaPorUna'
import MisCargas from '../../scenes/operacion/fotos/MisCargas'
import useCarga from '../../scenes/operacion/fotos/useCarga'
import { diaConNombre } from '../../scenes/operacion/fotos/comun'
import { operacionMisCargasRequest } from '../../api/operacion'
import useMisPermisos from '../../hooks/useMisPermisos'
import { colores, letra } from '../../tema/nombres'

const PanelFotos = ({ cuenta, dia, idPlaza, idServicio, idProceso, onCerrar, onCambio, encima }) => {
	const { puede } = useMisPermisos()
	const puedeCrear = puede('operacion_fotos', 'create')
	const contexto = useMemo(() => ({ idPlaza, idServicio, idProceso }), [idPlaza, idServicio, idProceso])
	const [cargas, setCargas] = useState(null)
	const [version, setVersion] = useState(0) // deshacer una carga vuelve a leer las visitas
	const [pendientes, setPendientes] = useState(0)
	const [preguntar, setPreguntar] = useState(false)

	const cargar = useCallback(async () => {
		if (!puedeCrear) return
		try {
			const { data } = await operacionMisCargasRequest(contexto, cuenta)
			setCargas(data)
		} catch {
			setCargas({ lotes: [], error: true })
		}
	}, [contexto, cuenta, puedeCrear])
	useEffect(() => { cargar() }, [cargar])
	const carga = useCarga(contexto, cargar)
	// Con fotos sin subir se pregunta antes de cerrar (también con Atrás).
	const panel = useRef(null)
	const antesDeCerrar = () => {
		if (!pendientes) return true
		setPreguntar(true)
		return false
	}

	return (
		<PanelLateral titulo={dia ? `Fotos del ${diaConNombre(dia)}` : 'Fotos de las visitas'} subtitulo={`Cuenta ${cuenta}`} onCerrar={onCerrar} antesDeCerrar={antesDeCerrar} control={panel}>
			{encima}
			<UnaPorUna key={version} contexto={contexto} datosCargas={cargas} carga={carga} cuenta={cuenta} dia={dia} soloEsta onCuenta={() => {}} onCambio={() => { cargar(); onCambio?.() }} onPendientes={setPendientes} />
			{puedeCrear && cargas && (cargas.error || cargas.lotes.length > 0) && (
				<Box sx={{ mt: 2 }}>
					<Typography component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, mb: 0.5 }}>Tus cargas de esta cuenta</Typography>
					<MisCargas datos={cargas} contexto={contexto} intro="Solo las cargas tuyas que son de esta cuenta."
						onCambio={(cambioFotos) => { cargar(); if (cambioFotos) { setVersion((v) => v + 1); onCambio?.() } }} />
				</Box>
			)}
			<Dialog open={preguntar} onClose={() => setPreguntar(false)} maxWidth="xs" fullWidth aria-labelledby="titulo-sin-subir">
				<DialogTitle id="titulo-sin-subir">Hay fotos sin subir</DialogTitle>
				<DialogContent><Typography>{pendientes === 1 ? 'Una foto está' : `${pendientes} fotos están`} por subir. Si cierras, no se guardan.</Typography></DialogContent>
				<DialogActions sx={{ px: 3, pb: 2 }}>
					<Button variant="outlined" onClick={() => setPreguntar(false)}>Seguir aquí</Button>
					<Button variant="contained" onClick={() => panel.current.cerrar({ sinPreguntar: true })}>Cerrar sin subir</Button>
				</DialogActions>
			</Dialog>
		</PanelLateral>
	)
}
PanelFotos.propTypes = {
	cuenta: PropTypes.string.isRequired, dia: PropTypes.string, idPlaza: PropTypes.number.isRequired, idServicio: PropTypes.number.isRequired,
	idProceso: PropTypes.number.isRequired, onCerrar: PropTypes.func.isRequired, onCambio: PropTypes.func, encima: PropTypes.node,
}

export default PanelFotos
