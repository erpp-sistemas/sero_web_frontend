// S18 Fichas (beta) › Formato: cómo se ve la ficha de esta plaza y servicio. Las versiones, cada una en frases, y "Cambiar el formato".
// Una versión no se edita: se guarda otra, que aplica desde un mes. Lo ya entregado conserva la suya.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material'
import { anularFormatoRequest, formatoRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { Tarjeta } from '../../components/piezas'
import { colores, letra } from '../../tema/nombres'
import { Accion } from '../tableros/gerente/piezas'
import { Campo, ChipEstado, EsqueletoTabla } from '../usuarios/componentes/comunes'
import CambiarFormato from './CambiarFormato'
import { cuandoFue, nombreMes, numero, plural, useLectura } from './comun'
import { frasesDeFormato } from './textos'

const Frases = ({ v, servidor }) => <Box component="ul" sx={{ m: 0, pl: 2.5, listStyle: 'disc', color: colores.tinta, '& li': { mb: 0.25, overflowWrap: 'anywhere' } }}>{frasesDeFormato(v.opciones, servidor).map((t) => <li key={t}>{t}</li>)}</Box>
Frases.propTypes = { v: PropTypes.object.isRequired, servidor: PropTypes.string.isRequired }

const Anular = ({ ctx, v, onCerrar }) => {
	const [motivo, setMotivo] = useState('')
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const anular = async () => {
		setEnviando(true)
		setError('')
		try {
			await anularFormatoRequest(ctx, v.id_formato, motivo.trim())
			onCerrar(true)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo anular.'))
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : () => onCerrar(false)} maxWidth="sm" fullWidth aria-labelledby="anular-titulo">
			<DialogTitle id="anular-titulo">Anular la versión {v.version}</DialogTitle>
			<DialogContent sx={{ display: 'grid', gap: 2 }}>
				<Typography sx={{ color: colores.texto2 }}>Ninguna ficha la ha usado. Al anularla se vuelve a usar la versión anterior. Queda en la lista, con tu nombre y el motivo.</Typography>
				<Campo id="anular-motivo" etiqueta="¿Por qué se anula?"><TextField id="anular-motivo" size="small" fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value.slice(0, 300))} /></Campo>
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button onClick={() => onCerrar(false)} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={anular} disabled={enviando || motivo.trim().length < 5}>{enviando ? 'Anulando…' : 'Anular la versión'}</Button>
			</DialogActions>
		</Dialog>
	)
}
Anular.propTypes = { ctx: PropTypes.object.isRequired, v: PropTypes.object.isRequired, onCerrar: PropTypes.func.isRequired }

const desde = (v) => (v.desde_mes ? `Desde ${nombreMes(v.desde_mes)}` : 'Desde siempre')
const Version = ({ v, actual, servidor, onAnular }) => {
	const [abierta, setAbierta] = useState(false)
	return (
		<Box component="li" sx={{ py: 1.75, borderTop: `1px solid ${colores.borde}`, '&:first-of-type': { borderTop: 0, pt: 0 } }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 0.5 }}>
				<Typography component="h3" sx={{ fontWeight: 600, color: colores.tinta }}>Versión {v.version}</Typography>
				<Typography sx={{ color: colores.texto2 }}>{desde(v)}</Typography>
				{v.anulado_en ? <ChipEstado tipo="neutro">Anulada</ChipEstado> : actual && <ChipEstado tipo="exito">La de este mes</ChipEstado>}
			</Box>
			<Typography sx={{ color: colores.tinta, mt: 0.5, overflowWrap: 'anywhere' }}>{v.motivo}</Typography>
			<Typography sx={{ color: colores.texto2, fontSize: letra.apoyo }}>{v.quien ? `La guardó ${v.quien} el ${cuandoFue(v.creado_en)}.` : 'Viene con el sistema.'} {v.fichas ? `La ${v.fichas === 1 ? 'usa' : 'usan'} ${plural(v.fichas, 'ficha entregada', 'fichas entregadas')}.` : 'Ninguna ficha la ha usado todavía.'}</Typography>
			{v.anulado_en && <Typography sx={{ color: colores.texto2, fontSize: letra.apoyo, overflowWrap: 'anywhere' }}>{`La anuló ${v.anulado_por} el ${cuandoFue(v.anulado_en)}. Motivo: ${v.anulado_motivo}`}</Typography>}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
				<Accion aria-expanded={abierta} onClick={() => setAbierta((x) => !x)}>{abierta ? 'Ocultar cómo es' : 'Ver cómo es'}</Accion>
				{onAnular && v.se_puede_anular && <Accion onClick={() => onAnular(v)}>Anular…</Accion>}
			</Box>
			{abierta && <Box sx={{ mt: 0.5 }}><Frases v={v} servidor={servidor} /></Box>}
		</Box>
	)
}
Version.propTypes = { v: PropTypes.object.isRequired, actual: PropTypes.bool.isRequired, servidor: PropTypes.string.isRequired, onAnular: PropTypes.func }

