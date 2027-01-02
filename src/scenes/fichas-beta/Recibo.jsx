// S18 Fichas (beta): qué fichas de una entrega ya recibió el municipio y cuáles ya están firmadas. Sale en el paso Entregar y al abrir la entrega.
// Es un registro: no cambia las fichas ni lo que se cobra. Todo se puede deshacer y queda en el historial.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Radio, RadioGroup, Skeleton, TextField, Typography } from '@mui/material'
import { deshacerMarcaRequest, marcarRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { colores, letra } from '../../tema/nombres'
import { Accion, Paginas } from '../tableros/gerente/piezas'
import { Campo } from '../usuarios/componentes/comunes'
import { Confirmar } from './Cierre'
import { contar, cuandoFue, fichas, folio4, numero, tnum } from './comun'
import { diaDe } from './pasos'

const hoyEnMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())
const QUE = {
	entregada: { una: 'entregada', varias: 'entregadas', dia: '¿Qué día se entregaron?', diaUna: '¿Qué día se entregó?', cuales: '¿Cuáles se entregaron?', boton: 'Marcar como entregadas' },
	firmada: { una: 'firmada', varias: 'firmadas', dia: '¿Qué día se firmaron?', diaUna: '¿Qué día se firmó?', cuales: '¿Cuáles ya están firmadas?', boton: 'Marcar como firmadas' },
}
const foliosDe = (t) => new Set(t.split(/[\s,;]+/).filter(Boolean))

