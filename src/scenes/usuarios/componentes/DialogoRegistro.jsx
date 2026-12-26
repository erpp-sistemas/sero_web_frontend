// S07-g: "¿Debe registrar su entrada y salida?": Sí, lo normal · No, desde una fecha, con motivo. `vigencia` es la que hoy
// contesta que no (o la próxima); null = hoy registra. Usa los mismos servicios de siempre: crear, cambiar y anular.
// El botón de guardar solo aparece cuando hay algo que guardar; lo que falte se dice al tocarlo.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup, TextField, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { fechaCorta, hoyMx, textoVigencia } from './utilidades'

const PREGUNTA = '¿Debe registrar su entrada y salida?'
// Fechas 'AAAA-MM-DD' sin hora: el cálculo en UTC no depende de la zona del equipo.
const moverDias = (fecha, n) => new Date(Date.parse(`${fecha}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const opcion = { '& .MuiFormControlLabel-label': { fontSize: letra.cuerpo, color: colores.tinta } }
const nota = { fontSize: letra.nota, color: colores.texto2 }

const DialogoRegistro = ({ vigencia, onCerrar, onGuardar }) => {
	const hoy = hoyMx()
	const empezo = Boolean(vigencia) && vigencia.desde < hoy // si aún no corre ningún día completo, solo se puede anular
	const regresoActual = vigencia?.hasta ? moverDias(vigencia.hasta, 1) : ''
	const [registra, setRegistra] = useState(vigencia ? 'no' : 'si')
	const [desde, setDesde] = useState(vigencia?.desde ?? '')
	const [hasta, setHasta] = useState(vigencia?.hasta ?? '')
	const [motivo, setMotivo] = useState(vigencia?.motivo ?? '')
	const [como, setComo] = useState(empezo ? 'fin' : 'anular') // cómo vuelve a registrar
	const [regresa, setRegresa] = useState(regresoActual || hoy)
	const [revisado, setRevisado] = useState(false)
	const [ocupado, setOcupado] = useState(false)
	const [error, setError] = useState('')

	const alReves = Boolean(desde && hasta && hasta < desde)
	const malRegreso = !regresa ? 'Escribe desde qué día vuelve a registrar.'
		: vigencia && regresa <= vigencia.desde ? `Debe ser después del ${fechaCorta(vigencia.desde)}. Si nunca debió marcarse, elige la otra opción.`
			: regresoActual && regresa > regresoActual ? `Ya vuelve a registrar el ${fechaCorta(regresoActual)}. Para alargarlo, elige “No” y cambia “Hasta”.` : ''
	const hayCambio = registra === 'no'
		? !vigencia || desde !== vigencia.desde || hasta !== (vigencia.hasta ?? '') || motivo.trim() !== vigencia.motivo
		: Boolean(vigencia) && (como === 'anular' || regresa !== regresoActual)

	const enviar = async () => {
		setRevisado(true)
		if (registra === 'no' && (!desde || !motivo.trim() || alReves)) return
		if (registra === 'si' && como === 'fin' && malRegreso) return
		setOcupado(true)
		setError('')
		try {
			const datos = { desde, hasta: hasta || null, motivo: motivo.trim() }
			if (registra === 'no') await onGuardar(vigencia ? { accion: 'cambiar', id: vigencia.id_vigencia, datos } : { accion: 'crear', datos })
			else if (como === 'anular') await onGuardar({ accion: 'anular', id: vigencia.id_vigencia })
			else await onGuardar({ accion: 'cambiar', id: vigencia.id_vigencia, datos: { desde: vigencia.desde, hasta: moverDias(regresa, -1), motivo: vigencia.motivo } })
		} catch (e) {
			setError(mensajeDeError(e))
			setOcupado(false)
		}
	}

	return (
		<Dialog open onClose={ocupado ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="registro-titulo">
			<DialogTitle id="registro-titulo" sx={{ fontSize: letra.subtitulo, fontWeight: 500 }}>{PREGUNTA}</DialogTitle>
			<DialogContent sx={{ display: 'grid', gap: 2 }}>
				<RadioGroup aria-labelledby="registro-titulo" value={registra} onChange={(e) => setRegistra(e.target.value)}>
					<FormControlLabel value="si" control={<Radio size="small" />} label="Sí, lo normal" sx={opcion} />
					<FormControlLabel value="no" control={<Radio size="small" />} label="No, desde una fecha" sx={opcion} />
				</RadioGroup>

				{registra === 'no' && (
					<>
						<Typography sx={nota}>Desde la fecha de inicio no se le marcan faltas; antes de ella se evalúa como cualquiera. Confirma con quien lleve lo legal que la excepción aplica.</Typography>
						<TextField type="date" size="small" required label="Desde" value={desde} onChange={(e) => setDesde(e.target.value)} InputLabelProps={{ shrink: true }} inputProps={{ min: '2000-01-01' }}
							error={revisado && !desde} helperText={revisado && !desde ? 'Escribe desde qué día.' : undefined} />
						<TextField type="date" size="small" label="Hasta (opcional)" value={hasta} onChange={(e) => setHasta(e.target.value)} InputLabelProps={{ shrink: true }} inputProps={{ min: desde || '2000-01-01' }}
							error={alReves} helperText={alReves ? 'No puede ser antes de la fecha de inicio.' : 'Vacío: sigue hasta que se le ponga fin.'} />
						<TextField size="small" required label="Motivo" placeholder="Por ejemplo: personal de confianza" value={motivo} onChange={(e) => setMotivo(e.target.value)} inputProps={{ maxLength: 300 }} multiline minRows={2}
							error={revisado && !motivo.trim()} helperText={revisado && !motivo.trim() ? 'Escribe el motivo.' : undefined} />
					</>
				)}

				{registra === 'si' && vigencia && (
					<Box sx={{ display: 'grid', gap: 1.5 }}>
						<Typography sx={nota}>Hoy está capturado que no registra {textoVigencia(vigencia)}.</Typography>
						{empezo && (
							<RadioGroup aria-label="Cómo vuelve a registrar" value={como} onChange={(e) => setComo(e.target.value)}>
								<FormControlLabel value="fin" control={<Radio size="small" />} label="Vuelve a registrar desde un día" sx={opcion} />
								<FormControlLabel value="anular" control={<Radio size="small" />} label="Se capturó por error: que no cuente" sx={opcion} />
							</RadioGroup>
						)}
						{como === 'fin' ? (
							<TextField type="date" size="small" label="Vuelve a registrar el" value={regresa} onChange={(e) => setRegresa(e.target.value)} InputLabelProps={{ shrink: true }}
								error={revisado && Boolean(malRegreso)} helperText={revisado && malRegreso ? malRegreso : 'Antes de ese día no se le marcan faltas.'} />
						) : (
							<Typography sx={nota}>Se anula: en esas fechas se le marcarán faltas, como si no se hubiera capturado. Queda en los cambios.</Typography>
						)}
					</Box>
				)}
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={ocupado}>Cancelar</Button>
				{hayCambio && <Button variant="contained" onClick={enviar} disabled={ocupado}>{ocupado ? 'Un momento…' : 'Guardar'}</Button>}
			</DialogActions>
		</Dialog>
	)
}

DialogoRegistro.propTypes = {
	vigencia: PropTypes.shape({ id_vigencia: PropTypes.number, desde: PropTypes.string, hasta: PropTypes.string, motivo: PropTypes.string }),
	onCerrar: PropTypes.func.isRequired,
	onGuardar: PropTypes.func.isRequired,
}

export default DialogoRegistro
