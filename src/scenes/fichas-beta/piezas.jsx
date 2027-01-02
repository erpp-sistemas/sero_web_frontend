// S18 Fichas (beta): el visor de una ficha, los botones para bajar el ZIP, la tarjeta que se abre al tocarla y el buscador de cuentas.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, ButtonBase, Dialog, DialogContent, DialogTitle, IconButton, InputAdornment, MenuItem, Skeleton, TextField, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import SearchIcon from '@mui/icons-material/Search'
import { Tarjeta } from '../../components/piezas'
import useCapa from '../../hooks/useCapa'
import { colores, letra } from '../../tema/nombres'
import { errorDescarga } from '../tableros/gerente/comun'
import { numero, useDescarga } from './comun'

// Un PDF dentro de la pantalla. Se pide con la sesión; nunca se usa una dirección pública.
// clave: cuál de sus PDF se ve; al cambiar se pide el otro sin cerrar el visor. nota: lo que hay que saber de ese PDF.
export const VisorPdf = ({ titulo, nombre, pedir, onCerrar, clave = '', nota = null }) => {
	const [estado, setEstado] = useState({})
	const cerrar = useCapa(true, onCerrar) // Atrás cierra la ficha, no la pantalla
	const { bajando, error, bajar } = useDescarga()
	useEffect(() => {
		let direccion
		let vivo = true
		setEstado({})
		pedir().then(({ data }) => {
			if (!vivo) return
			direccion = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }))
			setEstado({ direccion })
		}).catch(async (e) => { const mensaje = await errorDescarga(e); if (vivo) setEstado({ error: mensaje }) })
		return () => { vivo = false; if (direccion) URL.revokeObjectURL(direccion) }
	}, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
	return (
		<Dialog open onClose={() => cerrar()} maxWidth="lg" fullWidth aria-labelledby="visor-pdf">
			<DialogTitle id="visor-pdf" sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
				<Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{titulo}</Box>
				<Button size="small" disabled={bajando || !estado.direccion} onClick={() => bajar(pedir, nombre)}>{bajando ? 'Descargando…' : 'Descargar'}</Button>
				<IconButton size="small" onClick={() => cerrar()} aria-label="Cerrar"><CloseIcon /></IconButton>
			</DialogTitle>
			<DialogContent sx={{ height: '80vh', p: 0, display: 'flex', flexDirection: 'column' }}>
				{nota && <Box sx={{ px: 3, pb: 1.5 }}>{nota}</Box>}
				{(estado.error || error) && <Alert severity="error" sx={{ m: 2 }}>{estado.error || error}</Alert>}
				{!estado.direccion && !estado.error && <Skeleton variant="rectangular" width="100%" sx={{ flex: 1, height: 'auto' }} aria-label="Cargando la ficha" />}
				{estado.direccion && <Box component="iframe" src={`${estado.direccion}#navpanes=0&view=FitH`} title={titulo} sx={{ width: '100%', flex: 1, minHeight: 0, border: 0, display: 'block' }} />}
			</DialogContent>
		</Dialog>
	)
}
VisorPdf.propTypes = { titulo: PropTypes.string.isRequired, nombre: PropTypes.string.isRequired, pedir: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired, clave: PropTypes.string, nota: PropTypes.node }