// una: la ficha que se marca sola, desde su renglón. Si no, se elige cuáles.
// visto: hasta dónde llega la lista que se está viendo. Si otra persona marcó esas fichas después, el servidor no guarda nada: se dice y se vuelve a leer la lista (onAlDia).
let ultimoDia = null // marcar varias seguidas no obliga a elegir el mismo día cada vez
export const Marcar = ({ id, tipo, lista, partes, desde, visto, una = null, onCerrar, onListo, onAlDia }) => {
	const q = QUE[tipo]
	const hoy = hoyEnMexico()
	const [fecha, setFecha] = useState(ultimoDia && ultimoDia >= desde ? ultimoDia : hoy)
	const [recibio, setRecibio] = useState('')
	const [cuales, setCuales] = useState('todas')
	const [parte, setParte] = useState(partes[0]?.parte ?? 1)
	const [texto, setTexto] = useState('')
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const [otra, setOtra] = useState('') // alguien más marcó antes
	const puede = (f) => f.lista && !f[tipo] && (tipo === 'entregada' || f.entregada)
	const faltan = lista.filter(puede).length
	const p = partes.find((x) => x.parte === parte)
	const escritos = foliosDe(texto).size
	const conFolios = cuales === 'menos' || cuales === 'solo'
	const cuantas = una ? 1 : cuales === 'todas' ? faltan : cuales === 'parte' ? lista.slice(p.desde, p.desde + p.cuantas).filter(puede).length : !escritos ? 0 : cuales === 'solo' ? escritos : Math.max(0, faltan - escritos)
	const nada = Boolean(otra) && (una ? Boolean(lista.find((f) => f.cuenta === una.cuenta)?.[tipo]) : !faltan) // ya no queda qué marcar aquí
	const guardar = async () => {
		setEnviando(true)
		setError('')
		setOtra('')
		try {
			await marcarRequest(id, { tipo, fecha, visto, ...(tipo === 'entregada' ? { recibio } : {}), ...(una ? { cuales: 'solo', folios: [folio4(una.consecutivo)] } : { cuales, ...(cuales === 'parte' ? { parte } : {}), ...(conFolios ? { folios: texto } : {}) }) })
			ultimoDia = fecha
			onListo()
		} catch (e) {
			const cambio = e?.response?.data?.codigo === 'marcas_cambiaron'
			;(cambio ? setOtra : setError)(mensajeDeError(e, 'No se pudo guardar.'))
			if (e?.response?.status === 409) onAlDia()
			setEnviando(false)
		}
	}
	const opcion = (valor, etiqueta) => <FormControlLabel key={valor} value={valor} control={<Radio size="small" />} label={etiqueta} />
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="marcar-titulo">
			<DialogTitle id="marcar-titulo">{una ? `Marcar como ${q.una} la ficha ${folio4(una.consecutivo)}` : q.boton}</DialogTitle>
			<DialogContent sx={{ display: 'grid', gap: 2 }}>
				{otra && <Alert severity="warning">{otra}</Alert>}
				{!nada && !una && (
					<Box role="group" aria-labelledby="marcar-cuales">
						<Typography id="marcar-cuales" sx={{ color: colores.tinta }}>{q.cuales}</Typography>
						<RadioGroup aria-labelledby="marcar-cuales" value={cuales} onChange={(e) => { setCuales(e.target.value); setError('') }}>
							{opcion('todas', faltan < lista.length ? `Todas las que faltan (${numero(faltan)})` : `Todas (${numero(faltan)})`)}
							{partes.length > 1 && opcion('parte', 'Una parte')}
							{cuales === 'parte' && (
								<TextField select size="small" value={parte} onChange={(e) => setParte(Number(e.target.value))} sx={{ ml: 3.5, mb: 1 }} inputProps={{ 'aria-label': 'Parte' }}>
									{partes.map((x) => <MenuItem key={x.parte} value={x.parte}>{`Parte ${x.parte}: fichas ${numero(x.desde + 1)} a ${numero(x.desde + x.cuantas)}`}</MenuItem>)}
								</TextField>
							)}
							{opcion('menos', 'Todas menos estas')}
							{opcion('solo', 'Solo estas')}
						</RadioGroup>
						{conFolios && (
							<Campo id="marcar-folios" etiqueta="Folios" ayuda="Escribe los folios separados por comas, o pégalos de un renglón por folio." sx={{ mt: 1 }}>
								<TextField id="marcar-folios" size="small" fullWidth multiline minRows={2} maxRows={6} value={texto} onChange={(e) => { setTexto(e.target.value); setError('') }} placeholder="0233, 0234" aria-describedby="marcar-folios-ayuda" />
							</Campo>
						)}
					</Box>
				)}
				{!nada && <Campo id="marcar-dia" etiqueta={una ? q.diaUna : q.dia}>
					<TextField id="marcar-dia" type="date" size="small" fullWidth value={fecha} onChange={(e) => { setFecha(e.target.value); setError('') }} inputProps={{ min: desde, max: hoy }} />
				</Campo>}
				{!nada && tipo === 'entregada' && (
					<Campo id="marcar-quien" etiqueta={una ? '¿Quién la recibió? (opcional)' : '¿Quién las recibió? (opcional)'}>
						<TextField id="marcar-quien" size="small" fullWidth value={recibio} onChange={(e) => setRecibio(e.target.value.slice(0, 120))} autoComplete="off" />
					</Campo>
				)}
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button onClick={onCerrar} disabled={enviando}>{nada ? 'Cerrar' : 'Volver'}</Button>
				{!nada && <Button variant="contained" onClick={guardar} disabled={enviando || !fecha || !cuantas}>{enviando ? 'Guardando…' : una ? `Marcar ${q.una}` : cuantas ? `Marcar ${fichas(cuantas)}` : 'Marcar'}</Button>}
			</DialogActions>
		</Dialog>
	)
}
Marcar.propTypes = { id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired, tipo: PropTypes.string.isRequired, lista: PropTypes.array.isRequired, partes: PropTypes.array.isRequired, desde: PropTypes.string.isRequired, visto: PropTypes.number, una: PropTypes.object, onCerrar: PropTypes.func.isRequired, onListo: PropTypes.func.isRequired, onAlDia: PropTypes.func.isRequired }

export const Deshacer = ({ id, que, tipo, cuantas, onCerrar, onListo, onAlDia }) => (
	<Confirmar titulo={`Deshacer: ${cuantas === 1 ? `1 ficha ${QUE[tipo].una}` : `${numero(cuantas)} fichas ${QUE[tipo].varias}`}`} boton="Deshacer" hacer={() => deshacerMarcaRequest(id, que).catch((e) => { if (e?.response?.status === 409) onAlDia(); throw e })} onCerrar={onCerrar} onListo={onListo}>
		{cuantas === 1 ? 'Esa ficha deja de estar marcada' : 'Esas fichas dejan de estar marcadas'} como {cuantas === 1 ? QUE[tipo].una : QUE[tipo].varias}. Las fichas no cambian, y queda escrito quién lo deshizo.
	</Confirmar>
)
Deshacer.propTypes = { id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired, que: PropTypes.object.isRequired, tipo: PropTypes.string.isRequired, cuantas: PropTypes.number.isRequired, onCerrar: PropTypes.func.isRequired, onListo: PropTypes.func.isRequired, onAlDia: PropTypes.func.isRequired }

