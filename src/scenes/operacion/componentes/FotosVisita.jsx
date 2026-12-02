// S05-H5.3: fotos de una visita en la línea de tiempo: miniaturas con su tipo y su origen (campo / subida desde la web /
// agregada desde Operación), menú para pedir un cambio (con permiso), fotos ocultas y los cambios pedidos con su estado.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, ButtonBase, IconButton, Menu, MenuItem, Tooltip, Typography } from '@mui/material'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import { colores } from '../../../tema/seroTheme'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { ESTADO_AJUSTE, origenFoto, textoAjuste } from './ajustesFotos'
import { etiquetaFoto, hora } from './utilidades'

const esFachada = (tipo) => String(tipo ?? '').toLowerCase().includes('fachada')

const FotosVisita = ({ visita, puede, onVerFoto, onAjustar, onResolver }) => {
	const [menu, setMenu] = useState(null) // { ancla, foto }
	const visibles = visita.fotos.filter((f) => !f.oculta)
	const ocultas = visita.fotos.filter((f) => f.oculta)
	const ajustes = visita.ajustes ?? []
	const pendientePara = (f) => ajustes.some((a) => a.estado === 'pendiente' && a.foto === f.id)
	const puedeCambiar = puede && (puede.editar || puede.ocultar)
	const sinFotoQueFalta = visita.sin_fachada || visita.sin_evidencia
	const parar = (e) => e.stopPropagation()

	const pedir = (accion, foto, extra = {}) => {
		setMenu(null)
		onAjustar({ accion, visita, foto, ...extra })
	}

	return (
		<Box onClick={parar} sx={{ cursor: 'default' }}>
			{(visibles.length > 0 || (puede?.agregar && sinFotoQueFalta)) && (
				<Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
					{visibles.map((f) => (
						<Box key={f.id} sx={{ position: 'relative' }}>
							<Tooltip title={`${etiquetaFoto(f.tipo)} · ${hora(f.hora)} · ${origenFoto(f)}${f.tipo_cambiado ? ` · antes ${etiquetaFoto(f.tipo_original).toLowerCase()}` : ''}`}>
								<ButtonBase
									onClick={() => onVerFoto(visita, visibles.indexOf(f), visibles)}
									aria-label={`Ver ${etiquetaFoto(f.tipo).toLowerCase()} de la cuenta ${visita.cuenta}${f.subida_web ? ', subida desde la web' : ''}`}
									sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', width: 72, borderRadius: '4px', overflow: 'hidden', border: `1px solid ${f.subida_web ? colores.marino : colores.linea}`, bgcolor: colores.blanco }}
								>
									<Box component="img" src={f.url} alt="" loading="lazy" sx={{ width: '100%', height: 54, objectFit: 'cover', bgcolor: colores.banda }} />
									<Box component="span" sx={{ fontSize: 11, lineHeight: 1.6, color: colores.tinta, textAlign: 'center', borderTop: `1px solid ${colores.linea}` }}>
										{etiquetaFoto(f.tipo)}
									</Box>
									{f.subida_web && (
										<Box component="span" sx={{ fontSize: 10, lineHeight: 1.5, color: colores.blanco, bgcolor: colores.marino, textAlign: 'center' }}>
											Desde la web
										</Box>
									)}
								</ButtonBase>
							</Tooltip>
							{puedeCambiar && (
								<IconButton
									size="small"
									aria-label={`Cambiar ${etiquetaFoto(f.tipo).toLowerCase()} de las ${hora(f.hora)}`}
									onClick={(e) => setMenu({ ancla: e.currentTarget, foto: f })}
									sx={{ position: 'absolute', top: 2, right: 2, width: 22, height: 22, bgcolor: 'rgba(255,255,255,.9)', border: `1px solid ${colores.linea}`, '&:hover': { bgcolor: colores.blanco } }}
								>
									<MoreVertIcon sx={{ fontSize: 16, color: colores.marino }} />
								</IconButton>
							)}
						</Box>
					))}
					{puede?.agregar && sinFotoQueFalta && (
						<Button
							variant="outlined"
							size="small"
							startIcon={<AddPhotoAlternateOutlinedIcon />}
							onClick={() => onAjustar({ accion: 'agregar', visita, tipoSugerido: visita.sin_fachada ? 'fachada' : 'evidencia' })}
							sx={{ height: 32, alignSelf: 'center' }}
						>
							Agregar la foto que falta
						</Button>
					)}
				</Box>
			)}
			{ocultas.length > 0 && (
				<Box sx={{ mt: 0.75 }}>
					{ocultas.map((f) => (
						<Typography key={f.id} sx={{ fontSize: 12, color: colores.texto3 }}>
							{f.reemplazada ? 'Reemplazada' : 'Oculta'}: {etiquetaFoto(f.tipo).toLowerCase()} de las {hora(f.hora)} ({f.origen === 'ajuste' ? 'agregada desde Operación' : f.subida_web ? 'subida desde la web' : 'de campo'}). No se borró.
							{puede?.ocultar && !f.reemplazada && !pendientePara(f) && (
								<ButtonBase onClick={() => pedir('mostrar', f)} sx={{ ml: 1, fontSize: 12, color: colores.marino, textDecoration: 'underline', verticalAlign: 'baseline' }}>
									Volver a mostrar
								</ButtonBase>
							)}
						</Typography>
					))}
				</Box>
			)}
			{ajustes.length > 0 && (
				<Box component="ul" aria-label="Cambios de fotos" sx={{ listStyle: 'none', p: 0, m: 0, mt: 1 }}>
					{ajustes.map((a) => (
						<Box component="li" key={a.id} sx={{ fontSize: 12, color: colores.texto2, mt: 0.5 }}>
							<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
								<ChipEstado tipo={ESTADO_AJUSTE[a.estado]?.tipo}>{ESTADO_AJUSTE[a.estado]?.texto ?? a.estado}</ChipEstado>
								<Typography component="span" sx={{ fontSize: 12, color: colores.tinta }}>{textoAjuste(a)}</Typography>
								<Typography component="span" sx={{ fontSize: 12, color: colores.texto3 }}>
									· por {a.hecho_por ?? '—'} a las {hora(a.creado_en)}: “{a.motivo}”
									{a.estado !== 'pendiente' && a.resuelto_por ? ` · ${a.estado === 'aprobada' ? 'aprobó' : 'rechazó'} ${a.resuelto_por}: “${a.motivo_resolucion}”` : ''}
								</Typography>
								{a.estado === 'pendiente' && puede?.aprobar && (!a.es_mio || puede.superadmin) && (
									<>
										<ButtonBase onClick={() => onResolver(a, true, visita)} sx={{ fontSize: 12, color: colores.marino, textDecoration: 'underline' }}>Aprobar</ButtonBase>
										<ButtonBase onClick={() => onResolver(a, false, visita)} sx={{ fontSize: 12, color: '#B42318', textDecoration: 'underline' }}>Rechazar</ButtonBase>
									</>
								)}
							</Box>
						</Box>
					))}
				</Box>
			)}
			<Menu anchorEl={menu?.ancla} open={Boolean(menu)} onClose={() => setMenu(null)} onClick={parar}>
				{menu && pendientePara(menu.foto) ? (
					<MenuItem disabled>Ya tiene un cambio pendiente de aprobar</MenuItem>
				) : (
					menu && [
						puede?.editar && <MenuItem key="reemplazar" onClick={() => pedir('reemplazar', menu.foto)}>Reemplazar por otra foto</MenuItem>,
						puede?.editar && (
							<MenuItem key="tipo" onClick={() => pedir('cambiar_tipo', menu.foto)}>
								Cambiar a {esFachada(menu.foto.tipo) ? 'evidencia' : 'fachada'}
							</MenuItem>
						),
						puede?.ocultar && <MenuItem key="ocultar" onClick={() => pedir('ocultar', menu.foto)}>Ocultar (no se borra)</MenuItem>,
					].filter(Boolean)
				)}
			</Menu>
		</Box>
	)
}

FotosVisita.propTypes = {
	visita: PropTypes.object.isRequired,
	puede: PropTypes.object,
	onVerFoto: PropTypes.func.isRequired,
	onAjustar: PropTypes.func.isRequired,
	onResolver: PropTypes.func.isRequired,
}

export default FotosVisita
