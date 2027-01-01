// S18: lo que se entrega impreso al municipio. Por cada parte, un solo PDF con sus fichas en orden de folio y su hoja de control para marcar lo entregado y lo firmado.
// Con las fichas baja también la prueba de impresión: una hoja aparte, sin folio, para revisar la impresora.
// Las partes son las mismas del ZIP. Solo con la entrega cerrada: lo impreso ya no debe cambiar.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, MenuItem, TextField, Typography } from '@mui/material'
import { controlEntregaRequest, imprimirEntregaRequest, pruebaImpresionRequest } from '../../api/fichasBeta'
import { colores, letra } from '../../tema/nombres'
import { guardarArchivo, numero, plural, useDescarga } from './comun'

const PRUEBA = 'Prueba de impresión.pdf'
const sePuede = (p) => p.lista !== false
const Imprimir = ({ id, mes, partes }) => {
	const { bajando, error, bajar } = useDescarga()
	const [elegida, setElegida] = useState(null)
	const [cual, setCual] = useState('')
	const [bajadas, setBajadas] = useState([])
	const p = partes.find((x) => x.parte === elegida) ?? partes.find(sePuede) ?? partes[0]
	if (!p) return null
	const una = partes.length === 1
	const parte = una ? '' : ` parte ${p.parte}`
	const pedir = (que, request, nombre) => {
		setCual(que)
		return bajar(() => request(id, p.parte), `${nombre} ${mes}${parte}.pdf`)
	}
	// La prueba baja con la primera parte, después de las fichas: si el navegador solo deja bajar un archivo, es el que importa. Queda su botón.
	const pedirFichas = async () => {
		let bajo = false
		await pedir('fichas', async () => { const r = await imprimirEntregaRequest(id, p.parte); bajo = true; return r }, 'Para imprimir')
		if (!bajo) return
		setBajadas((x) => [...new Set([...x, p.parte])])
		if (!bajadas.length) try { guardarArchivo(await pruebaImpresionRequest(id), PRUEBA) } catch { /* su botón sigue ahí */ }
	}
	const pedirPrueba = () => {
		setCual('prueba')
		bajar(() => pruebaImpresionRequest(id), PRUEBA)
	}
	return (
		<Box data-ayuda="fichas-imprimir" sx={{ mt: 2 }}>
			<Typography component="h3" sx={{ fontWeight: 600, fontSize: letra.cuerpo }}>Para entregar impreso</Typography>
			<Typography sx={{ color: colores.texto2, fontSize: letra.apoyo, mb: 1.75 }}>Todas las fichas en un solo PDF, en orden de folio, y la hoja para marcar las entregadas y las firmadas. Imprímelas al 100 % y por un solo lado.</Typography>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
				{!una && (
					<TextField select size="small" label="Parte por imprimir" value={p.parte} disabled={bajando} onChange={(e) => setElegida(Number(e.target.value))} sx={{ width: { xs: '100%', sm: 300 } }} SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 360 } } } }}>
						{partes.map((x) => <MenuItem key={x.parte} value={x.parte} disabled={!sePuede(x)}>{`Parte ${x.parte}: fichas ${numero(x.desde + 1)} a ${numero(x.desde + x.cuantas)}${!sePuede(x) ? ', haciéndose' : bajadas.includes(x.parte) ? ' · ya la bajaste' : ''}`}</MenuItem>)}
					</TextField>
				)}
				<Button variant="outlined" disabled={bajando || !sePuede(p)} onClick={pedirFichas}>{bajando && cual === 'fichas' ? 'Preparando…' : 'Descargar para imprimir (PDF)'}</Button>
				<Button variant="outlined" disabled={bajando || !sePuede(p)} onClick={() => pedir('control', controlEntregaRequest, 'Hoja de control')}>{bajando && cual === 'control' ? 'Preparando…' : 'Descargar la hoja de control (PDF)'}</Button>
			</Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1.5, rowGap: 0.5, alignItems: 'center', mt: 1.5 }}>
				<Button variant="outlined" disabled={bajando} onClick={pedirPrueba}>{bajando && cual === 'prueba' ? 'Preparando…' : 'Descargar la prueba de impresión (PDF)'}</Button>
				<Typography sx={{ color: colores.texto2, fontSize: letra.apoyo, flex: '1 1 260px' }}>Imprime primero esta hoja. Dice si la impresora respeta el tamaño.</Typography>
			</Box>
			{p.faltan > 0 && sePuede(p) && <Typography sx={{ color: colores.aviso, fontSize: letra.apoyo, mt: 1 }}>{`${una ? 'No incluye' : 'A esta parte le falta'}${una || p.faltan === 1 ? '' : 'n'} ${plural(p.faltan, 'ficha', 'fichas')}: ${p.faltan === 1 ? 'su PDF no salió' : 'sus PDF no salieron'}. La hoja de control dice cuáles.`}</Typography>}
			{error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
		</Box>
	)
}
Imprimir.propTypes = { id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired, mes: PropTypes.string.isRequired, partes: PropTypes.array.isRequired }
export default Imprimir
