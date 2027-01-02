// S18 Fichas (beta): qué pagos cuentan para un mes. Los días y los procesos son del mes, iguales para todos: antes de guardarlos se dice cuánto cambia.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Typography } from '@mui/material'
import { cambiarEleccionRequest, conOtrosRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import SelectorDias from '../../components/pagos/SelectorDias'
import { usePreferenciaDias } from '../../hooks/useDiasPagos'
import { colores, letra } from '../../tema/nombres'
import { nombreMes, pesos } from './comun'
import { diaDe, queCambiaria, todasDelMes } from './pasos'

const CambiarDias = ({ ctx, servicio, procesosServicio, d, onCerrar }) => {
	const antes = { dias: d.eleccion.dias, procesos: d.eleccion.procesos }
	const preferencia = usePreferenciaDias(ctx) // solo por las opciones y los límites: lo que se elige aquí no cambia lo que recuerda cada persona
	const [dias, setDias] = useState(antes.dias)
	const [procesos, setProcesos] = useState(antes.procesos)
	const [con, setCon] = useState({})
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const turno = useRef(0)
	const igual = dias === antes.dias && procesos.join() === antes.procesos.join()
	const clave = `${dias}|${procesos.join()}`
	useEffect(() => {
		const mio = ++turno.current
		if (igual) { setCon({}); return }
		setCon({ calculando: true })
		conOtrosRequest(ctx, { mes: d.mes, dias, procesos })
			.then(({ data }) => { if (mio === turno.current) setCon({ seria: data }) })
			.catch((e) => { if (mio === turno.current) setCon({ error: mensajeDeError(e, 'No se pudo calcular cuánto cambia.') }) })
	}, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
	const alternar = (id) => setProcesos((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].sort((a, b) => a - b)))
	const guardar = async () => {
		setEnviando(true)
		setError('')
		try {
			await cambiarEleccionRequest(ctx, { mes: d.mes, dias, procesos })
			onCerrar(true)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo guardar.'))
			setEnviando(false)
		}
	}
	const { pendientes } = todasDelMes(d)
	const hoy = { fichas: pendientes, monto: Math.round((d.conteos.listas.monto + d.conteos.incompletas.monto) * 100) / 100 }
	return (
		<Dialog open onClose={enviando ? undefined : () => onCerrar(false)} maxWidth="sm" fullWidth aria-labelledby="dias-titulo">
			<DialogTitle id="dias-titulo">¿Qué pagos cuentan para {nombreMes(d.mes)}?</DialogTitle>
			<DialogContent sx={{ display: 'grid', gap: 2 }}>
				<Typography sx={{ color: colores.texto2 }}>Lo que elijas vale para todas las personas que preparan este mes.</Typography>
				<SelectorDias preferencia={preferencia} valor={dias} onCambio={setDias} conBoton />
				<Box role="group" aria-labelledby="dias-procesos">
					<Typography id="dias-procesos" sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Procesos de {servicio}</Typography>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
						{procesosServicio.map((p) => <FormControlLabel key={p.id_proceso} label={p.nombre_proceso} control={<Checkbox size="small" checked={procesos.includes(p.id_proceso)} disabled={procesos.length === 1 && procesos.includes(p.id_proceso)} onChange={() => alternar(p.id_proceso)} />} />)}
					</Box>
				</Box>
				{d.eleccion.quien && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Lo eligió {d.eleccion.quien} el {diaDe(d.eleccion.cuando)}.</Typography>}
				<Box role="status" sx={{ minHeight: 24 }}>
					{con.calculando && <Typography sx={{ color: colores.texto2 }}>Calculando cuánto cambia…</Typography>}
					{con.seria && <Alert severity="info">{queCambiaria({ antes, nueva: { dias, procesos }, hoy, seria: con.seria, pesos, ya: d.conteos.ya_entregadas.fichas > 0 })}</Alert>}
				</Box>
				{(con.error || error) && <Alert severity="error">{error || con.error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button onClick={() => onCerrar(false)} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={guardar} disabled={enviando || igual || !con.seria}>{enviando ? 'Guardando…' : 'Guardar para todos'}</Button>
			</DialogActions>
		</Dialog>
	)
}
CambiarDias.propTypes = { ctx: PropTypes.object.isRequired, servicio: PropTypes.string.isRequired, procesosServicio: PropTypes.array.isRequired, d: PropTypes.object.isRequired, onCerrar: PropTypes.func.isRequired }

export default CambiarDias
