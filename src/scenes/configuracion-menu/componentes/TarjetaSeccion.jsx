// S07-d: una sección del menú con sus opciones, tal como el editor las cambia. Subir/Bajar ordena; "Editar" abre las
// acciones de la sección o de la opción. Lo oculto se ve atenuado y con su explicación.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, IconButton, Menu, MenuItem, Tooltip, Typography } from '@mui/material'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import AddIcon from '@mui/icons-material/Add'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { estiloTarjeta } from '../../../components/piezas/estilos'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { IconoMenu } from './comunes'
import { CHIP_AVISO, textoRoles } from './utilidades'

const BotonesOrden = ({ etiqueta, indice, total, deshabilitado, onSubir, onBajar }) => (
	<Box sx={{ display: 'flex', flexShrink: 0 }}>
		<Tooltip title={`Subir ${etiqueta}`} disableInteractive>
			<span>
				<IconButton size="small" aria-label={`Subir ${etiqueta}`} disabled={deshabilitado || indice === 0} onClick={onSubir}>
					<ArrowUpwardIcon sx={{ fontSize: iconos.medio }} />
				</IconButton>
			</span>
		</Tooltip>
		<Tooltip title={`Bajar ${etiqueta}`} disableInteractive>
			<span>
				<IconButton size="small" aria-label={`Bajar ${etiqueta}`} disabled={deshabilitado || indice === total - 1} onClick={onBajar}>
					<ArrowDownwardIcon sx={{ fontSize: iconos.medio }} />
				</IconButton>
			</span>
		</Tooltip>
	</Box>
)
BotonesOrden.propTypes = {
	etiqueta: PropTypes.string, indice: PropTypes.number, total: PropTypes.number, deshabilitado: PropTypes.bool, onSubir: PropTypes.func, onBajar: PropTypes.func,
}

// Botón de texto "Editar ▾" con su lista de acciones.
const MenuAcciones = ({ etiqueta, acciones, deshabilitado }) => {
	const [ancla, setAncla] = useState(null)
	return (
		<>
			<Button
				size="small"
				variant="text"
				endIcon={<ExpandMoreIcon />}
				aria-label={etiqueta}
				aria-haspopup="menu"
				disabled={deshabilitado}
				onClick={(e) => setAncla(e.currentTarget)}
				sx={{ flexShrink: 0 }}
			>
				Editar
			</Button>
			<Menu anchorEl={ancla} open={Boolean(ancla)} onClose={() => setAncla(null)}>
				{acciones.map((a) => (
					<MenuItem
						key={a.texto}
						disabled={Boolean(a.motivo)}
						onClick={() => {
							setAncla(null)
							a.onClick()
						}}
					>
						<Box>
							<Typography sx={{ fontSize: letra.cuerpo }}>{a.texto}</Typography>
							{a.motivo && <Typography sx={{ fontSize: letra.nota, color: colores.texto3, whiteSpace: 'normal', maxWidth: 260 }}>{a.motivo}</Typography>}
						</Box>
					</MenuItem>
				))}
			</Menu>
		</>
	)
}
MenuAcciones.propTypes = { etiqueta: PropTypes.string, acciones: PropTypes.array.isRequired, deshabilitado: PropTypes.bool }

const Avisos = ({ avisos }) =>
	avisos.length ? (
		<Box sx={{ mt: 0.5 }}>
			<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
				{avisos.map((a) => (
					<ChipEstado key={a.tipo} tipo={CHIP_AVISO[a.tipo]?.tipo ?? 'neutro'}>{CHIP_AVISO[a.tipo]?.texto ?? a.tipo}</ChipEstado>
				))}
			</Box>
			{avisos.map((a) => (
				<Typography key={a.tipo} sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.25 }}>{a.texto}</Typography>
			))}
		</Box>
	) : null
Avisos.propTypes = { avisos: PropTypes.array.isRequired }

// En teléfono, el nombre ocupa su renglón y las acciones van debajo, a la derecha.
const RENGLON = { display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, justifyContent: 'flex-end', alignItems: 'flex-start', columnGap: 1, px: { xs: 1.5, md: 2 } }