const POR_PAGINA = 20
const Faltan = ({ tipo, lista, onUna, puede }) => {
	const [abierta, setAbierta] = useState(false)
	const [pagina, setPagina] = useState(1)
	const actual = Math.min(pagina, Math.ceil(lista.length / POR_PAGINA))
	if (!lista.length) return null
	return (
		<Box sx={{ mt: 1.5 }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1.5, alignItems: 'center' }}>
				<Typography sx={{ color: colores.tinta, ...tnum }}>{`${lista.length === 1 ? 'Falta' : 'Faltan'} ${numero(lista.length)} por ${tipo === 'firmada' ? 'firmar' : 'entregar'}.`}</Typography>
				<Accion aria-expanded={abierta} onClick={() => setAbierta((x) => !x)}>{abierta ? 'Ocultar' : lista.length === 1 ? 'Ver cuál' : 'Ver cuáles'}</Accion>
			</Box>
			{abierta && (
				<>
					<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
						{lista.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA).map((f) => (
							<Box component="li" key={f.cuenta} sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, alignItems: 'center', borderTop: `1px solid ${colores.linea}`, py: 0.5, minHeight: 40 }}>
								<Typography sx={{ flex: '1 1 220px', color: colores.tinta, overflowWrap: 'anywhere', ...tnum }}>Folio {folio4(f.consecutivo)}, cuenta {f.cuenta}{f.firmada_antes && <Box component="span" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.aviso }}>Se firmó la ficha anterior. Falta firmar la corregida.</Box>}{!f.lista && <Box component="span" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.texto2 }}>Su PDF todavía no sale.</Box>}</Typography>
								{puede && f.lista && <Accion aria-label={`Marcar ${tipo} la ficha ${folio4(f.consecutivo)}`} onClick={() => onUna(f)}>Marcar {tipo}</Accion>}
							</Box>
						))}
					</Box>
					<Paginas pagina={actual} porPagina={POR_PAGINA} total={lista.length} que="fichas" onPagina={setPagina} />
				</>
			)}
		</Box>
	)
}
Faltan.propTypes = { tipo: PropTypes.string.isRequired, lista: PropTypes.array.isRequired, onUna: PropTypes.func.isRequired, puede: PropTypes.bool.isRequired }

const DE_ENTRADA = 3
const Movimientos = ({ lista, puede, onDeshacer }) => {
	const [todos, setTodos] = useState(false)
	if (!lista.length) return null
	return (
		<Box sx={{ mt: 2 }}>
			<Typography component="h4" sx={{ fontWeight: 500, color: colores.tinta }}>Lo que se ha marcado</Typography>
			<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
				{(todos ? lista : lista.slice(0, DE_ENTRADA)).map((m) => (
					<Box component="li" key={m.id_evento} sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, alignItems: 'center', borderTop: `1px solid ${colores.linea}`, py: 0.75 }}>
						<Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
							<Typography sx={{ color: colores.tinta, overflowWrap: 'anywhere', ...tnum }}>{m.fichas === 1 ? `La cuenta ${m.cuenta}, ${QUE[m.tipo].una}` : `${numero(m.fichas)} ${QUE[m.tipo].varias}`} el {diaDe(m.fecha)}.{m.recibio ? ` ${m.fichas === 1 ? 'La' : 'Las'} recibió ${m.recibio}.` : ''}</Typography>
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, ...tnum }}>Lo marcó {m.quien} el {cuandoFue(m.cuando)}</Typography>
						</Box>
						{puede && <Accion onClick={() => onDeshacer(m)}>Deshacer</Accion>}
					</Box>
				))}
			</Box>
			{lista.length > DE_ENTRADA && <Accion onClick={() => setTodos((x) => !x)}>{todos ? 'Ver menos' : `Ver los ${numero(lista.length)}`}</Accion>}
		</Box>
	)
}
Movimientos.propTypes = { lista: PropTypes.array.isRequired, puede: PropTypes.bool.isRequired, onDeshacer: PropTypes.func.isRequired }

