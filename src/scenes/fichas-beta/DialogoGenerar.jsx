// S18: el resumen antes de generar de verdad. Lo que se ve aquí se manda al servidor: si algo cambió mientras tanto, no se genera y se vuelve a pedir.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { generarRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { enDias } from '../../hooks/useDiasPagos'
import { colores, letra } from '../../tema/nombres'
import { cobroDe, enLista, fichas, folio4, nombreMes, numero, pesos, porciento, sumar, tnum } from './comun'

// d = el mes como se leyó; van = las fichas que se van a generar (todas = también a las que les falta algo).
const DialogoGenerar = ({ ctx, d, van, todas, porcentaje, origen, motivo, procesos, onCerrar, onLista }) => {
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState(null)
	const suma = sumar(van)
	const cobro = cobroDe(van, porcentaje)
	const generar = async () => {
		setEnviando(true)
		setError(null)
		try {
			const { data } = await generarRequest(ctx, d.mes, { porcentaje, porcentaje_origen: origen, porcentaje_motivo: motivo, incluir_incompletas: todas, esperado: { ...suma, honorarios: cobro.honorarios, iva: cobro.iva, id_formato: d.formato.id_formato, dias: d.dias, procesos: d.procesos } })
			onLista(data.id_entrega)
		} catch (e) {
			setError({ mensaje: mensajeDeError(e, 'No se pudieron generar las fichas.'), cambio: e?.response?.status === 409 })
			setEnviando(false)
		}
	}
	const filas = [
		['Días después de la visita', enDias(d.dias)], ['Procesos', enLista(procesos)], ['Formato', `Versión ${d.formato.version}`], ['Fichas', numero(suma.fichas)], suma.fichas === 1 ? ['Folio', folio4(d.folio_siguiente)] : ['Folios', `${folio4(d.folio_siguiente)} a ${folio4(d.folio_siguiente + suma.fichas - 1)}`], ['Monto pagado', pesos(suma.monto)],
		[`Honorarios (${porciento(porcentaje)})`, pesos(cobro.honorarios)], ['IVA', pesos(cobro.iva)], ['Honorarios más IVA', pesos(cobro.total)],
	]
	return (
		<Dialog open onClose={enviando ? undefined : () => onCerrar(Boolean(error?.cambio))} maxWidth="sm" fullWidth aria-labelledby="generar-titulo">
			<DialogTitle id="generar-titulo">Generar {fichas(suma.fichas)} de {nombreMes(d.mes)}</DialogTitle>
			<DialogContent>
				{todas && <Alert severity="warning" sx={{ mb: 2 }}>Van también las fichas a las que les falta algo. Saldrán sin eso.</Alert>}
				<Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 3, rowGap: 0.75, ...tnum }}>
					{filas.map(([a, b]) => <Box key={a} sx={{ display: 'contents' }}><Box component="dt" sx={{ color: colores.texto2 }}>{a}</Box><Box component="dd" sx={{ m: 0, textAlign: 'right', color: colores.tinta, fontWeight: a.startsWith('Honorarios más') ? 500 : 400 }}>{b}</Box></Box>)}
				</Box>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 2 }}>Se comprueba que las fotos existan y la entrega queda cerrada y oficial, con tu nombre. Los PDF se hacen después, solos. {suma.pagos === 1 ? 'Su pago no podrá' : `Sus ${numero(suma.pagos)} pagos no podrán`} ir en otra entrega. Para corregirla o cancelarla después, otra persona tendrá que aprobarlo.</Typography>
				{d.real.almacen === 'carpeta' && <Alert severity="info" sx={{ mt: 2 }}>Este servidor es de pruebas: los PDF se guardan en una carpeta local.</Alert>}
				{error && <Alert severity={error.cambio ? 'warning' : 'error'} sx={{ mt: 2 }}>{error.mensaje}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button onClick={() => onCerrar(Boolean(error?.cambio))} disabled={enviando}>{error?.cambio ? 'Ver las cifras nuevas' : 'Cancelar'}</Button>
				<Button variant="contained" onClick={generar} disabled={enviando || Boolean(error?.cambio)}>{enviando ? 'Generando…' : `Generar ${fichas(suma.fichas)}`}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoGenerar.propTypes = { ctx: PropTypes.object.isRequired, d: PropTypes.object.isRequired, van: PropTypes.array.isRequired, todas: PropTypes.bool.isRequired, porcentaje: PropTypes.number.isRequired, origen: PropTypes.string.isRequired, motivo: PropTypes.string, procesos: PropTypes.array.isRequired, onCerrar: PropTypes.func.isRequired, onLista: PropTypes.func.isRequired }

export default DialogoGenerar
