// S02-H2.1 / S13-2b: buscador global (Ctrl+K / ⌘K). Pantallas del menú de la persona (con las recientes) y, con permiso, cuentas de la plaza y
// el servicio elegidos arriba. Plan: docs/sprints/S13-tema-y-barra-lateral-plan.md, 4.2.
// S21-c: además, "Ayuda": cómo se hace algo en las pantallas que tienen ayuda. Va arriba si parece pregunta.
// Teclado: el foco se queda en el campo; ↑ ↓ eligen el renglón, ← → a dónde ir con una cuenta, Enter abre y Esc cierra.
import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useSelector } from 'react-redux'
import { useLocation, useNavigate } from 'react-router-dom'
import { Box, Button, ButtonBase, Dialog, IconButton, InputBase, Skeleton, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import CloseIcon from '@mui/icons-material/Close'
import HelpOutlineIcon from '@mui/icons-material/HelpOutline'
import useContexto from '../../hooks/useContexto'
import useMisPermisos from '../../hooks/useMisPermisos'
import IconoMenu from './IconoMenu'
import useBuscarCuentas from './useBuscarCuentas'
import { abrirAyuda } from '../../ayuda/pedir'
import useBuscarAyuda from '../../ayuda/useBuscarAyuda'
import { DESTINOS, EVENTO_ABRIR, MINIMO_CUENTA, agruparPantallas, pantallasRecientes, recordarPantalla, rutaDeCuenta } from './buscador'
import { colores, esquinas, fuentes, iconos, letra, sombras } from '../../tema/nombres'

const esMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const ID_LISTA = 'buscador-lista'
const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`
const SIN_AYUDA = 'No hay ayuda sobre eso todavía.'

const estiloTecla = {
	fontFamily: fuentes.mono, fontSize: letra.chica, px: 0.75, py: 0.25, borderRadius: esquinas.control,
	border: `1px solid ${colores.linea}`, backgroundColor: colores.banda, color: colores.texto2,
}
const estiloRenglon = (activo) => ({
	borderRadius: esquinas.control, px: 1.5, cursor: 'pointer', backgroundColor: activo ? colores.seleccion : 'transparent', scrollMarginBlock: '36px',
})

const Encabezado = ({ children }) => (
	<Typography component="div" role="presentation" sx={{ px: 1.5, pt: 1.5, pb: 0.5, fontSize: letra.nota, fontWeight: 500, color: colores.texto3 }}>{children}</Typography>
)
Encabezado.propTypes = { children: PropTypes.node }

const Aviso = ({ children, accion }) => (
	<Box sx={{ px: 1.5, py: 1, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', fontSize: letra.apoyo, color: colores.texto2 }}>
		<span>{children}</span>
		{accion}
	</Box>
)
Aviso.propTypes = { children: PropTypes.node, accion: PropTypes.node }

const BuscadorPantallas = ({ pantallas }) => {
	const navigate = useNavigate()
	const location = useLocation()
	const idUsuario = useSelector((state) => state.user.user_id)
	const { plaza, servicio } = useContexto()
	const { puede, tiene } = useMisPermisos()
	const [abierto, setAbierto] = useState(false)
	const [texto, setTexto] = useState('')
	const [elegido, setElegido] = useState({ clave: null, destino: 0 })
	const lista = useRef(null)
	const conRaton = useRef(false) // el ratón quieto no roba la selección cuando la lista se mueve con el teclado

	const buscaCuentas = Boolean(plaza && servicio) && DESTINOS.some((d) => puede(...d.permiso))
	const lugar = [plaza?.nombre_plaza, servicio?.nombre_servicio].filter(Boolean).join(' · ')
	const cuentas = useBuscarCuentas({ texto, idPlaza: plaza?.id_plaza, idServicio: servicio?.id_servicio, activo: abierto && buscaCuentas })
	const destinos = DESTINOS.filter((d) => cuentas.destinos.includes(d.clave))
	const ayuda = useBuscarAyuda(texto, abierto, tiene)

	useEffect(() => {
		const alPresionar = (e) => {
			if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
				e.preventDefault()
				setAbierto(true)
			}
		}
		const abrir = () => setAbierto(true)
		window.addEventListener('keydown', alPresionar)
		window.addEventListener(EVENTO_ABRIR, abrir)
		return () => { window.removeEventListener('keydown', alPresionar); window.removeEventListener(EVENTO_ABRIR, abrir) }
	}, [])

	// Recientes: cada pantalla del menú que se abre, por el camino que sea.
	useEffect(() => recordarPantalla(idUsuario, pantallas, location.pathname), [idUsuario, pantallas, location.pathname])

	const secciones = useMemo(() => {
		if (!abierto) return []
		const grupos = agruparPantallas(pantallas, texto).map((g) => ({ ...g, clave: `g:${g.nombre}` }))
		if (texto.trim()) return grupos
		const recientes = pantallasRecientes(idUsuario, pantallas, location.pathname)
		return recientes.length ? [{ clave: 'recientes', nombre: 'Recientes', recientes: true, items: recientes }, ...grupos] : grupos
	}, [abierto, pantallas, texto, idUsuario, location.pathname])

	// Renglones en el orden en que se ven: es lo que recorren ↑ y ↓.
	const renglones = useMemo(() => {
		const deAyuda = ayuda.resultados.map((a) => ({ clave: `a:${a.modulo}:${a.tarea}`, ayuda: a }))
		const resto = [
			...secciones.flatMap((s) => s.items.map((p) => ({ clave: `${s.clave}|${p.id}|${p.ruta}`, pantalla: p }))),
			...cuentas.cuentas.map((c) => ({ clave: `c:${c.cuenta}`, cuenta: c.cuenta })),
		]
		return ayuda.pregunta ? [...deAyuda, ...resto] : [...resto, ...deAyuda]
	}, [secciones, cuentas.cuentas, ayuda.resultados, ayuda.pregunta])
	const indice = Math.max(0, renglones.findIndex((r) => r.clave === elegido.clave))
	const actual = renglones[indice] ?? null
	const destino = Math.min(elegido.destino, Math.max(0, destinos.length - 1))
	const numeroDe = new Map(renglones.map((r, i) => [r.clave, i]))
	const idDe = (i, d) => `buscador-${i}${d === undefined ? '' : `-${d}`}`
	const idActivo = actual && (actual.cuenta ? idDe(indice, destino) : idDe(indice))

	// Lo elegido siempre a la vista al moverse con el teclado.
	useEffect(() => {
		if (abierto && !conRaton.current && idActivo) document.getElementById(idActivo)?.closest('[data-renglon]')?.scrollIntoView({ block: 'nearest' })
	}, [abierto, idActivo])

	const cerrar = () => {
		setAbierto(false)
		setTexto('')
		setElegido({ clave: null, destino: 0 })
	}
	const escribir = (valor) => {
		conRaton.current = false
		setTexto(valor)
		setElegido({ clave: null, destino: 0 })
		if (lista.current) lista.current.scrollTop = 0
	}
	// Ir a una pantalla es como ir por el menú; abrir una cuenta recuerda de dónde vienes ("‹ Volver a…").
	const irA = (ruta, opciones) => {
		cerrar()
		navigate(ruta, opciones)
	}
	const abrirCuenta = (cuenta, clave) => irA(rutaDeCuenta(clave, {
		cuenta, idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, procesos: (servicio.procesos ?? []).map((p) => p.id_proceso),
		periodo: cuentas.periodo, abierta: location.pathname === '/pagos-validos-beta' ? location.search : null,
	}))
	const abrirRenglon = (r, d = destino) => {
		if (r.pantalla) irA(r.pantalla.ruta, { state: { desdeMenu: true } })
		else if (r.ayuda) {
			cerrar()
			abrirAyuda(r.ayuda.modulo, r.ayuda.tarea)
		}
		else if (destinos[d]) abrirCuenta(r.cuenta, destinos[d].clave)
	}

	const alTeclear = (e) => {
		if (e.nativeEvent.isComposing) return
		const mover = (i, d = destino) => {
			e.preventDefault()
			conRaton.current = false
			setElegido({ clave: renglones[i].clave, destino: d })
		}
		if (e.key === 'ArrowDown' && renglones.length) mover((indice + 1) % renglones.length)
		else if (e.key === 'ArrowUp' && renglones.length) mover((indice - 1 + renglones.length) % renglones.length)
		else if (e.key === 'ArrowRight' && actual?.cuenta && destino < destinos.length - 1 && e.target.selectionStart === texto.length) mover(indice, destino + 1)
		else if (e.key === 'ArrowLeft' && actual?.cuenta && destino > 0) mover(indice, destino - 1)
		else if (e.key === 'Enter' && actual) {
			e.preventDefault()
			abrirRenglon(actual)
		}
	}
	const alPasar = (clave, d) => () => {
		if (conRaton.current && (elegido.clave !== clave || (d !== undefined && elegido.destino !== d))) setElegido({ clave, destino: d ?? elegido.destino })
	}

	const hayPantallas = secciones.length > 0
	const nada = !hayPantallas && cuentas.estado === 'nada' && !ayuda.resultados.length && !ayuda.pregunta
	const etiqueta = buscaCuentas ? 'Buscar pantalla o cuenta' : 'Buscar pantalla'
	const nPantallas = secciones.filter((s) => !s.recientes).reduce((n, s) => n + s.items.length, 0)
	const resumen = !abierto || !texto.trim() ? '' : [
		cuantas(nPantallas, 'pantalla', 'pantallas'),
		{ cargando: 'buscando cuentas', listo: cuantas(cuentas.cuentas.length, 'cuenta', 'cuentas'), error: cuentas.mensaje, no_disponible: cuentas.mensaje, corto: `escribe al menos ${MINIMO_CUENTA} caracteres para buscar cuentas` }[cuentas.estado],
		ayuda.resultados.length ? cuantas(ayuda.resultados.length, 'tema de ayuda', 'temas de ayuda') : ayuda.sinRespuesta && SIN_AYUDA,
	].filter(Boolean).join(', ')

	const grupoAyuda = (ayuda.resultados.length > 0 || ayuda.sinRespuesta) && (
		<Box role="group" aria-label="Ayuda">
			<Encabezado>Ayuda</Encabezado>
			{ayuda.sinRespuesta && <Aviso>{SIN_AYUDA}</Aviso>}
			{ayuda.resultados.map((a) => {
				const clave = `a:${a.modulo}:${a.tarea}`
				const i = numeroDe.get(clave)
				const activo = i === indice
				return (
					<Box
						key={clave}
						id={idDe(i)}
						data-renglon
						role="option"
						aria-selected={activo}
						onMouseMove={alPasar(clave)}
						onClick={() => abrirRenglon(renglones[i])}
						sx={{ ...estiloRenglon(activo), minHeight: 36, py: 0.5, display: 'flex', alignItems: 'center', gap: 1.25, color: activo ? colores.tinta : colores.texto2 }}
					>
						<HelpOutlineIcon sx={{ fontSize: iconos.normal }} />
						<Typography component="span" sx={{ fontSize: letra.cuerpo, color: colores.tinta, minWidth: 0 }}>{a.titulo}</Typography>
						<Typography component="span" noWrap sx={{ fontSize: letra.nota, color: colores.texto3, ml: 'auto', pl: 1 }}>{a.nombre}</Typography>
					</Box>
				)
			})}
		</Box>
	)

	return (
		<>
			<ButtonBase
				onClick={() => setAbierto(true)}
				aria-label={etiqueta}
				aria-haspopup="dialog"
				aria-keyshortcuts="Control+K Meta+K"
				sx={{
					height: 36,
					px: { xs: 0, md: 1.5 },
					gap: 1,
					borderRadius: esquinas.control,
					border: `1px solid ${colores.linea}`,
					color: colores.texto3,
					fontSize: letra.cuerpo,
					minWidth: { xs: 36, md: 240 },
					justifyContent: { xs: 'center', md: 'flex-start' },
					'&:hover': { backgroundColor: colores.banda },
				}}
			>
				<SearchIcon sx={{ fontSize: iconos.medio }} />
				<Box component="span" sx={{ display: { xs: 'none', md: 'inline' }, flex: 1, textAlign: 'left' }}>{etiqueta}…</Box>
				<Box component="kbd" sx={{ ...estiloTecla, display: { xs: 'none', md: 'inline' } }}>{esMac ? '⌘K' : 'Ctrl K'}</Box>
			</ButtonBase>

			<Dialog
				open={abierto}
				onClose={cerrar}
				fullWidth
				maxWidth={false}
				aria-label={etiqueta}
				PaperProps={{
					sx: {
						alignSelf: 'flex-start', width: '100%', maxWidth: 640, mx: { xs: 1, sm: 4 }, my: 0, mt: { xs: 1, sm: '10vh' },
						maxHeight: { xs: 'calc(100% - 16px)', sm: '76vh' }, boxShadow: sombras.buscador, display: 'flex', flexDirection: 'column', overflow: 'hidden',
					},
				}}
			>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 2, pr: 1, height: 52, flexShrink: 0, borderBottom: `1px solid ${colores.linea}` }}>
					<SearchIcon sx={{ fontSize: iconos.normal, color: colores.texto3 }} />
					<InputBase
						autoFocus
						fullWidth
						placeholder={`${etiqueta}…`}
						value={texto}
						onChange={(e) => escribir(e.target.value)}
						onKeyDown={alTeclear}
						inputProps={{
							role: 'combobox', 'aria-label': etiqueta, 'aria-expanded': renglones.length > 0, 'aria-controls': ID_LISTA, 'aria-autocomplete': 'list',
							'aria-activedescendant': idActivo || undefined, autoComplete: 'off', spellCheck: false, maxLength: 60, enterKeyHint: 'go',
						}}
						sx={{ fontSize: { xs: letra.destacado, sm: letra.lectura }, color: colores.tinta }}
					/>
					<IconButton onClick={cerrar} aria-label="Cerrar búsqueda" size="small" sx={{ color: colores.texto2 }}><CloseIcon sx={{ fontSize: iconos.normal }} /></IconButton>
				</Box>

				<Box
					id={ID_LISTA}
					ref={lista}
					role="listbox"
					aria-label="Resultados"
					onMouseMove={() => { conRaton.current = true }}
					sx={{ flex: '0 1 auto', minHeight: 0, overflowY: 'auto', px: 1, pb: 1 }}
				>
					{nada && (
						<Typography sx={{ p: 3, fontSize: letra.cuerpo, color: colores.texto2, textAlign: 'center' }}>
							{pantallas.length === 0 ? 'No tienes pantallas asignadas.' : 'Ninguna pantalla coincide con la búsqueda.'}
							{buscaCuentas && pantallas.length > 0 && ' Para buscar una cuenta, escribe su número desde el inicio.'}
						</Typography>
					)}

					{ayuda.pregunta && grupoAyuda}

					{secciones.map((s) => (
						<Box key={s.clave} role="group" aria-label={s.nombre}>
							<Encabezado>{s.nombre}</Encabezado>
							{s.items.map((p) => {
								const clave = `${s.clave}|${p.id}|${p.ruta}`
								const i = numeroDe.get(clave)
								const activo = i === indice
								return (
									<Box
										key={clave}
										id={idDe(i)}
										data-renglon
										role="option"
										aria-selected={activo}
										onMouseMove={alPasar(clave)}
										onClick={() => abrirRenglon(renglones[i])}
										sx={{ ...estiloRenglon(activo), minHeight: 36, display: 'flex', alignItems: 'center', gap: 1.25, color: activo ? colores.tinta : colores.texto2 }}
									>
										<IconoMenu nombre={p.icono} />
										<Typography component="span" noWrap sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>{p.nombre}</Typography>
										{s.recientes && <Typography component="span" noWrap sx={{ fontSize: letra.nota, color: colores.texto3, ml: 'auto', pl: 1 }}>{p.grupo}</Typography>}
									</Box>
								)
							})}
						</Box>
					))}

					{cuentas.estado !== 'nada' && <Encabezado>Cuentas en {lugar}</Encabezado>}
					{cuentas.estado === 'corto' && <Aviso>Escribe al menos {MINIMO_CUENTA} caracteres del inicio de la cuenta.</Aviso>}
					{cuentas.cuentas.map((c) => {
						const clave = `c:${c.cuenta}`
						const i = numeroDe.get(clave)
						const activo = i === indice
						return (
							<Box
								key={clave}
								data-renglon
								role="group"
								aria-label={`Cuenta ${c.cuenta}, ${c.direccion ?? 'sin dirección'}`}
								onMouseMove={alPasar(clave)}
								onClick={() => abrirRenglon(renglones[i], 0)}
								sx={{ ...estiloRenglon(activo), py: 1, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'stretch', sm: 'center' }, gap: { xs: 0.75, sm: 1.5 } }}
							>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<Typography noWrap sx={{ fontFamily: fuentes.mono, fontSize: letra.apoyo, color: colores.tinta }}>{c.cuenta}</Typography>
									<Typography title={c.direccion ?? undefined} sx={{ fontSize: letra.nota, color: colores.texto2, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden', overflowWrap: 'anywhere' }}>
										{c.direccion ?? 'Sin dirección en el padrón'}
									</Typography>
								</Box>
								<Box sx={{ display: 'flex', gap: 0.75, flexShrink: 0, flexWrap: 'wrap' }}>
									{destinos.map((d, n) => {
										const este = activo && n === destino
										return (
											<Box
												key={d.clave}
												id={idDe(i, n)}
												role="option"
												aria-selected={este}
												aria-label={`${d.texto} de la cuenta ${c.cuenta}`}
												onMouseMove={(e) => { e.stopPropagation(); conRaton.current = true; alPasar(clave, n)() }}
												onClick={(e) => { e.stopPropagation(); abrirCuenta(c.cuenta, d.clave) }}
												sx={{
													display: 'inline-flex', alignItems: 'center', minHeight: 28, '@media (pointer: coarse)': { minHeight: 36 }, px: 1.25, borderRadius: esquinas.control, whiteSpace: 'nowrap', fontSize: letra.nota, fontWeight: 500,
													border: `1px solid ${este ? colores.accionRelleno : colores.borde}`, backgroundColor: este ? colores.accionRelleno : colores.tarjeta, color: este ? colores.sobreAccion : colores.tinta,
												}}
											>
												{d.texto}
											</Box>
										)
									})}
								</Box>
							</Box>
						)
					})}
					{cuentas.estado === 'cargando' && cuentas.cuentas.length === 0 && (
						<Box role="presentation" aria-hidden sx={{ px: 1.5, py: 1 }}>
							{[0, 1, 2].map((n) => (
								<Box key={n} sx={{ py: 0.75 }}><Skeleton width={120} /><Skeleton width="70%" /></Box>
							))}
						</Box>
					)}
					{cuentas.estado === 'listo' && cuentas.cuentas.length === 0 && <Aviso>Ninguna cuenta de {lugar} empieza con “{texto.trim()}”.</Aviso>}
					{cuentas.estado === 'listo' && cuentas.hayMas && <Aviso>Hay más cuentas que empiezan así. Escribe más caracteres para encontrar la tuya.</Aviso>}
					{cuentas.estado === 'no_disponible' && <Aviso>{cuentas.mensaje}</Aviso>}
					{cuentas.estado === 'error' && <Aviso accion={<Button size="small" variant="outlined" onClick={cuentas.reintentar}>Reintentar</Button>}>{cuentas.mensaje}</Aviso>}
					{!ayuda.pregunta && grupoAyuda}
				</Box>

				<Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 2, px: 2, py: 1, flexShrink: 0, borderTop: `1px solid ${colores.linea}`, fontSize: letra.nota, color: colores.texto2 }}>
					<span><Box component="kbd" sx={estiloTecla}>↑ ↓</Box> elegir</span>
					{cuentas.cuentas.length > 0 && destinos.length > 1 && <span><Box component="kbd" sx={estiloTecla}>← →</Box> a dónde ir</span>}
					<span><Box component="kbd" sx={estiloTecla}>Enter</Box> abrir</span>
					<span><Box component="kbd" sx={estiloTecla}>Esc</Box> cerrar</span>
				</Box>
				<Box role="status" aria-live="polite" sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)' }}>{resumen}</Box>
			</Dialog>
		</>
	)
}

BuscadorPantallas.propTypes = { pantallas: PropTypes.array.isRequired }

export default BuscadorPantallas
