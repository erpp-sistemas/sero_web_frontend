// S07-d: diálogos del editor del menú: nombre (y, al crear una sección, ícono), ícono, mover, agregar desde el
// catálogo y confirmar. Cada uno llama a onGuardar y se cierra solo si salió bien (el error se muestra adentro).
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import {
	Alert,
	Box,
	Button,
	ButtonBase,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	InputAdornment,
	MenuItem,
	OutlinedInput,
	Radio,
	Select,
	Tooltip,
	Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { colores, esquinas, iconos, letra, pesoLetra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { estiloInput } from '../../usuarios/componentes/utilidades'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { IconoMenu } from './comunes'

const estiloTitulo = { fontWeight: pesoLetra.titulo, fontSize: letra.seccionGrande, color: colores.tinta }

// Ejecuta onGuardar mostrando "Guardando…" y el error (si lo hay) dentro del diálogo.
const useEnvio = (abierto) => {
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState(null)
	useEffect(() => {
		if (abierto) setError(null)
	}, [abierto])
	const enviar = async (fn) => {
		setEnviando(true)
		setError(null)
		try {
			await fn()
		} catch (e) {
			setError(mensajeDeError(e))
		} finally {
			setEnviando(false)
		}
	}
	return { enviando, error, enviar }
}

const Pie = ({ enviando, onCerrar, texto, deshabilitado, onClick }) => (
	<DialogActions sx={{ px: 3, pb: 2 }}>
		<Button variant="outlined" onClick={onCerrar} disabled={enviando}>
			Cancelar
		</Button>
		<Button variant="contained" onClick={onClick} disabled={enviando || deshabilitado}>
			{enviando ? 'Guardando…' : texto}
		</Button>
	</DialogActions>
)
Pie.propTypes = { enviando: PropTypes.bool, onCerrar: PropTypes.func, texto: PropTypes.string, deshabilitado: PropTypes.bool, onClick: PropTypes.func }

// Cuadrícula de íconos de la lista cerrada (radio por ícono, con su nombre como etiqueta accesible).
export const SelectorIcono = ({ iconos, valor, onCambiar }) => (
	<Box role="radiogroup" aria-label="Ícono" sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))', gap: 0.5, maxHeight: 220, overflow: 'auto', p: 0.5, border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta }}>
		{iconos.map((i) => {
			const elegido = i === valor
			return (
				<Tooltip key={i} title={i} disableInteractive>
					<ButtonBase
						role="radio"
						aria-checked={elegido}
						aria-label={i}
						onClick={() => onCambiar(i)}
						sx={{
							height: 40,
							borderRadius: esquinas.control,
							border: `1px solid ${elegido ? colores.accion : 'transparent'}`,
							bgcolor: elegido ? colores.accionSuave : 'transparent',
							'&:hover': { bgcolor: colores.accionSuave },
							'&.Mui-focusVisible': { outline: `2px solid ${colores.accion}`, outlineOffset: 1 },
						}}
					>
						<IconoMenu nombre={i} sx={{ color: elegido ? colores.accion : colores.texto2 }} />
					</ButtonBase>
				</Tooltip>
			)
		})}
	</Box>
)
SelectorIcono.propTypes = { iconos: PropTypes.arrayOf(PropTypes.string).isRequired, valor: PropTypes.string, onCambiar: PropTypes.func.isRequired }