// "Descargar fichas": un ZIP. Si son muchas va en partes, cada una con lo que pesa; se bajan por separado, y la que ya se bajó queda marcada.
// Una parte se puede bajar cuando ya no se está haciendo ninguno de sus PDF, sin esperar a las demás (lista: false = todavía no).
const EN_BOTONES = 4 // con más partes que estas, se elige de una lista
const mb = (bytes) => (bytes < 1e9 ? `${numero(Math.max(1, Math.round(bytes / 1e6)))} MB` : `${numero(Math.round(bytes / 1e8) / 10)} GB`)
const sePuede = (p) => p.lista !== false
export const BotonesZip = ({ partes, pedir, nombre, principal = false, disabled = false }) => {
	const { bajando, error, bajar } = useDescarga()
	const [cual, setCual] = useState(null)
	const [bajadas, setBajadas] = useState([])
	const una = partes.length <= 1
	const rango = (p) => `${numero(p.desde + 1)} a ${numero(p.desde + p.cuantas)}`
	const pedirParte = (n) => {
		setCual(n)
		bajar(async () => { const r = await pedir(n); setBajadas((x) => [...new Set([...x, n])]); return r }, una ? `${nombre}.zip` : `${nombre} parte ${n}.zip`)
	}
	const boton = (p, texto, fuerte) => <Button key={p?.parte ?? 1} variant={fuerte ? 'contained' : 'outlined'} disabled={bajando || disabled || (p && !sePuede(p))} onClick={() => pedirParte(p?.parte ?? 1)}>{bajando && cual === (p?.parte ?? 1) ? 'Preparando…' : texto}</Button>
	const listas = partes.filter(sePuede)
	const faltan = partes.reduce((s, p) => s + (p.faltan ?? 0), 0)
	const sinPdf = faltan > 0 && partes.some((p) => p.listas) && <Typography sx={{ width: '100%', color: colores.aviso, fontSize: letra.apoyo }}>{faltan === 1 ? 'No incluye 1 ficha: su PDF no salió.' : `No incluye ${numero(faltan)} fichas: sus PDF no salieron.`}</Typography>
	if (una) return <>{boton(partes[0], 'Descargar fichas (ZIP)', principal)}{sinPdf}{error && <Alert severity="error" sx={{ width: '100%' }}>{error}</Alert>}</>
	const elegida = partes.find((p) => p.parte === cual) ?? listas[0] ?? partes[0]
	const siguiente = listas.find((p) => !bajadas.includes(p.parte))
	const detalle = (p) => (sePuede(p) ? mb(p.bytes) : 'haciéndose')
	return (
		<>
			{partes.length <= EN_BOTONES ? partes.map((p) => boton(p, sePuede(p) ? `Descargar ${rango(p)} (${mb(p.bytes)})` : `Fichas ${rango(p)}, haciéndose`, principal && p.parte === listas[0]?.parte)) : (
				<>
					<TextField select size="small" label="Parte por descargar" value={elegida.parte} disabled={bajando || disabled} onChange={(e) => setCual(Number(e.target.value))} sx={{ minWidth: 300 }} SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 360 } } } }}>
						{partes.map((p) => <MenuItem key={p.parte} value={p.parte} disabled={!sePuede(p)}>{`Parte ${p.parte}: fichas ${rango(p)}, ${detalle(p)}${bajadas.includes(p.parte) ? ' · ya la bajaste' : ''}`}</MenuItem>)}
					</TextField>
					{boton(elegida, `Descargar la parte ${elegida.parte}`, principal)}
					{!bajando && bajadas.includes(elegida.parte) && siguiente && <Button variant="outlined" onClick={() => pedirParte(siguiente.parte)}>Descargar la siguiente ({siguiente.parte})</Button>}
				</>
			)}
			{sinPdf}
			{error && <Alert severity="error" sx={{ width: '100%' }}>{error}</Alert>}
			{partes.length > EN_BOTONES && <Typography role="status" sx={{ width: '100%', color: colores.texto2, fontSize: letra.apoyo }}>{!listas.length ? `Son ${numero(partes.length)} partes. Cada una se puede descargar en cuanto terminan sus fichas.` : listas.length < partes.length ? `Ya se pueden descargar ${numero(listas.length)} de ${numero(partes.length)} partes.` : `Son ${numero(partes.length)} partes, ${mb(partes.reduce((s, p) => s + p.bytes, 0))} en total.`}{bajadas.length ? ` Llevas ${numero(bajadas.length)}.` : listas.length ? ' Cada una se abre por su cuenta.' : ''}</Typography>}
		</>
	)
}
BotonesZip.propTypes = { partes: PropTypes.array.isRequired, pedir: PropTypes.func.isRequired, nombre: PropTypes.string.isRequired, principal: PropTypes.bool, disabled: PropTypes.bool }

// Lo que casi nunca hace falta: se ve su título y se abre al tocarlo.
export const Plegada = ({ id, titulo, children, ...mas }) => {
	const [abierta, setAbierta] = useState(false)
	return (
		<Tarjeta {...mas} sx={{ mt: 2 }}>
			<Typography id={id} variant="h2" component="h2" sx={{ color: colores.tinta }}>
				<ButtonBase aria-expanded={abierta} onClick={() => setAbierta((x) => !x)} sx={{ font: 'inherit', letterSpacing: 'inherit', color: 'inherit', width: '100%', minHeight: 32, justifyContent: 'space-between', textAlign: 'left', '&:hover': { textDecoration: 'underline' } }}>
					{titulo}<ExpandMoreIcon aria-hidden sx={{ color: colores.texto2, transform: abierta ? 'rotate(180deg)' : 'none' }} />
				</ButtonBase>
			</Typography>
			{abierta && <Box sx={{ mt: 1.5 }}>{children}</Box>}
		</Tarjeta>
	)
}
Plegada.propTypes = { id: PropTypes.string, titulo: PropTypes.string.isRequired, children: PropTypes.node.isRequired }

// Por cuenta o por folio, entre las fichas que ya están en la pantalla.
export const Buscador = ({ valor, onCambio }) => (
	<TextField size="small" value={valor} onChange={(e) => onCambio(e.target.value.slice(0, 60))} placeholder="Cuenta o folio" data-ayuda="fichas-buscar" sx={{ width: { xs: '100%', sm: 280 } }} inputProps={{ 'aria-label': 'Buscar una cuenta o un folio' }}
		InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>, endAdornment: valor ? <InputAdornment position="end"><IconButton size="small" aria-label="Quitar la búsqueda" onClick={() => onCambio('')}><CloseIcon fontSize="small" /></IconButton></InputAdornment> : null }} />
)
Buscador.propTypes = { valor: PropTypes.string.isRequired, onCambio: PropTypes.func.isRequired }
