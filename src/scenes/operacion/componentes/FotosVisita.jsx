// S05-H5.3: fotos de una visita en la línea de tiempo: miniaturas con su tipo y su origen (campo / subida desde la web /
// agregada desde Operación), menú para cambiar una foto (con permiso) y fotos ocultas. S05-H5.13: los cambios se aplican
// al guardar; su historial (y "Deshacer") está en HistorialCambios.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, ButtonBase, IconButton, Menu, MenuItem, Tooltip, Typography } from '@mui/material'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import { colores } from '../../../tema/seroTheme'
import { horaSegundos, origenFoto, textoHoraFoto } from './ajustesFotos'
import { etiquetaFoto, hora } from './utilidades'

const esFachada = (tipo) => String(tipo ?? '').toLowerCase().includes('fachada')

const FotosVisita = ({ visita, puede, onVerFoto, onAjustar, onMover }) => {
	const [menu, setMenu] = useState(null) // { ancla, foto }
	const visibles = visita.fotos.filter((f) => !f.oculta)
	const ocultas = visita.fotos.filter((f) => f.oculta)
	const puedeCambiar = puede && (puede.editar || puede.ocultar)
	const sinFotoQueFalta = visita.sin_fachada || visita.sin_evidencia
	const parar = (e) => e.stopPropagation()

	// S05-H5.16-a: solo se mueven las fotos de Operación con hora asignada, entre las de su mismo tipo.
	const vecina = (f, paso) => {
		if (!onMover || !puede?.editar || f.origen !== 'ajuste' || f.hora_fuente !== 'asignada') return null
		const iguales = visibles.filter((x) => x.clase === f.clase)
		return iguales[iguales.findIndex((x) => x.id === f.id) + paso] ?? null
	}
	const mover = (f, junto, lado, principal = false) => {
		setMenu(null)
		onMover(f, { foto: junto.id, lado }, principal)
	}
	// "Hacer principal" la lleva después de la última de su tipo (la principal de hoy).
	const ultima = (f) => (vecina(f, 1) ? visibles.filter((x) => x.clase === f.clase).at(-1) : null)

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
							<Tooltip title={`${etiquetaFoto(f.tipo)} · ${textoHoraFoto(f)} · ${origenFoto(f)}${f.tipo_cambiado ? ` · antes ${etiquetaFoto(f.tipo_original).toLowerCase()}` : ''}`}>
								<ButtonBase
									onClick={() => onVerFoto(visita, visibles.indexOf(f), visibles)}
									aria-label={`Ver ${etiquetaFoto(f.tipo).toLowerCase()}${f.principal ? ' (principal)' : ''} de la cuenta ${visita.cuenta}${f.subida_web ? ', subida desde la web' : ''}`}
									sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', width: 72, borderRadius: '4px', overflow: 'hidden', border: `1px solid ${f.subida_web ? colores.marino : colores.linea}`, bgcolor: colores.blanco }}
								>
									<Box component="img" src={f.url} alt="" loading="lazy" sx={{ width: '100%', height: 54, objectFit: 'cover', bgcolor: colores.banda }} />
									<Box component="span" sx={{ fontSize: 11, lineHeight: 1.6, color: colores.tinta, textAlign: 'center', borderTop: `1px solid ${colores.linea}` }}>
										{etiquetaFoto(f.tipo)}
									</Box>
									{f.principal && (
										<Box component="span" sx={{ fontSize: 10, lineHeight: 1.4, fontWeight: 500, color: colores.marino, textAlign: 'center' }}>Principal</Box>
									)}
									<Box component="span" sx={{ fontSize: 10, lineHeight: 1.4, color: colores.texto3, textAlign: 'center', pb: '2px', fontFeatureSettings: '"tnum"' }}>
										{horaSegundos(f.hora)}{f.hora_fuente === 'asignada' && <Box component="span" sx={{ display: 'block' }}>hora asignada</Box>}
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
									// Revisión UX 2026-12 (#1): 32 px de área (WCAG 2.5.8 pide al menos 24)
									sx={{ position: 'absolute', top: 2, right: 2, width: 32, height: 32, bgcolor: 'rgba(255,255,255,.92)', border: `1px solid ${colores.linea}`, '&:hover': { bgcolor: colores.blanco } }}
								>
									<MoreVertIcon sx={{ fontSize: 18, color: colores.marino }} />
								</IconButton>
							)}
						</Box>
					))}
					{puede?.agregar && sinFotoQueFalta && (
						<Button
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
							{puede?.ocultar && !f.reemplazada && (
								<ButtonBase onClick={() => pedir('mostrar', f)} sx={{ ml: 1, fontSize: 12, color: colores.marino, textDecoration: 'underline', verticalAlign: 'baseline' }}>
									Volver a mostrar
								</ButtonBase>
							)}
						</Typography>
					))}
				</Box>
			)}
			<Menu anchorEl={menu?.ancla} open={Boolean(menu)} onClose={() => setMenu(null)} onClick={parar}>
				{menu && [
					puede?.editar && <MenuItem key="reemplazar" onClick={() => pedir('reemplazar', menu.foto)}>Reemplazar por otra foto</MenuItem>,
					puede?.editar && (
						<MenuItem key="tipo" onClick={() => pedir('cambiar_tipo', menu.foto)}>
							Cambiar a {esFachada(menu.foto.tipo) ? 'evidencia' : 'fachada'}
						</MenuItem>
					),
					ultima(menu.foto) && <MenuItem key="principal" onClick={() => mover(menu.foto, ultima(menu.foto), 'despues', true)}>Hacer principal</MenuItem>,
					vecina(menu.foto, -1) && <MenuItem key="antes" onClick={() => mover(menu.foto, vecina(menu.foto, -1), 'antes')}>Mover antes</MenuItem>,
					vecina(menu.foto, 2) && <MenuItem key="despues" onClick={() => mover(menu.foto, vecina(menu.foto, 1), 'despues')}>Mover después</MenuItem>,
					puede?.ocultar && <MenuItem key="ocultar" onClick={() => pedir('ocultar', menu.foto)}>Ocultar (no se borra)</MenuItem>,
				].filter(Boolean)}
			</Menu>
		</Box>
	)
}

FotosVisita.propTypes = {
	visita: PropTypes.object.isRequired,
	puede: PropTypes.object,
	onVerFoto: PropTypes.func.isRequired,
	onAjustar: PropTypes.func.isRequired,
	onMover: PropTypes.func,
}

export default FotosVisita