// Nombre de una sección u opción. Con `iconos`, también pide el ícono (crear sección).
export const DialogoNombre = ({ abierto, titulo, ayuda, inicial, iconos, iconoInicial, textoGuardar, onCerrar, onGuardar }) => {
	const [nombre, setNombre] = useState('')
	const [icono, setIcono] = useState(null)
	const { enviando, error, enviar } = useEnvio(abierto)
	useEffect(() => {
		if (abierto) {
			setNombre(inicial ?? '')
			setIcono(iconoInicial ?? iconos?.[0] ?? null)
		}
	}, [abierto, inicial, iconoInicial, iconos])
	const limpio = nombre.trim()
	const invalido = limpio.length < 2 || limpio.length > 40 || (inicial !== undefined && limpio === (inicial ?? '').trim())
	const guardar = () => enviar(async () => {
		await onGuardar(iconos ? { nombre: limpio, icono } : { nombre: limpio })
	})
	return (
		<Dialog open={abierto} onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="dialogo-nombre-titulo">
			<DialogTitle id="dialogo-nombre-titulo" sx={estiloTitulo}>{titulo}</DialogTitle>
			<DialogContent>
				{ayuda && <Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2, mb: 2 }}>{ayuda}</Typography>}
				<Typography component="label" htmlFor="menu-nombre" sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta, display: 'block', mb: 0.5 }}>
					Nombre
				</Typography>
				<OutlinedInput
					id="menu-nombre"
					value={nombre}
					onChange={(e) => setNombre(e.target.value)}
					onKeyDown={(e) => { if (e.key === 'Enter' && !invalido && !enviando) guardar() }}
					autoFocus
					fullWidth
					inputProps={{ maxLength: 40 }}
					sx={estiloInput}
				/>
				<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.5 }}>De 2 a 40 caracteres: letras, números y . , ( ) & / + &apos; -</Typography>
				{iconos && (
					<Box sx={{ mt: 2 }}>
						<Typography sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta, mb: 0.5 }}>Ícono</Typography>
						<SelectorIcono iconos={iconos} valor={icono} onCambiar={setIcono} />
					</Box>
				)}
				{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
			</DialogContent>
			<Pie enviando={enviando} onCerrar={onCerrar} texto={textoGuardar} deshabilitado={invalido || (iconos && !icono)} onClick={guardar} />
		</Dialog>
	)
}
DialogoNombre.propTypes = {
	abierto: PropTypes.bool,
	titulo: PropTypes.string,
	ayuda: PropTypes.string,
	inicial: PropTypes.string,
	iconos: PropTypes.arrayOf(PropTypes.string),
	iconoInicial: PropTypes.string,
	textoGuardar: PropTypes.string,
	onCerrar: PropTypes.func.isRequired,
	onGuardar: PropTypes.func.isRequired,
}

