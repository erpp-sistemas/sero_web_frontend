// S05-H5.3: fotos de una visita en la línea de tiempo: miniaturas con su tipo y su origen (de la app / subida desde la web),
// menú para cambiar una foto (con permiso) y fotos quitadas. S05-H5.17: todas viven en registro_foto_movil; una foto quitada
// ya no existe ahí y se regresa deshaciendo ese cambio. El historial (y "Deshacer") está en HistorialCambios.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, ButtonBase, IconButton, Menu, MenuItem, Tooltip, Typography } from '@mui/material'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { horaSegundos, origenFoto, textoHoraFoto } from './ajustesFotos'
import { cuandoTexto, etiquetaFoto, hora } from './utilidades'

const esFachada = (tipo) => String(tipo ?? '').toLowerCase().includes('fachada')

// Solo se ordenan las fotos subidas desde la web con hora asignada; la hora de campo y la de la cámara no se cambian (D4).
const seMueve = (f) => f.subida_web && f.hora_fuente === 'asignada' && f.origen !== 'ajuste'

const FotosVisita = ({ visita, puede, onVerFoto, onAjustar, onMover, onDeshacer }) => {
	const [menu, setMenu] = useState(null) // { ancla, foto }
	const visibles = visita.fotos.filter((f) => !f.oculta)
	const quitadas = (visita.cambios ?? []).filter((c) => c.quitada && c.vigente && (!visita.solo_tipo || String(c.tipo_antes ?? '').toLowerCase().includes(visita.solo_tipo)))
	const puedeCambiar = puede && (puede.editar || puede.ocultar)
	const sinFotoQueFalta = visita.sin_fachada || visita.sin_evidencia
	const parar = (e) => e.stopPropagation()

	// Entre las de su mismo tipo.
	const vecina = (f, paso) => {
		if (!onMover || !puede?.editar || !seMueve(f)) return null
		const iguales = visibles.filter((x) => x.clase === f.clase)
		return iguales[iguales.findIndex((x) => x.id === f.id) + paso] ?? null
	}
	const mover = (f, junto, lado, principal = false) => {
		setMenu(null)
		onMover(f, principal ? { lado: 'principal' } : { foto: junto.id, lado }, principal, visita)
	}
	// "Hacer principal": la más reciente de su tipo. Si la foto es de campo, se acomodan las de la web que van después; si
	// después hay otra de campo, no se puede (su hora no se cambia).
	const principalDe = (f) => {
		if (!onMover || !puede?.editar || f.principal || !['fachada', 'evidencia'].includes(f.clase)) return null
		const iguales = visibles.filter((x) => x.clase === f.clase)
		const despues = iguales.slice(iguales.findIndex((x) => x.id === f.id) + 1)
		return { sePuede: seMueve(f) || despues.every(seMueve) }
	}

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
									sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', width: 72, borderRadius: esquinas.miniatura, overflow: 'hidden', border: `1px solid ${f.subida_web ? colores.marino : colores.linea}`, bgcolor: colores.tarjeta }}
								>
									<Box component="img" src={f.url} alt="" loading="lazy" sx={{ width: '100%', height: 54, objectFit: 'cover', bgcolor: colores.banda }} />
									<Box component="span" sx={{ fontSize: letra.chica, lineHeight: 1.6, color: colores.tinta, textAlign: 'center', borderTop: `1px solid ${colores.linea}` }}>
										{etiquetaFoto(f.tipo)}
									</Box>
									{f.principal && (
										<Box component="span" sx={{ fontSize: letra.minima, lineHeight: 1.4, fontWeight: 500, color: colores.marino, textAlign: 'center' }}>Principal</Box>
									)}
									<Box component="span" sx={{ fontSize: letra.minima, lineHeight: 1.4, color: colores.texto3, textAlign: 'center', pb: '2px', fontFeatureSettings: '"tnum"' }}>
										{horaSegundos(f.hora)}{f.hora_fuente === 'asignada' && <Box component="span" sx={{ display: 'block' }}>hora asignada</Box>}
									</Box>
									{f.subida_web && (
										<Box component="span" sx={{ fontSize: letra.minima, lineHeight: 1.5, color: colores.sobreAccion, bgcolor: colores.accionRelleno, textAlign: 'center' }}>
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
									sx={{ position: 'absolute', top: 2, right: 2, width: 32, height: 32, bgcolor: colores.velo, border: `1px solid ${colores.linea}`, '&:hover': { bgcolor: colores.tarjeta } }}
								>
									<MoreVertIcon sx={{ fontSize: iconos.medio, color: colores.marino }} />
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
			{quitadas.length > 0 && (
				<Box sx={{ mt: 0.75 }}>
					{quitadas.map((c) => (
						<Typography key={c.id} sx={{ fontSize: letra.nota, color: colores.texto3 }}>
							Se quitó una foto de {etiquetaFoto(c.tipo_antes).toLowerCase()} · {c.hecho_por ?? '—'} · {cuandoTexto(c.cuando)}
							{onDeshacer && c.puede_deshacer && (
								<ButtonBase onClick={() => onDeshacer(c)} sx={{ ml: 1, minHeight: 24, fontSize: letra.nota, color: colores.marino, textDecoration: 'underline', verticalAlign: 'baseline' }}>
									Regresarla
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
					principalDe(menu.foto)?.sePuede && <MenuItem key="principal" onClick={() => mover(menu.foto, null, null, true)}>Hacer principal</MenuItem>,
					principalDe(menu.foto)?.sePuede === false && (
						<MenuItem key="principal" disabled sx={{ whiteSpace: 'normal', maxWidth: 280, '&.Mui-disabled': { opacity: 1, color: colores.texto3 } }}>
							Para hacerla principal, quita primero la foto de campo más reciente
						</MenuItem>
					),
					vecina(menu.foto, -1) && <MenuItem key="antes" onClick={() => mover(menu.foto, vecina(menu.foto, -1), 'antes')}>Mover antes</MenuItem>,
					vecina(menu.foto, 2) && <MenuItem key="despues" onClick={() => mover(menu.foto, vecina(menu.foto, 1), 'despues')}>Mover después</MenuItem>,
					puede?.ocultar && <MenuItem key="ocultar" onClick={() => pedir('ocultar', menu.foto)}>Quitar de la visita</MenuItem>,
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
	onDeshacer: PropTypes.func,
}

export default FotosVisita
