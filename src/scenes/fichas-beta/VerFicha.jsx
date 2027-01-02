// S18 Fichas (beta) › Revisar: ver una ficha a la vez, tal como va a salir, con la marca PRUEBA y sin folio. Cada una se hace al momento de verla y la siguiente
// se adelanta mientras se ve la actual. Volver a ver una que no cambió usa la que ya se hizo. "Se ve bien" deja la misma marca "Revisada, sirve" de Pagos válidos (beta), solo si la ficha no cambió mientras se veía;
// "Quitar la revisión" la quita, y queda quién la puso y quién la quitó.
// "Hay que corregirla" abre la revisión de esa cuenta; al volver, la ficha se hace otra vez.
import { useEffect, useReducer, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Skeleton, Typography, useMediaQuery } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { quitarRevisionRequest, seVeBienRequest, verFichaRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import useCapa from '../../hooks/useCapa'
import { colores, letra } from '../../tema/nombres'
import { cuandoFue, numero, soltar, tnum } from './comun'
import { queLeFalta } from './pasos'

const enPdf = (base64) => URL.createObjectURL(new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: 'application/pdf' }))

const enLista = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] ?? 'Alguien')
const quienLaMarco = ({ por, cuando }) => (por.length > 1 ? `La marcaron ${enLista(por)}; la última vez, el ${cuandoFue(cuando)}.` : `La marcó ${por[0] ?? 'alguien'} el ${cuandoFue(cuando)}.`)