// e: la entrega. lectura: lo de useRecibo. onCambio: se volvió a marcar o se deshizo algo. onAlDia: otra persona cambió algo y hay que volver a leer, sin cerrar lo abierto.
const Recibo = ({ e, lectura, partes, puede, onCambio, onAlDia, titulo: conTitulo = true }) => {
	const [abre, setAbre] = useState(null)
	const { data, error, recargar } = lectura
	const lista = data?.fichas ?? []
	const { entregadas, firmadas } = contar(lista)
	const marca = puede('fichas_beta_recibo', 'create') && e.estado === 'cerrada'
	const listo = () => { setAbre(null); onCambio() }
	const porEntregar = lista.filter((f) => !f.entregada)
	const porFirmar = lista.filter((f) => f.entregada && !f.firmada)
	const abrir = (tipo, l) => { const van = l.filter((f) => f.lista); setAbre({ tipo, una: van.length === 1 ? van[0] : undefined }) } // si queda una, no se pregunta cuáles
	const comunes = { id: e.id_entrega, onCerrar: () => setAbre(null), onListo: listo, onAlDia }
	return (
		<Box data-ayuda="fichas-recibo">
			{conTitulo && <Typography component="h3" sx={{ fontWeight: 600, color: colores.tinta }}>¿Ya las recibió el municipio?</Typography>}
			<Typography sx={{ color: colores.texto2, fontSize: letra.apoyo }}>Sirve para saber qué falta entregar y firmar. No cambia las fichas ni lo que se cobra.</Typography>
			{error && <Alert severity="error" sx={{ mt: 1 }} action={<Button color="inherit" size="small" onClick={recargar}>Reintentar</Button>}>{error.mensaje}</Alert>}
			{!data && !error && <Skeleton variant="rounded" height={72} sx={{ mt: 1 }} aria-label="Cargando lo entregado y lo firmado" />}
			{data && (
				<>
					<Typography role="status" sx={{ color: colores.tinta, fontWeight: 500, mt: 1, ...tnum }}>Entregadas {numero(entregadas)} de {numero(lista.length)}. Firmadas {numero(firmadas)} de {numero(lista.length)}.</Typography>
					{e.estado === 'reabierta' && <Typography sx={{ color: colores.texto2, mt: 0.5 }}>Está abierta para corregirla. Cuando se cierre otra vez, podrás marcar sus fichas.</Typography>}
					{marca && (porEntregar.length > 0 || porFirmar.length > 0) && (
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
							{porEntregar.length > 0 && <Button variant={entregadas ? 'outlined' : 'contained'} disabled={!porEntregar.some((f) => f.lista)} onClick={() => abrir('entregada', porEntregar)}>Marcar como entregadas</Button>}
							{porFirmar.length > 0 && <Button variant="contained" onClick={() => abrir('firmada', porFirmar)}>Marcar como firmadas</Button>}
						</Box>
					)}
					{entregadas > 0 && <Faltan tipo="entregada" lista={porEntregar} puede={marca} onUna={(f) => setAbre({ tipo: 'entregada', una: f })} />}
					<Faltan tipo="firmada" lista={porFirmar} puede={marca} onUna={(f) => setAbre({ tipo: 'firmada', una: f })} />
					<Movimientos lista={data.movimientos} puede={puede('fichas_beta_recibo', 'create') && e.estado !== 'cancelada'} onDeshacer={(m) => setAbre({ deshacer: m })} />
				</>
			)}
			{abre?.tipo && <Marcar key={abre.una?.cuenta ?? abre.tipo} tipo={abre.tipo} una={abre.una} lista={lista} visto={data.visto} partes={partes} desde={e.creado_en.slice(0, 10)} {...comunes} />}
			{abre?.deshacer && <Deshacer que={{ evento: abre.deshacer.id_evento }} tipo={abre.deshacer.tipo} cuantas={abre.deshacer.fichas} {...comunes} />}
		</Box>
	)
}
Recibo.propTypes = { e: PropTypes.object.isRequired, lectura: PropTypes.object.isRequired, partes: PropTypes.array.isRequired, puede: PropTypes.func.isRequired, onCambio: PropTypes.func.isRequired, onAlDia: PropTypes.func.isRequired, titulo: PropTypes.bool }

export default Recibo