export const DialogoIcono = ({ abierto, titulo, iconos, inicial, onCerrar, onGuardar }) => {
	const [icono, setIcono] = useState(null)
	const { enviando, error, enviar } = useEnvio(abierto)
	useEffect(() => {
		if (abierto) setIcono(inicial ?? null)
	}, [abierto, inicial])
	return (
		<Dialog open={abierto} onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="dialogo-icono-titulo">
			<DialogTitle id="dialogo-icono-titulo" sx={estiloTitulo}>{titulo}</DialogTitle>
			<DialogContent>
				<SelectorIcono iconos={iconos} valor={icono} onCambiar={setIcono} />
				{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
			</DialogContent>
			<Pie enviando={enviando} onCerrar={onCerrar} texto="Guardar ícono" deshabilitado={!icono || icono === inicial} onClick={() => enviar(() => onGuardar(icono))} />
		</Dialog>
	)
}
DialogoIcono.propTypes = {
	abierto: PropTypes.bool, titulo: PropTypes.string, iconos: PropTypes.arrayOf(PropTypes.string).isRequired, inicial: PropTypes.string,
	onCerrar: PropTypes.func.isRequired, onGuardar: PropTypes.func.isRequired,
}

export const DialogoMover = ({ abierto, opcion, secciones, onCerrar, onGuardar }) => {
	const [destino, setDestino] = useState('')
	const { enviando, error, enviar } = useEnvio(abierto)
	useEffect(() => {
		if (abierto) setDestino('')
	}, [abierto])
	const otras = secciones.filter((s) => !opcion || !s.opciones.some((o) => o.id_sub_menu === opcion.id_sub_menu))
	const elegida = otras.find((s) => s.id_menu === destino)
	return (
		<Dialog open={abierto} onClose={enviando ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="dialogo-mover-titulo">
			<DialogTitle id="dialogo-mover-titulo" sx={estiloTitulo}>Mover &quot;{opcion?.nombre}&quot;</DialogTitle>
			<DialogContent>
				<Typography component="label" htmlFor="menu-destino" sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta, display: 'block', mb: 0.5 }}>
					¿A qué sección?
				</Typography>
				<Select
					id="menu-destino"
					value={destino}
					displayEmpty
					onChange={(e) => setDestino(e.target.value)}
					fullWidth
					sx={estiloInput}
					renderValue={(v) => (v === '' ? <Typography sx={{ color: colores.texto3, fontSize: letra.cuerpo }}>Elige una sección</Typography> : otras.find((s) => s.id_menu === v)?.nombre)}
				>
					{otras.map((s) => (
						<MenuItem key={s.id_menu} value={s.id_menu}>
							{s.nombre}
							{!s.activo && <Typography component="span" sx={{ ml: 1, fontSize: letra.nota, color: colores.texto3 }}>(oculta)</Typography>}
						</MenuItem>
					))}
				</Select>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1.5 }}>
					Queda al final de esa sección. Quién la ve no cambia: lo deciden sus permisos.
				</Typography>
				{elegida && !elegida.activo && (
					<Alert severity="warning" sx={{ mt: 1.5 }}>Esa sección está oculta: la opción no se verá en el menú hasta que la muestres.</Alert>
				)}
				{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
			</DialogContent>
			<Pie enviando={enviando} onCerrar={onCerrar} texto="Mover" deshabilitado={destino === ''} onClick={() => enviar(() => onGuardar(destino))} />
		</Dialog>
	)
}
DialogoMover.propTypes = {
	abierto: PropTypes.bool, opcion: PropTypes.object, secciones: PropTypes.array.isRequired, onCerrar: PropTypes.func.isRequired, onGuardar: PropTypes.func.isRequired,
}

const ESTADO_PANTALLA = {
	en_menu: { tipo: 'exito', texto: (p) => `Ya está en "${p.seccion}"` },
	oculta: { tipo: 'neutro', texto: (p) => (p.seccion ? `Oculta (en "${p.seccion}")` : 'Oculta') },
	seccion_oculta: { tipo: 'neutro', texto: (p) => `Su sección "${p.seccion}" está oculta` },
	sin_seccion: { tipo: 'advertencia', texto: () => 'Sin sección' },
	redirige: { tipo: 'neutro', texto: () => 'Solo lleva a otra pantalla' },
	sin_opcion: { tipo: 'neutro', texto: () => 'Todavía no tiene su permiso: llega con su actualización' },
}