const TarjetaSeccion = ({ seccion, indice, total, roles, puedeEditar, puedeCrear, ocupado, alSeccion, alOpcion }) => {
	const n = seccion.opciones.length
	const esEditor = (o) => o.recurso === 'menus'
	const tieneEditor = seccion.opciones.some((o) => o.activo && esEditor(o))
	return (
		<Box
			component="section"
			aria-label={`Sección ${seccion.nombre}`}
			sx={{ ...estiloTarjeta, mb: 2 }}
		>
			{/* Encabezado de la sección */}
			<Box sx={{ ...RENGLON, py: 1.25, bgcolor: colores.banda, borderBottom: `1px solid ${colores.linea}`, borderRadius: `${esquinas.tarjeta} ${esquinas.tarjeta} 0 0` }}>
				<IconoMenu nombre={seccion.icono} recurso={seccion.recurso} sx={{ color: colores.marino, mt: '6px' }} />
				<Box sx={{ minWidth: 0, flex: { xs: '1 1 calc(100% - 64px)', sm: 1 } }}>
					<Typography component="h2" sx={{ fontSize: letra.lectura, fontWeight: 600, color: seccion.activo ? colores.tinta : colores.texto2, lineHeight: '32px' }}>
						{seccion.nombre}
						<Typography component="span" sx={{ fontSize: letra.nota, fontWeight: 400, color: colores.texto3, ml: 1 }}>
							{n === 1 ? '1 opción' : `${n} opciones`}
						</Typography>
					</Typography>
					<Avisos avisos={seccion.avisos} />
				</Box>
				{puedeCrear && (
					<Button size="small" variant="text" startIcon={<AddIcon />} disabled={ocupado} onClick={() => alSeccion('agregar', seccion)} sx={{ flexShrink: 0 }}>
						Agregar opción
					</Button>
				)}
				{puedeEditar && (
					<>
						<MenuAcciones
							etiqueta={`Editar la sección ${seccion.nombre}`}
							deshabilitado={ocupado}
							acciones={[
								{ texto: 'Renombrar', onClick: () => alSeccion('renombrar', seccion) },
								{ texto: 'Cambiar ícono', onClick: () => alSeccion('icono', seccion) },
								seccion.activo
									? { texto: 'Ocultar la sección', onClick: () => alSeccion('ocultar', seccion), motivo: tieneEditor ? 'Aquí está el editor del menú: primero mueve la opción "Menú" a otra sección.' : null }
									: { texto: 'Mostrar la sección', onClick: () => alSeccion('mostrar', seccion) },
							]}
						/>
						<BotonesOrden etiqueta={`la sección ${seccion.nombre}`} indice={indice} total={total} deshabilitado={ocupado}
							onSubir={() => alSeccion('subir', seccion)} onBajar={() => alSeccion('bajar', seccion)} />
					</>
				)}
			</Box>

			{/* Opciones */}
			{n === 0 ? (
				<Typography sx={{ px: 2, py: 1.5, fontSize: letra.apoyo, color: colores.texto3 }}>
					Sin opciones. {puedeCrear ? 'Usa "Agregar opción" o mueve aquí una opción de otra sección.' : ''}
				</Typography>
			) : (
				<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
					{seccion.opciones.map((o, i) => (
						<Box
							component="li"
							key={o.id_sub_menu}
							sx={{ ...RENGLON, py: 1, borderTop: i ? `1px solid ${colores.linea}` : 'none' }}
						>
							<IconoMenu nombre={o.icono} sx={{ color: colores.texto2, mt: '6px', ml: 2 }} />
							<Box sx={{ minWidth: 0, flex: { xs: '1 1 calc(100% - 64px)', sm: 1 } }}>
								<Typography sx={{ fontSize: letra.cuerpo, color: o.activo && seccion.activo ? colores.tinta : colores.texto2, lineHeight: '32px' }}>
									{o.nombre}
									<Typography component="span" sx={{ fontSize: letra.nota, color: colores.texto3, ml: 1 }}>{o.ruta}</Typography>
								</Typography>
								<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>
									La ven: {textoRoles(o.roles_ver, roles, 3)}
								</Typography>
								<Avisos avisos={o.avisos} />
							</Box>
							{puedeEditar && (
								<>
									<MenuAcciones
										etiqueta={`Editar la opción ${o.nombre}`}
										deshabilitado={ocupado}
										acciones={[
											{ texto: 'Renombrar', onClick: () => alOpcion('renombrar', o, seccion) },
											{ texto: 'Cambiar ícono', onClick: () => alOpcion('icono', o, seccion) },
											{ texto: 'Mover a otra sección', onClick: () => alOpcion('mover', o, seccion) },
											o.activo
												? { texto: 'Ocultar del menú', onClick: () => alOpcion('ocultar', o, seccion), motivo: esEditor(o) ? 'Es el editor del menú: te quedarías sin forma de volver a él desde el menú.' : null }
												: {
													texto: 'Mostrar en el menú',
													onClick: () => alOpcion('mostrar', o, seccion),
													motivo: !o.catalogo || o.catalogo.redirige ? 'No apunta a una pantalla propia: no se puede volver a mostrar.' : null,
												},
										]}
									/>
									<BotonesOrden etiqueta={`la opción ${o.nombre}`} indice={i} total={n} deshabilitado={ocupado}
										onSubir={() => alOpcion('subir', o, seccion)} onBajar={() => alOpcion('bajar', o, seccion)} />
								</>
							)}
						</Box>
					))}
				</Box>
			)}
		</Box>
	)
}

TarjetaSeccion.propTypes = {
	seccion: PropTypes.object.isRequired,
	indice: PropTypes.number.isRequired,
	total: PropTypes.number.isRequired,
	roles: PropTypes.array.isRequired,
	puedeEditar: PropTypes.bool,
	puedeCrear: PropTypes.bool,
	ocupado: PropTypes.bool,
	alSeccion: PropTypes.func.isRequired,
	alOpcion: PropTypes.func.isRequired,
}

export default TarjetaSeccion