const VerFicha = ({ ctx, mes, cuenta, lista, hechas, puede, onIr, onCorregir, onMarcada, onCerrar }) => {
	const [, pintar] = useReducer((n) => n + 1, 0)
	const [guardando, setGuardando] = useState('') // 'marcar' o 'quitar'
	const [aviso, setAviso] = useState(null) // { cuenta, texto }: por qué no se pudo marcar
	const telefono = useMediaQuery('(max-width:599.95px)')
	const cerrar = useCapa(true, onCerrar) // Atrás cierra la ficha, no la pantalla
	const i = lista.indexOf(cuenta)
	const anterior = lista[i - 1]
	const siguiente = i < 0 ? undefined : lista[i + 1]
	const v = hechas.get(cuenta) ?? {}
	const hecha = Boolean(v.direccion)

	const pedir = (c) => {
		if (!c || hechas.has(c)) return
		const pidiendo = new AbortController()
		const mia = { pidiendo }
		hechas.set(c, mia)
		const poner = (datos) => { if (hechas.get(c) === mia) { hechas.set(c, datos); pintar() } } // ya se soltó: no se guarda
		verFichaRequest(ctx, mes, c, pidiendo.signal)
			.then(({ data }) => poner({ direccion: enPdf(data.pdf), vista: data.vista, falta: data.falta, revisada: data.revision === 'revisada', marca: data.marca, sinMapa: data.sin_mapa }))
			.catch((e) => poner({ error: mensajeDeError(e, 'No se pudo hacer esta ficha. Intenta de nuevo.'), yaNo: e?.response?.data?.codigo === 'sin_ficha' }))
		pintar()
	}
	useEffect(() => {
		[...hechas.keys()].filter((c) => ![anterior, cuenta, siguiente].includes(c)).forEach((c) => soltar(hechas, c)) // solo se guardan las vecinas
		pedir(cuenta)
	}, [cuenta]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => { if (hecha) pedir(siguiente) }, [cuenta, hecha]) // eslint-disable-line react-hooks/exhaustive-deps
	// Al salir, lo que aún se pedía ya no se espera.
	useEffect(() => () => [...hechas].filter(([, x]) => x.pidiendo).forEach(([c]) => soltar(hechas, c)), [hechas])

	const otraVez = () => { soltar(hechas, cuenta); pedir(cuenta) }
	const avanzar = () => (siguiente ? onIr(siguiente) : cerrar())
	const guardar = async (que, pedirlo, revisada) => {
		setGuardando(que)
		setAviso(null)
		try {
			v.marca = (await pedirlo()).data.marca
			v.revisada = revisada
			onMarcada()
			if (revisada) avanzar()
		} catch (e) {
			setAviso({ cuenta, texto: mensajeDeError(e, 'No se pudo guardar. Intenta de nuevo.') })
			if (['cambio', 'sin_ficha'].includes(e?.response?.data?.codigo)) otraVez()
		} finally {
			setGuardando('')
		}
	}
	const marcar = () => guardar('marcar', () => seVeBienRequest(ctx, mes, cuenta, v.vista), true)
	const quitar = () => guardar('quitar', () => quitarRevisionRequest(ctx, mes, cuenta), false)
	const incompleta = v.falta?.length > 0
	const marca = puede('pagos_validos_beta', 'update') && !v.revisada && !incompleta && !v.error
	const corrige = puede('pagos_validos_beta', 'read') && !v.yaNo
	const descargar = hecha && <Button size="small" component="a" href={v.direccion} download={`PRUEBA ${cuenta}.pdf`}>Descargar</Button>
	return (
		<Dialog open onClose={() => cerrar()} fullScreen={telefono} maxWidth="lg" fullWidth aria-labelledby="ver-ficha" PaperProps={{ sx: telefono ? {} : { height: '94vh', maxHeight: '94vh' } }}>
			<DialogTitle id="ver-ficha" sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, pb: 1.5 }}>
				<Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', ...tnum }}>
					{i >= 0 && `Ficha ${numero(i + 1)} de ${numero(lista.length)}, `}<Box component="span" sx={{ whiteSpace: 'nowrap' }}>{i < 0 ? 'Cuenta' : 'cuenta'} {cuenta}</Box>
					<Typography component="span" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.texto2, visibility: v.error ? 'hidden' : 'visible' }}>Así va a salir la ficha. Lleva la marca PRUEBA y no tiene folio.</Typography>
				</Box>
				{!telefono && descargar}
				<IconButton size="small" onClick={() => cerrar()} aria-label="Cerrar"><CloseIcon /></IconButton>
			</DialogTitle>
			<DialogContent sx={{ p: 0, display: 'flex', flexDirection: 'column' }}>
				{aviso?.cuenta === cuenta && <Alert severity="warning" sx={{ mx: 2, mb: 1.5 }}>{aviso.texto}</Alert>}
				{v.error && <Alert severity="error" sx={{ mx: 2, mb: 1.5 }} action={<Button color="inherit" size="small" onClick={otraVez}>Reintentar</Button>}>{v.error}</Alert>}
				{incompleta && <Alert severity="warning" sx={{ mx: 2, mb: 1.5 }}>A esta ficha todavía le falta: {queLeFalta(v.falta).toLowerCase()}.</Alert>}
				{v.revisada && <Alert severity="success" sx={{ mx: 2, mb: 1.5, flexWrap: { xs: 'wrap', sm: 'nowrap' }, '& .MuiAlert-message': { flex: 1 }, '& .MuiAlert-action': { ml: 'auto' }, '& .MuiButton-root': { whiteSpace: 'nowrap' } }} action={v.marca?.puedo_quitar && <Button color="inherit" size="small" disabled={Boolean(guardando)} onClick={quitar}>{guardando === 'quitar' ? 'Quitando…' : 'Quitar la revisión'}</Button>}>Ya está revisada. {v.marca && quienLaMarco(v.marca)}</Alert>}
				{!v.revisada && v.marca?.estado === 'quitada' && <Alert severity="info" sx={{ mx: 2, mb: 1.5 }}>{enLista(v.marca.por)} {v.marca.por.length > 1 ? 'quitaron' : 'quitó'} la revisión el {cuandoFue(v.marca.cuando)}. La ficha está sin revisar.</Alert>}
				{v.sinMapa && <Alert severity="info" sx={{ mx: 2, mb: 1.5 }}>Esta vez salió sin mapa: el servicio de mapas no respondió. En la entrega se intenta hasta tenerlo.</Alert>}
				{!hecha && !v.error && <Box role="status" sx={{ flex: 1, minHeight: 0, position: 'relative' }}><Skeleton variant="rectangular" width="100%" height="100%" /><Typography sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: colores.texto2 }}>Haciendo la ficha…</Typography></Box>}
				{hecha && <Box key={v.direccion} component="iframe" src={`${v.direccion}#toolbar=0&navpanes=0&view=FitH`} title={`Ficha de la cuenta ${cuenta}`} sx={{ flex: 1, minHeight: 0, width: '100%', border: 0, display: 'block' }} />}
			</DialogContent>
			<DialogActions sx={{ flexWrap: 'wrap', gap: 1, px: 2, py: 1.5, '& > :not(style) ~ :not(style)': { ml: 0 } }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1 }}>
					{anterior && <Button onClick={() => onIr(anterior)}>Anterior</Button>}
					{marca && siguiente && <Button onClick={() => onIr(siguiente)}>Siguiente</Button>}
					{telefono && descargar}
				</Box>
				{corrige && <Button variant="outlined" onClick={() => onCorregir(cuenta)}>Hay que corregirla</Button>}
				{marca ? <Button variant="contained" disabled={!hecha || Boolean(guardando)} onClick={marcar}>{guardando === 'marcar' ? 'Guardando…' : siguiente ? 'Se ve bien, ver la siguiente' : 'Se ve bien, terminar'}</Button>
					: <Button variant="contained" onClick={avanzar}>{siguiente ? 'Ver la siguiente' : 'Cerrar'}</Button>}
			</DialogActions>
		</Dialog>
	)
}
VerFicha.propTypes = {
	ctx: PropTypes.object.isRequired, mes: PropTypes.string.isRequired, cuenta: PropTypes.string.isRequired, lista: PropTypes.arrayOf(PropTypes.string).isRequired, hechas: PropTypes.instanceOf(Map).isRequired, puede: PropTypes.func.isRequired,
	onIr: PropTypes.func.isRequired, onCorregir: PropTypes.func.isRequired, onMarcada: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired,
}

export default VerFicha
