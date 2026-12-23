// S05-H5.15 Selector de columnas de la descarga de gestiones (plan docs/sprints/S05-H5.15-descarga-campos-plan.md).
// Catálogo cerrado por grupos, con buscador, "sin datos aquí" para lo que no tiene datos en esta plaza y servicio,
// el orden de las columnas en el archivo (subir y bajar), el conjunto básico y las plantillas (del sistema, compartidas
// y propias). La pantalla solo manda claves del catálogo; el backend las vuelve a validar.
import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import {
	Alert, Box, Button, ButtonBase, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton,
	InputAdornment, MenuItem, Skeleton, TextField, Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import CloseIcon from '@mui/icons-material/Close'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ExpandLessIcon from '@mui/icons-material/ExpandLess'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionCambiarPlantillaRequest, operacionCrearPlantillaRequest, operacionQuitarPlantillaRequest } from '../../../api/operacion'
import { Campo } from '../../usuarios/componentes/comunes'

const sinAcentos = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const pctTexto = (p) => (p === null || p === undefined ? '' : p >= 99.95 ? '' : p === 0 ? 'sin datos aquí' : `${p.toLocaleString('es-MX')} % con dato`)

const DialogoGuardar = ({ abierto, onCerrar, onGuardar }) => {
	const [nombre, setNombre] = useState('')
	const [compartida, setCompartida] = useState(false)
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	if (!abierto) return null
	const guardar = async () => {
		if (nombre.trim().length < 3) { setError('Escribe un nombre de al menos 3 letras.'); return }
		setEnviando(true)
		setError('')
		try {
			await onGuardar({ nombre: nombre.trim(), compartida })
			setNombre(''); setCompartida(false)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo guardar la plantilla.'))
		} finally {
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="titulo-guardar-plantilla">
			<DialogTitle id="titulo-guardar-plantilla">Guardar como plantilla</DialogTitle>
			<DialogContent>
				<Campo id="plantilla-nombre" etiqueta="Nombre" obligatorio>
					<TextField id="plantilla-nombre" size="small" fullWidth value={nombre} onChange={(e) => setNombre(e.target.value)} inputProps={{ maxLength: 120 }} />
				</Campo>
				<FormControlLabel sx={{ mt: 1 }} control={<Checkbox size="small" checked={compartida} onChange={(e) => setCompartida(e.target.checked)} />} label={<Typography sx={{ fontSize: letra.cuerpo }}>Compartir con todos los que pueden descargar</Typography>} />
				{error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={guardar} disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoGuardar.propTypes = { abierto: PropTypes.bool, onCerrar: PropTypes.func, onGuardar: PropTypes.func }

// Revisión UX 2026-12 (regla c): mientras llega el catálogo, la forma de lo que viene (grupos con casillas y el orden).
export const EsqueletoSelector = () => (
	<Box aria-busy="true" aria-label="Cargando las columnas" sx={{ mt: 3 }}>
		<Box sx={{ display: 'flex', gap: 1.5, mb: 2 }}>
			<Skeleton variant="rounded" width={220} height={40} />
			<Skeleton variant="rounded" width={140} height={40} />
		</Box>
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
			{[0, 1].map((lado) => (
				<Box key={lado} sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta, p: 1.5 }}>
					<Skeleton variant="rounded" height={36} sx={{ mb: 1.5 }} />
					{Array.from({ length: 7 }).map((_, i) => (
						<Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, py: 0.75 }}>
							<Skeleton variant="rounded" width={18} height={18} />
							<Box sx={{ flex: 1 }}>
								<Skeleton width={`${55 + ((i * 13) % 35)}%`} sx={{ fontSize: letra.apoyo }} />
								<Skeleton width={`${35 + ((i * 7) % 25)}%`} sx={{ fontSize: letra.chica }} />
							</Box>
						</Box>
					))}
				</Box>
			))}
		</Box>
	</Box>
)

