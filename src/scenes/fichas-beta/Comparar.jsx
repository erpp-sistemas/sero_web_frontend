// S18 Fichas (beta) › Ajustes › Comparar con el sistema anterior. Solo Superadmin. Se quita cuando se retire Fichas actual.
// Hace las fichas de un mes con los datos de hoy y las compara con las que se entregaron. No guarda nada ni gasta folios. Aquí los días se eligen en cada prueba.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Checkbox, FormControlLabel, InputAdornment, MenuItem, TextField, Typography } from '@mui/material'
import { probarRequest, pruebasRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import SelectorDias from '../../components/pagos/SelectorDias'
import { Tarjeta } from '../../components/piezas'
import { usePreferenciaDias } from '../../hooks/useDiasPagos'
import { colores, letra } from '../../tema/nombres'
import { Campo, EsqueletoTabla } from '../usuarios/componentes/comunes'
import Pruebas from './Pruebas'
import { conQueSeCompara } from './textos'
import { leerPorcentaje, nombreMes, porciento, useLectura } from './comun'

const DIAS = 120 // con los que se entregaron julio y septiembre

const Comparar = ({ ctx, meses, servicio, procesosServicio, onAbrir }) => {
	const pruebas = useLectura(`${ctx.idPlaza}|${ctx.idServicio}|pruebas`, () => pruebasRequest(ctx), { falla: 'No se pudieron cargar las pruebas.' })
	const preferencia = usePreferenciaDias(ctx)
	const lista = meses.data?.meses ?? []
	const [mes, setMes] = useState(null)
	const [dias, setDias] = useState(DIAS)
	const [procesos, setProcesos] = useState(() => procesosServicio.map((p) => p.id_proceso))
	const [texto, setTexto] = useState('')
	const [conPdf, setConPdf] = useState(false)
	const [probando, setProbando] = useState(false)
	const [intento, setIntento] = useState(false)
	const [error, setError] = useState('')
	if (meses.error) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={meses.recargar}>Reintentar</Button>}>{meses.error.mensaje}</Alert>
	if (!meses.data) return <EsqueletoTabla columnas={4} />
	// De entrada, el último que se entregó con el sistema anterior.
	const elegido = mes ?? (lista.find((m) => m.entregado_en === 'actual') ?? lista[0])?.mes ?? ''
	const n = leerPorcentaje(texto)
	const propuesto = pruebas.data?.porcentaje?.propuesto ?? null
	const alternar = (id) => setProcesos((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].sort((a, b) => a - b)))
	const probar = async () => {
		if (!n) { setIntento(true); document.getElementById('porcentaje')?.focus(); return }
		setProbando(true)
		setError('')
		try {
			onAbrir((await probarRequest(ctx, { mes: elegido, dias, procesos }, { porcentaje: n, con_pdf: conPdf })).data.id)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo hacer la prueba.'))
			setProbando(false)
		}
	}
	return (
		<>
			{elegido && (
				<Tarjeta id="comparar" titulo="Comparar con el sistema anterior" descripcion="Hace las fichas de un mes con los datos de hoy y las compara, una por una, con las que ya se entregaron. No guarda nada y no gasta folios." sx={{ mb: 2 }}>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'flex-start' }}>
						<Campo id="comparar-mes" etiqueta="Mes de los pagos" sx={{ width: { xs: '100%', sm: 300 } }}>
							<TextField id="comparar-mes" select size="small" fullWidth value={elegido} onChange={(e) => setMes(e.target.value)} SelectProps={{ renderValue: nombreMes }}>
								{lista.map((m) => <MenuItem key={m.mes} value={m.mes} sx={{ whiteSpace: 'normal' }}><Box>{nombreMes(m.mes)}<Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto2 }}>{conQueSeCompara(m.entregado_en)}</Box></Box></MenuItem>)}
							</TextField>
						</Campo>
						<SelectorDias preferencia={preferencia} valor={dias} onCambio={setDias} conBoton />
						<Campo id="porcentaje" etiqueta="Porcentaje de honorarios" error={texto && !n ? 'Escribe un número mayor que 0 y hasta 100, con dos decimales como máximo.' : intento && !n ? 'Falta el porcentaje.' : ''} sx={{ width: 220 }}>
							<TextField id="porcentaje" size="small" fullWidth value={texto} onChange={(e) => setTexto(e.target.value.slice(0, 7))} error={Boolean((texto || intento) && !n)} autoComplete="off" InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }} inputProps={{ inputMode: 'decimal' }} />
							{propuesto !== null && propuesto !== n && <Button size="small" sx={{ mt: 0.5, ml: -1 }} onClick={() => setTexto(String(propuesto))}>Usar {porciento(propuesto)}</Button>}
						</Campo>
					</Box>
					<Box role="group" aria-labelledby="comparar-procesos" sx={{ mt: 1.5 }}>
						<Typography id="comparar-procesos" sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Procesos de {servicio}</Typography>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
							{procesosServicio.map((p) => <FormControlLabel key={p.id_proceso} label={p.nombre_proceso} control={<Checkbox size="small" checked={procesos.includes(p.id_proceso)} disabled={procesos.length === 1 && procesos.includes(p.id_proceso)} onChange={() => alternar(p.id_proceso)} />} />)}
						</Box>
					</Box>
					<FormControlLabel sx={{ mt: 1 }} label="Hacer también los PDF, con la marca “PRUEBA”" control={<Checkbox size="small" checked={conPdf} onChange={(e) => setConPdf(e.target.checked)} />} />
					{conPdf && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Tarda unos minutos. Puedes salir de la pantalla: sigue sola.</Typography>}
					{error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
					<Box sx={{ mt: 1.5 }}><Button variant="contained" disabled={probando} onClick={probar}>{probando ? 'Comparando…' : 'Comparar'}</Button></Box>
				</Tarjeta>
			)}
			<Pruebas ctx={ctx} lectura={pruebas} onAbrir={onAbrir} />
		</>
	)
}
Comparar.propTypes = { ctx: PropTypes.object.isRequired, meses: PropTypes.object.isRequired, servicio: PropTypes.string.isRequired, procesosServicio: PropTypes.array.isRequired, onAbrir: PropTypes.func.isRequired }

export default Comparar
