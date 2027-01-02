// S18: el resumen antes de generar de verdad. Lo que se ve aquí se manda al servidor: si algo cambió mientras tanto, no se genera y se vuelve a pedir.
import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup, Typography } from '@mui/material'
import { generarRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { enDias } from '../../hooks/useDiasPagos'
import { colores, letra } from '../../tema/nombres'
import { cobroDe, enLista, fichas, folio4, nombreMes, numero, pesos, plural, porciento, sumar, tnum } from './comun'

const DialogoGenerar = ({ ctx, filtros, datos, porcentaje, origen, procesos, onCerrar, onLista }) => {
	const listas = useMemo(() => datos.cuentas.filter((f) => !f.falta.length), [datos])
	const faltan = datos.cuentas.length - listas.length
	const [todas, setTodas] = useState(!listas.length)
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState(null)
	const van = todas ? datos.cuentas : listas
	const suma = sumar(van)
	const cobro = cobroDe(van, porcentaje)
	const generar = async () => {
		setEnviando(true)
		setError(null)
		try {
			const { data } = await generarRequest(ctx, filtros, { porcentaje, porcentaje_origen: origen, incluir_incompletas: todas, esperado: { ...suma, honorarios: cobro.honorarios, iva: cobro.iva, id_formato: datos.formato.id_formato } })
			onLista(data.id_entrega)
		} catch (e) {
			setError({ mensaje: mensajeDeError(e, 'No se pudieron generar las fichas.'), cambio: e?.response?.status === 409 })
			setEnviando(false)
		}
	}
	const filas = [
		['Días después de la visita', enDias(filtros.dias)], ['Procesos', enLista(procesos)], ['Formato', `Versión ${datos.formato.version}`], ['Fichas', numero(suma.fichas)], ['Folios', `${folio4(datos.folio_siguiente)} a ${folio4(datos.folio_siguiente + suma.fichas - 1)}`], ['Monto pagado', pesos(suma.monto)],
		[`Honorarios (${porciento(porcentaje)})`, pesos(cobro.honorarios)], ['IVA', pesos(cobro.iva)], ['Honorarios más IVA', pesos(cobro.total)],
	]
	return (
		<Dialog open onClose={enviando ? undefined : () => onCerrar(Boolean(error?.cambio))} maxWidth="sm" fullWidth aria-labelledby="generar-titulo">
			<DialogTitle id="generar-titulo">Generar {fichas(suma.fichas)} de {nombreMes(filtros.mes)}</DialogTitle>
			<DialogContent>
				{faltan > 0 && listas.length > 0 && (
					<Box sx={{ mb: 2 }}>
						<Typography id="generar-cuales" sx={{ color: colores.tinta }}>{faltan === 1 ? 'A 1 ficha le falta algo. ¿Qué hacemos con ella?' : `A ${fichas(faltan)} les falta algo. ¿Qué hacemos con ellas?`}</Typography>
						<RadioGroup aria-labelledby="generar-cuales" value={todas ? 'todas' : 'listas'} onChange={(e) => setTodas(e.target.value === 'todas')}>
							<FormControlLabel value="listas" control={<Radio size="small" />} label="Dejarlas fuera por ahora. Se pueden generar después, cuando estén completas." />
							<FormControlLabel value="todas" control={<Radio size="small" />} label="Generarlas así. Saldrán sin lo que les falta." />
						</RadioGroup>
					</Box>
				)}
				{!listas.length && <Alert severity="warning" sx={{ mb: 2 }}>A todas les falta algo. Saldrán sin eso.</Alert>}
				<Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 3, rowGap: 0.75, ...tnum }}>
					{filas.map(([a, b]) => <Box key={a} sx={{ display: 'contents' }}><Box component="dt" sx={{ color: colores.texto2 }}>{a}</Box><Box component="dd" sx={{ m: 0, textAlign: 'right', color: colores.tinta, fontWeight: a.startsWith('Honorarios más') ? 500 : 400 }}>{b}</Box></Box>)}
				</Box>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 2 }}>Se comprueba que las fotos existan y la entrega queda cerrada y oficial, con tu nombre. Los PDF se hacen después, solos. Sus {plural(suma.pagos, 'pago', 'pagos')} no podrán ir en otra entrega. Para corregirla o cancelarla después, otra persona tendrá que aprobarlo.</Typography>
				{datos.real.almacen === 'carpeta' && <Alert severity="info" sx={{ mt: 2 }}>Este servidor es de pruebas: los PDF se guardan en una carpeta local.</Alert>}
				{error && <Alert severity={error.cambio ? 'warning' : 'error'} sx={{ mt: 2 }}>{error.mensaje}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button onClick={() => onCerrar(Boolean(error?.cambio))} disabled={enviando}>{error?.cambio ? 'Ver las cifras nuevas' : 'Cancelar'}</Button>
				<Button variant="contained" onClick={generar} disabled={enviando || Boolean(error?.cambio)}>{enviando ? 'Generando…' : `Generar ${fichas(suma.fichas)}`}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoGenerar.propTypes = { ctx: PropTypes.object.isRequired, filtros: PropTypes.object.isRequired, datos: PropTypes.object.isRequired, porcentaje: PropTypes.number.isRequired, origen: PropTypes.string.isRequired, procesos: PropTypes.array.isRequired, onCerrar: PropTypes.func.isRequired, onLista: PropTypes.func.isRequired }

export default DialogoGenerar