const SelectorCampos = ({ contexto, catalogo, valor, onChange, onRecargarCatalogo }) => {
	const [buscar, setBuscar] = useState('')
	const [verVacios, setVerVacios] = useState(false)
	const [abiertos, setAbiertos] = useState(() => new Set(['gestion', 'formulario']))
	const [plantillaId, setPlantillaId] = useState('')
	const [guardando, setGuardando] = useState(false)
	const [aviso, setAviso] = useState(null)

	const porClave = useMemo(() => new Map(catalogo.campos.map((c) => [c.clave, c])), [catalogo])
	const elegidas = useMemo(() => new Set(valor.map((v) => v.clave)), [valor])
	const filtro = sinAcentos(buscar.trim())
	const visibles = (grupo) => catalogo.campos.filter((c) => c.grupo === grupo
		&& (verVacios || c.disponible_pct > 0 || elegidas.has(c.clave))
		&& (!filtro || sinAcentos(`${c.nombre} ${c.ayuda ?? ''}`).includes(filtro)))
	const plantilla = catalogo.plantillas.find((p) => String(p.id) === String(plantillaId)) ?? null

	const alternar = (c) => {
		if (elegidas.has(c.clave)) onChange(valor.filter((v) => v.clave !== c.clave))
		else if (valor.length < catalogo.max_columnas) onChange([...valor, { clave: c.clave }])
	}
	const mover = (i, d) => {
		const j = i + d
		if (j < 0 || j >= valor.length) return
		const n = [...valor]
		;[n[i], n[j]] = [n[j], n[i]]
		onChange(n)
	}
	const usarPlantilla = (id) => {
		setPlantillaId(id)
		setAviso(null)
		const p = catalogo.plantillas.find((x) => String(x.id) === String(id))
		if (p) onChange(p.campos.filter((c) => porClave.has(c.clave) || c.clave.startsWith('j_')))
	}
	const guardarComo = async ({ nombre, compartida }) => {
		const { data } = await operacionCrearPlantillaRequest(contexto, { nombre, compartida, campos: valor })
		setGuardando(false)
		setAviso({ tipo: 'success', texto: `Plantilla "${nombre}" guardada.` })
		await onRecargarCatalogo()
		setPlantillaId(String(data.id))
	}
	const guardarCambios = async () => {
		try {
			await operacionCambiarPlantillaRequest(contexto, plantilla.id, { campos: valor })
			setAviso({ tipo: 'success', texto: `Plantilla "${plantilla.nombre}" actualizada.` })
			await onRecargarCatalogo()
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo guardar.') })
		}
	}
	const quitar = async () => {
		try {
			await operacionQuitarPlantillaRequest(contexto, plantilla.id)
			setAviso({ tipo: 'success', texto: `Plantilla "${plantilla.nombre}" quitada.` })
			setPlantillaId('')
			await onRecargarCatalogo()
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo quitar.') })
		}
	}

	return (
		<Box component="section" aria-labelledby="titulo-columnas" sx={{ mt: 3 }}>
			<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-end', flexWrap: 'wrap', mb: 1.5 }}>
				<Typography id="titulo-columnas" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, flex: 1, minWidth: 160 }}>Columnas</Typography>
				<TextField select size="small" label="Plantilla" value={plantillaId} onChange={(e) => usarPlantilla(e.target.value)} sx={{ minWidth: 280 }} SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }}>
					<MenuItem value="">Sin plantilla</MenuItem>
					{catalogo.plantillas.map((p) => (
						<MenuItem key={p.id} value={String(p.id)}>{p.nombre}{p.propia ? (p.compartida ? ' · tuya, compartida' : ' · tuya') : ` · de ${p.autor}`}</MenuItem>
					))}
				</TextField>
				<Button variant="outlined" onClick={() => { setPlantillaId(''); onChange(catalogo.basico) }}>Volver a lo básico</Button>
				<Button variant="outlined" onClick={() => setGuardando(true)} disabled={!valor.length}>Guardar como plantilla…</Button>
				{plantilla?.propia && (
					<>
						<Button variant="outlined" onClick={guardarCambios} disabled={!valor.length}>Guardar cambios</Button>
						<Button variant="outlined" color="error" onClick={quitar}>Quitar plantilla</Button>
					</>
				)}
			</Box>
			{aviso && <Alert severity={aviso.tipo} onClose={() => setAviso(null)} sx={{ mb: 1.5 }}>{aviso.texto}</Alert>}
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 2 }}>
				<Box sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta, p: 1.5 }}>
					<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
						<TextField
							size="small" placeholder="Buscar columna" value={buscar} onChange={(e) => setBuscar(e.target.value)} sx={{ flex: 1, minWidth: 180 }}
							InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} inputProps={{ 'aria-label': 'Buscar columna' }}
						/>
						<FormControlLabel control={<Checkbox size="small" checked={verVacios} onChange={(e) => setVerVacios(e.target.checked)} />} label={<Typography sx={{ fontSize: letra.apoyo }}>Mostrar también los vacíos</Typography>} />
					</Box>
					<Box sx={{ maxHeight: 420, overflowY: 'auto' }}>
						{/* Revisión UX 2026-12 (#6): un grupo sin permiso (adeudo y pagos) no se muestra. */}
						{catalogo.grupos.filter((g) => g.permitido !== false).map((g) => {
							const campos = visibles(g.clave)
							const total = catalogo.campos.filter((c) => c.grupo === g.clave)
							const marcadas = total.filter((c) => elegidas.has(c.clave)).length
							const abierto = abiertos.has(g.clave) || Boolean(filtro)
							if (filtro && !campos.length) return null
							return (
								<Box key={g.clave} sx={{ borderTop: `1px solid ${colores.linea}`, '&:first-of-type': { borderTop: 0 } }}>
									<ButtonBase
										onClick={() => { const n = new Set(abiertos); if (n.has(g.clave)) n.delete(g.clave); else n.add(g.clave); setAbiertos(n) }}
										aria-expanded={abierto}
										sx={{ width: '100%', justifyContent: 'space-between', py: 1, px: 0.5, fontSize: letra.cuerpo, color: colores.tinta }}
									>
										<span>{g.nombre} <Box component="span" sx={{ color: colores.texto3, fontSize: letra.nota }}>· {marcadas} de {total.length}</Box></span>
										{abierto ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
									</ButtonBase>
									{abierto && !g.permitido && (
										<Typography sx={{ fontSize: letra.nota, color: colores.texto3, px: 0.5, pb: 1 }}>Necesitas el permiso “Operación › Descargas: adeudo y pagos”.</Typography>
									)}
									{abierto && g.permitido && campos.map((c) => (
										<Box key={c.clave} sx={{ display: 'flex', alignItems: 'center', pl: 0.5 }}>
											<Checkbox size="small" checked={elegidas.has(c.clave)} onChange={() => alternar(c)} inputProps={{ 'aria-label': c.nombre }} />
											<Box sx={{ minWidth: 0 }}>
												<Typography sx={{ fontSize: letra.apoyo, color: c.disponible_pct === 0 ? colores.texto3 : colores.tinta }}>{c.nombre}</Typography>
												<Typography sx={{ fontSize: letra.chica, color: colores.texto3 }}>{c.ayuda}{pctTexto(c.disponible_pct) ? `${c.ayuda ? ' · ' : ''}${pctTexto(c.disponible_pct)}` : ''}</Typography>
											</Box>
										</Box>
									))}
									{abierto && g.permitido && !campos.length && !filtro && (
										<Typography sx={{ fontSize: letra.nota, color: colores.texto3, px: 0.5, pb: 1 }}>Todo este grupo está vacío en esta plaza; marca “Mostrar también los vacíos” para verlo.</Typography>
									)}
								</Box>
							)
						})}
					</Box>
				</Box>
				<Box sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta, p: 1.5 }}>
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1, fontFeatureSettings: '"tnum"' }}>
						Orden en el archivo · se descargarán {valor.length} {valor.length === 1 ? 'columna' : 'columnas'} (máximo {catalogo.max_columnas})
					</Typography>
					{!valor.length && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Elige al menos una columna.</Typography>}
					<Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, maxHeight: 420, overflowY: 'auto' }}>
						{valor.map((v, i) => {
							const c = porClave.get(v.clave)
							return (
								<Box component="li" key={v.clave} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, py: 0.25, borderBottom: `1px solid ${colores.linea}` }}>
									<Typography sx={{ fontSize: letra.nota, color: colores.texto3, width: 26, textAlign: 'right', fontFeatureSettings: '"tnum"' }}>{i + 1}</Typography>
									<Box sx={{ flex: 1, minWidth: 0 }}>
										<Typography sx={{ fontSize: letra.apoyo, color: colores.tinta }}>{v.encabezado ?? c?.nombre ?? v.clave}</Typography>
										{v.encabezado && c && <Typography sx={{ fontSize: letra.chica, color: colores.texto3 }}>{c.nombre}</Typography>}
									</Box>
									<IconButton size="small" aria-label={`Subir ${v.encabezado ?? c?.nombre ?? v.clave}`} onClick={() => mover(i, -1)} disabled={i === 0}><ExpandLessIcon fontSize="small" /></IconButton>
									<IconButton size="small" aria-label={`Bajar ${v.encabezado ?? c?.nombre ?? v.clave}`} onClick={() => mover(i, 1)} disabled={i === valor.length - 1}><ExpandMoreIcon fontSize="small" /></IconButton>
									<IconButton size="small" aria-label={`Quitar ${v.encabezado ?? c?.nombre ?? v.clave}`} onClick={() => onChange(valor.filter((x) => x.clave !== v.clave))}><CloseIcon fontSize="small" /></IconButton>
								</Box>
							)
						})}
					</Box>
				</Box>
			</Box>
			<DialogoGuardar abierto={guardando} onCerrar={() => setGuardando(false)} onGuardar={guardarComo} />
		</Box>
	)
}
SelectorCampos.propTypes = {
	contexto: PropTypes.object.isRequired,
	catalogo: PropTypes.object.isRequired,
	valor: PropTypes.array.isRequired,
	onChange: PropTypes.func.isRequired,
	onRecargarCatalogo: PropTypes.func.isRequired,
}

export default SelectorCampos
