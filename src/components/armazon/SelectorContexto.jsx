// S02-H2.1: selector de contexto Plaza › Servicio › Proceso (docs/DESIGN.md › Barra lateral y Barra superior).
// S13-2b: el mismo selector en varios lugares; solo cambia el botón que lo abre (`variante`). Sin ella se ve y funciona como
// siempre: así lo usan Dispositivos, Seguimiento y SOS dentro de su pantalla.
// Opciones: lo asignado al usuario (user.place_service_process). La elección se guarda en Redux (persistente).
// Las pantallas viejas todavía no lo usan; las rehechas lo leen con useContexto().
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, List, ListItemButton, Popover, Tooltip, Typography } from '@mui/material'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import PropTypes from 'prop-types'
import { setContexto } from '../../features/contexto/contextoSlice'
import { avisoPendiente } from '../../hooks/useAlCambiarPlaza'
import useContexto from '../../hooks/useContexto'
import useMisPermisos from '../../hooks/useMisPermisos'
import { colores, esquinas, iconos, letra, medidas, sombras } from '../../tema/nombres'

const recorte = { maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }

const Columna = ({ titulo, opciones, idSeleccionado, campoId, campoNombre, onElegir, vacio }) => (
	<Box sx={{ minWidth: 200, flex: 1, borderRight: { sm: `1px solid ${colores.linea}` }, '&:last-of-type': { borderRight: 'none' } }}>
		<Typography sx={{ px: 2, pt: 1.5, pb: 1, fontSize: letra.chicaMas, letterSpacing: '0.06em', textTransform: 'uppercase', color: colores.texto3 }}>
			{titulo}
		</Typography>
		{opciones.length === 0 ? (
			<Typography sx={{ px: 2, pb: 2, fontSize: letra.apoyo, color: colores.texto2 }}>{vacio}</Typography>
		) : (
			<List dense disablePadding sx={{ maxHeight: 320, overflowY: 'auto', pb: 1 }}>
				{opciones.map((op) => {
					const elegido = op[campoId] === idSeleccionado
					return (
						<ListItemButton
							key={op[campoId]}
							selected={elegido}
							onClick={() => onElegir(op)}
							sx={{
								mx: 1,
								borderRadius: esquinas.control,
								fontSize: letra.cuerpo,
								color: elegido ? colores.tinta : colores.texto2,
								'&.Mui-selected, &.Mui-selected:hover': { backgroundColor: colores.seleccion },
							}}
						>
							{op[campoNombre]}
						</ListItemButton>
					)
				})}
			</List>
		)}
	</Box>
)
Columna.propTypes = {
	titulo: PropTypes.string.isRequired,
	opciones: PropTypes.array.isRequired,
	idSeleccionado: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
	campoId: PropTypes.string.isRequired,
	campoNombre: PropTypes.string.isRequired,
	onElegir: PropTypes.func.isRequired,
	vacio: PropTypes.string.isRequired,
}