// Agregar = elegir una pantalla del catálogo que hoy no se ve. Nunca se escribe una dirección.
export const DialogoAgregar = ({ abierto, seccion, pantallas, onCerrar, onGuardar }) => {
	const [busqueda, setBusqueda] = useState('')
	const [elegida, setElegida] = useState(null)
	const { enviando, error, enviar } = useEnvio(abierto)
	useEffect(() => {
		if (abierto) {
			setBusqueda('')
			setElegida(null)
		}
	}, [abierto])
	const lista = useMemo(() => {
		const q = busqueda.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
		const ordenadas = [...pantallas].sort((a, b) => Number(b.se_puede_agregar) - Number(a.se_puede_agregar) || a.nombre.localeCompare(b.nombre, 'es'))
		if (!q) return ordenadas
		return ordenadas.filter((p) => `${p.nombre} ${p.nombre_actual ?? ''}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q))
	}, [pantallas, busqueda])
	const disponibles = pantallas.filter((p) => p.se_puede_agregar).length
	return (
		<Dialog open={abierto} onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="dialogo-agregar-titulo">
			<DialogTitle id="dialogo-agregar-titulo" sx={estiloTitulo}>Agregar una opción a &quot;{seccion?.nombre}&quot;</DialogTitle>
			<DialogContent>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2, mb: 1.5 }}>
					Elige una pantalla que hoy no se ve en el menú ({disponibles} disponibles). Las pantallas nuevas llegan con cada actualización del sistema, ya con sus permisos.
				</Typography>
				<OutlinedInput
					value={busqueda}
					onChange={(e) => setBusqueda(e.target.value)}
					placeholder="Buscar pantalla"
					fullWidth
					inputProps={{ 'aria-label': 'Buscar pantalla' }}
					startAdornment={<InputAdornment position="start"><SearchIcon sx={{ fontSize: iconos.medio, color: colores.texto3 }} /></InputAdornment>}
					sx={estiloInput}
				/>
				<Box role="radiogroup" aria-label="Pantallas del catálogo" sx={{ mt: 1.5, maxHeight: 340, overflow: 'auto', border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta }}>
					{lista.length === 0 && <Typography sx={{ p: 2, fontSize: letra.cuerpo, color: colores.texto3 }}>Ninguna pantalla coincide.</Typography>}
					{lista.map((p) => {
						const e = ESTADO_PANTALLA[p.estado] ?? ESTADO_PANTALLA.sin_opcion
						return (
							<Box
								key={p.recurso}
								component="label"
								sx={{
									display: 'flex', alignItems: 'center', flexWrap: { xs: 'wrap', sm: 'nowrap' }, columnGap: 1.5, rowGap: 0.5, px: 1.5, py: 1, borderBottom: `1px solid ${colores.linea}`,
									cursor: p.se_puede_agregar ? 'pointer' : 'default',
									bgcolor: elegida === p.recurso ? colores.accionSuave : 'transparent',
								}}
							>
								<Radio checked={elegida === p.recurso} onChange={() => setElegida(p.recurso)} disabled={!p.se_puede_agregar} inputProps={{ 'aria-label': p.nombre }} size="small" />
								<IconoMenu nombre={p.icono} sx={{ color: colores.texto2 }} />
								<Box sx={{ minWidth: 0, flex: { xs: '1 1 calc(100% - 100px)', sm: 1 } }}>
									<Typography sx={{ fontSize: letra.cuerpo, color: p.se_puede_agregar ? colores.tinta : colores.texto2 }}>{p.nombre_actual ?? p.nombre}</Typography>
									<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{p.ruta}</Typography>
								</Box>
								<ChipEstado tipo={e.tipo}>{e.texto(p)}</ChipEstado>
							</Box>
						)
					})}
				</Box>
				{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
			</DialogContent>
			<Pie enviando={enviando} onCerrar={onCerrar} texto="Agregar al menú" deshabilitado={!elegida} onClick={() => enviar(() => onGuardar(elegida))} />
		</Dialog>
	)
}
DialogoAgregar.propTypes = {
	abierto: PropTypes.bool, seccion: PropTypes.object, pantallas: PropTypes.array.isRequired, onCerrar: PropTypes.func.isRequired, onGuardar: PropTypes.func.isRequired,
}

export const DialogoConfirmarMenu = ({ abierto, titulo, texto, confirmar, onCerrar, onConfirmar }) => {
	const { enviando, error, enviar } = useEnvio(abierto)
	return (
		<Dialog open={abierto} onClose={enviando ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="dialogo-confirmar-menu">
			<DialogTitle id="dialogo-confirmar-menu" sx={estiloTitulo}>{titulo}</DialogTitle>
			<DialogContent>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>{texto}</Typography>
				{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
			</DialogContent>
			<Pie enviando={enviando} onCerrar={onCerrar} texto={confirmar} onClick={() => enviar(onConfirmar)} />
		</Dialog>
	)
}
DialogoConfirmarMenu.propTypes = {
	abierto: PropTypes.bool, titulo: PropTypes.string, texto: PropTypes.string, confirmar: PropTypes.string, onCerrar: PropTypes.func.isRequired, onConfirmar: PropTypes.func.isRequired,
}