const Formato = ({ ctx, meses, plaza, servicio, procesosServicio, cambiar, poner, puede, onCambio }) => {
	const base = `${ctx.idPlaza}|${ctx.idServicio}`
	const [vez, setVez] = useState(0)
	const datos = useLectura(`${base}|formato|${vez}`, () => formatoRequest(ctx), { base, falla: 'No se pudo leer el formato.' })
	const [anula, setAnula] = useState(null)
	const [hecho, setHecho] = useState('')
	const d = datos.data
	const puedeCambiar = puede('fichas_beta_formato', 'create')
	if (datos.error) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={datos.recargar}>Reintentar</Button>}>{datos.error.mensaje}</Alert>
	if (!d) return <EsqueletoTabla columnas={3} />
	const listo = (texto) => { setHecho(texto); setVez((v) => v + 1); onCambio(); document.querySelector('main')?.scrollTo({ top: 0 }) }
	if (cambiar && puedeCambiar) return <CambiarFormato key={d.ultima} ctx={ctx} d={d} meses={meses.data?.meses ?? []} plaza={plaza} servicio={servicio} procesosServicio={procesosServicio} onVolver={() => poner({ cambiar: null })} onListo={(texto) => { poner({ cambiar: null }); listo(texto) }} />
	const actual = d.versiones.find((v) => v.id_formato === d.actual)
	return (
		<>
			{hecho && <Alert severity="success" onClose={() => setHecho('')} sx={{ mb: 2 }}>{hecho}</Alert>}
			<Tarjeta id="formato" titulo={`Formato de ${servicio}`} descripcion="Cómo se ven las fichas de este servicio. Cada cambio se guarda como una versión nueva, y lo ya entregado conserva la suya." acciones={puedeCambiar && <Button variant="contained" data-ayuda="fichas-formato-cambiar" onClick={() => { setHecho(''); poner({ cambiar: 1 }, { nuevo: true }) }}>Cambiar el formato</Button>}>
				<Typography component="h3" sx={{ fontWeight: 600, color: colores.tinta, mb: 0.5 }}>Este mes se usa la versión {actual.version}</Typography>
				<Frases v={actual} servidor={d.calidad_servidor} />
				<Typography sx={{ color: colores.texto2, fontSize: letra.apoyo, mt: 1.5, overflowWrap: 'anywhere' }}>{`El folio sale así: ${d.ejemplo_folio}. No cambia con el formato.`}</Typography>
				{!puedeCambiar && <Typography sx={{ color: colores.texto3, fontSize: letra.apoyo, mt: 1 }}>Pide a un administrador el permiso “Fichas (beta) · Cambiar el formato”.</Typography>}
			</Tarjeta>
			<Tarjeta id="formato-versiones" titulo="Versiones" descripcion={d.versiones.length === 1 ? 'Solo hay una.' : `Son ${numero(d.versiones.length)}. Cada mes usa la más nueva que ya empezó.`} sx={{ mt: 2 }}>
				<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
					{d.versiones.map((v) => <Version key={v.id_formato} v={v} actual={v.id_formato === d.actual} servidor={d.calidad_servidor} onAnular={puedeCambiar ? setAnula : undefined} />)}
				</Box>
			</Tarjeta>
			{anula && <Anular ctx={ctx} v={anula} onCerrar={(si) => { const { version } = anula; setAnula(null); if (si) listo(`Se anuló la versión ${version}.`) }} />}
		</>
	)
}
Formato.propTypes = {
	ctx: PropTypes.object.isRequired, meses: PropTypes.object.isRequired, plaza: PropTypes.string.isRequired, servicio: PropTypes.string.isRequired, procesosServicio: PropTypes.array.isRequired, cambiar: PropTypes.bool.isRequired,
	poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired, onCambio: PropTypes.func.isRequired,
}

export default Formato