const SelectorContexto = ({ soloPlaza = false, sinProceso = false, variante = 'campo' }) => {
	const dispatch = useDispatch()
	const asignado = useSelector((state) => state.user.place_service_process)
	const { plaza, servicio, proceso } = useContexto()
	const { alcance, cargando, error } = useMisPermisos()
	const [ancla, setAncla] = useState(null)
	const [porConfirmar, setPorConfirmar] = useState(null) // { aviso, contexto }: el cambio espera a que la persona lo confirme

	const todasLasPlazas = Array.isArray(asignado) ? asignado : []
	const plazas = soloPlaza ? todasLasPlazas.filter((p) => alcance.some((a) => Number(a.id_plaza) === Number(p.id_plaza))) : todasLasPlazas
	const plazaVisible = plazas.find((p) => Number(p.id_plaza) === Number(plaza?.id_plaza))
	const servicios = plaza?.servicios || []
	const procesos = servicio?.procesos || []

	// Cambiar de plaza o servicio cierra lo abierto: si la pantalla tiene algo sin terminar, primero se pregunta.
	const cambiar = (contexto) => {
		const otra = contexto.id_plaza !== plaza?.id_plaza || contexto.id_servicio !== servicio?.id_servicio
		const aviso = otra ? avisoPendiente() : null
		if (!aviso) return dispatch(setContexto(contexto))
		setAncla(null)
		return setPorConfirmar({ aviso, contexto })
	}
	const elegirPlaza = (p) => {
		const s = p.servicios?.[0]
		cambiar({ id_plaza: p.id_plaza, id_servicio: s?.id_servicio ?? null, id_proceso: s?.procesos?.[0]?.id_proceso ?? null })
		if (soloPlaza) setAncla(null)
	}
	const elegirServicio = (s) => cambiar({ id_plaza: plaza?.id_plaza, id_servicio: s.id_servicio, id_proceso: s.procesos?.[0]?.id_proceso ?? null })
	const elegirProceso = (p) => {
		dispatch(setContexto({ id_plaza: plaza?.id_plaza, id_servicio: servicio?.id_servicio, id_proceso: p.id_proceso }))
		setAncla(null)
	}

	const sinAsignacion = plazas.length === 0
	const partes = soloPlaza
		? [cargando ? 'Cargando plazas…' : error ? 'No se pudieron cargar las plazas' : sinAsignacion ? 'Sin plazas asignadas' : plazaVisible?.nombre_plaza || 'Selecciona una plaza']
		: sinAsignacion ? ['Sin plazas asignadas'] : [plaza?.nombre_plaza, servicio?.nombre_servicio, sinProceso ? null : proceso?.nombre_proceso].filter(Boolean)

	const accion = soloPlaza ? 'Cambiar plaza de seguimiento' : sinProceso ? 'Cambiar plaza y servicio' : 'Cambiar plaza, servicio y proceso'
	const enBarra = variante === 'barra'
	const compacta = variante === 'compacta'
	const propsBoton = {
		onClick: (e) => setAncla(e.currentTarget),
		disabled: sinAsignacion || (soloPlaza && (cargando || error)),
		'aria-haspopup': 'dialog',
		// En el menú y en la barra, el nombre del botón dice también con qué se está trabajando.
		'aria-label': variante === 'campo' ? accion : `${partes.join(', ')}. ${accion}`,
	}

	return (
		<>
			{variante === 'lateral' ? (
				<ButtonBase
					{...propsBoton}
					title={partes.join(' · ')}
					sx={{
						width: '100%',
						height: medidas.selectorLateral,
						px: 1,
						gap: 1.25,
						justifyContent: 'flex-start',
						borderRadius: esquinas.control,
						border: `1px solid ${ancla ? colores.accion : colores.linea}`,
						bgcolor: colores.tarjeta,
						color: colores.tinta,
						textAlign: 'left',
						'&:hover': { borderColor: colores.borde },
						'&.Mui-focusVisible': { outline: `2px solid ${colores.accion}`, outlineOffset: -2 },
						'&.Mui-disabled': { color: colores.texto2 },
					}}
				>
					<PlaceOutlinedIcon sx={{ fontSize: iconos.normal, color: colores.accion }} />
					<Box component="span" sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', lineHeight: 1.35 }}>
						{partes.map((texto, i) => (
							<Box component="span" key={`${i}-${texto}`} sx={{ ...recorte, fontSize: i === 0 ? letra.cuerpo : letra.nota, fontWeight: i === 0 ? 500 : 400, color: i === 0 ? 'inherit' : colores.texto2 }}>{texto}</Box>
						))}
					</Box>
					{!sinAsignacion && <UnfoldMoreIcon sx={{ fontSize: iconos.chico, color: colores.texto3 }} />}
				</ButtonBase>
			) : compacta ? (
				<Tooltip title={ancla ? '' : partes.join(' · ')} placement="right">
					{/* Sin plazas no se apaga: un botón apagado no muestra su ayuda. */}
					<ButtonBase
						{...propsBoton}
						disabled={false}
						sx={{
							width: 40,
							height: 36,
							borderRadius: esquinas.control,
							border: `1px solid ${ancla ? colores.accion : colores.linea}`,
							bgcolor: colores.tarjeta,
							color: colores.accion,
							'&:hover': { borderColor: colores.borde },
							'&.Mui-focusVisible': { outline: `2px solid ${colores.accion}`, outlineOffset: -2 },
						}}
					>
						<PlaceOutlinedIcon sx={{ fontSize: iconos.normal }} />
					</ButtonBase>
				</Tooltip>
			) : (
			<ButtonBase
				{...propsBoton}
				title={partes.join(enBarra ? ' · ' : ' › ')}
				sx={{
					height: 36,
					px: 1.5,
					gap: 0.5,
					maxWidth: '100%',
					minWidth: 0,
					borderRadius: esquinas.control,
					border: `1px solid ${enBarra ? 'transparent' : colores.linea}`,
					...(enBarra && { ml: -1.5 }), // sin marco: el texto queda alineado con el borde de la barra
					color: colores.tinta,
					fontSize: letra.cuerpo,
					'&:hover': { backgroundColor: colores.banda },
					'&.Mui-disabled': { color: colores.texto2 },
				}}
			>
				{/* Teléfono: plaza arriba y proceso · servicio abajo (el proceso primero: es lo que más cambia), para que siempre se vea con qué se está trabajando. */}
				{partes.length > 1 && (
					<Box component="span" sx={{ display: { xs: 'flex', sm: 'none' }, flexDirection: 'column', alignItems: 'flex-start', minWidth: 0, lineHeight: 1.2 }}>
						<Box component="span" sx={{ fontSize: letra.apoyo, fontWeight: 500, maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{partes[0]}</Box>
						<Box component="span" sx={{ fontSize: letra.chica, color: colores.texto2, maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{partes.slice(1).reverse().join(' · ')}</Box>
					</Box>
				)}
				<Box component="span" sx={{ display: { xs: partes.length > 1 ? 'none' : 'flex', sm: 'flex' }, alignItems: 'center', minWidth: 0, overflow: 'hidden' }}>
					{partes.map((texto, i) => (
						<Box
							component="span"
							key={`${i}-${texto}`}
							sx={{ display: 'flex', alignItems: 'center', minWidth: 0, flexShrink: i === 0 ? 0 : 1, maxWidth: i === 0 ? 180 : 'none' }}
						>
							{i > 0 && (enBarra ? <Box component="span" sx={{ color: colores.texto3, mx: 0.75 }}>·</Box> : <ChevronRightIcon sx={{ fontSize: iconos.chico, color: colores.texto3, mx: 0.25 }} />)}
							<Box component="span" sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: i === 0 ? 500 : 400 }}>
								{texto}
							</Box>
						</Box>
					))}
				</Box>
				{!sinAsignacion && <UnfoldMoreIcon sx={{ fontSize: iconos.chico, color: colores.texto3, ml: 0.5 }} />}
			</ButtonBase>
			)}

			<Popover
				open={Boolean(ancla)}
				anchorEl={ancla}
				onClose={() => setAncla(null)}
				anchorOrigin={compacta ? { vertical: 'top', horizontal: 'right' } : { vertical: 'bottom', horizontal: 'left' }}
				transformOrigin={{ vertical: 'top', horizontal: 'left' }}
				slotProps={{ paper: { sx: { ...(compacta ? { ml: 1 } : { mt: 0.5 }), border: `1px solid ${colores.linea}`, boxShadow: sombras.menu, maxWidth: 'calc(100vw - 32px)' } } }}
			>
				<Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' } }}>
					<Columna titulo="Plaza" opciones={plazas} idSeleccionado={plazaVisible?.id_plaza} campoId="id_plaza" campoNombre="nombre_plaza" onElegir={elegirPlaza} vacio="Sin plazas" />
					{!soloPlaza && <Columna titulo="Servicio" opciones={servicios} idSeleccionado={servicio?.id_servicio} campoId="id_servicio" campoNombre="nombre_servicio" onElegir={elegirServicio} vacio="Sin servicios" />}
					{!soloPlaza && !sinProceso && <Columna titulo="Proceso" opciones={procesos} idSeleccionado={proceso?.id_proceso} campoId="id_proceso" campoNombre="nombre_proceso" onElegir={elegirProceso} vacio="Sin procesos" />}
				</Box>
			</Popover>

			{porConfirmar && (
				<Dialog open onClose={() => setPorConfirmar(null)} maxWidth="xs" fullWidth aria-labelledby="titulo-cambiar-plaza">
					<DialogTitle id="titulo-cambiar-plaza">¿Cambiar de plaza o servicio?</DialogTitle>
					<DialogContent><Typography sx={{ color: colores.texto2 }}>{porConfirmar.aviso.texto}</Typography></DialogContent>
					<DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
						<Button variant="outlined" onClick={() => setPorConfirmar(null)}>Seguir aquí</Button>
						<Button variant="contained" onClick={() => { dispatch(setContexto(porConfirmar.contexto)); setPorConfirmar(null) }}>{porConfirmar.aviso.accion}</Button>
					</DialogActions>
				</Dialog>
			)}
		</>
	)
}

// sinProceso: pantallas que trabajan con todo el servicio y tienen su propio filtro de proceso (tablero de Gerente).
// variante: 'campo' (dentro de una pantalla), 'barra' (texto de la barra superior), 'lateral' y 'compacta' (menú lateral).
SelectorContexto.propTypes = { soloPlaza: PropTypes.bool, sinProceso: PropTypes.bool, variante: PropTypes.oneOf(['campo', 'barra', 'lateral', 'compacta']) }

export default SelectorContexto
