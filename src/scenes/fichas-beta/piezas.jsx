// S18 Fichas (beta): el visor de una ficha y los botones para bajar el ZIP.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Skeleton } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import useCapa from '../../hooks/useCapa'
import { errorDescarga } from '../tableros/gerente/comun'
import { numero, useDescarga } from './comun'

// Un PDF dentro de la pantalla. Se pide con la sesión; nunca se usa una dirección pública.
export const VisorPdf = ({ titulo, nombre, pedir, onCerrar }) => {
	const [estado, setEstado] = useState({})
	const cerrar = useCapa(true, onCerrar) // Atrás cierra la ficha, no la pantalla
	const { bajando, error, bajar } = useDescarga()
	useEffect(() => {
		let direccion
		let vivo = true
		pedir().then(({ data }) => {
			if (!vivo) return
			direccion = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }))
			setEstado({ direccion })
		}).catch(async (e) => { const mensaje = await errorDescarga(e); if (vivo) setEstado({ error: mensaje }) })
		return () => { vivo = false; if (direccion) URL.revokeObjectURL(direccion) }
	}, []) // eslint-disable-line react-hooks/exhaustive-deps
	return (
		<Dialog open onClose={() => cerrar()} maxWidth="lg" fullWidth aria-labelledby="visor-pdf">
			<DialogTitle id="visor-pdf" sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
				<Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{titulo}</Box>
				<Button size="small" disabled={bajando || !estado.direccion} onClick={() => bajar(pedir, nombre)}>{bajando ? 'Descargando…' : 'Descargar'}</Button>
				<IconButton size="small" onClick={() => cerrar()} aria-label="Cerrar"><CloseIcon /></IconButton>
			</DialogTitle>
			<DialogContent sx={{ height: '80vh', p: 0 }}>
				{(estado.error || error) && <Alert severity="error" sx={{ m: 2 }}>{estado.error || error}</Alert>}
				{!estado.direccion && !estado.error && <Skeleton variant="rectangular" width="100%" height="100%" aria-label="Cargando la ficha" />}
				{estado.direccion && <Box component="iframe" src={`${estado.direccion}#view=FitH`} title={titulo} sx={{ width: '100%', height: '100%', border: 0, display: 'block' }} />}
			</DialogContent>
		</Dialog>
	)
}
VisorPdf.propTypes = { titulo: PropTypes.string.isRequired, nombre: PropTypes.string.isRequired, pedir: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired }

// "Descargar fichas": un ZIP; si son más de `porZip`, uno por parte.
export const BotonesZip = ({ total, porZip, pedir, nombre, principal = false, disabled = false }) => {
	const { bajando, error, bajar } = useDescarga()
	const [cual, setCual] = useState(0)
	const partes = Math.max(1, Math.ceil(total / porZip))
	const pedirParte = (n) => { setCual(n); bajar(() => pedir(n), partes === 1 ? `${nombre}.zip` : `${nombre} parte ${n}.zip`) }
	return (
		<>
			{Array.from({ length: partes }, (_, i) => i + 1).map((n) => (
				<Button key={n} variant={principal && n === 1 ? 'contained' : 'outlined'} disabled={bajando || disabled} onClick={() => pedirParte(n)}>
					{bajando && cual === n ? 'Preparando…' : partes === 1 ? 'Descargar fichas (ZIP)' : `Descargar ${numero((n - 1) * porZip + 1)} a ${numero(Math.min(total, n * porZip))}`}
				</Button>
			))}
			{error && <Alert severity="error" sx={{ width: '100%' }}>{error}</Alert>}
		</>
	)
}
BotonesZip.propTypes = { total: PropTypes.number.isRequired, porZip: PropTypes.number.isRequired, pedir: PropTypes.func.isRequired, nombre: PropTypes.string.isRequired, principal: PropTypes.bool, disabled: PropTypes.bool }
