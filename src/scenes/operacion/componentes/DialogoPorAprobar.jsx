// S05-H5.3: bandeja "Fotos por aprobar": cambios de fotos pendientes del proceso (de la gente a cargo de quien mira, si
// tiene). Cada uno se aprueba o rechaza con motivo; quien lo pidió no puede resolverlo (un Superadmin sí).
import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Skeleton, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { colores } from '../../../tema/seroTheme'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionAjustesPendientesRequest } from '../../../api/operacion'
import DialogoResolverAjuste from './DialogoResolverAjuste'
import CargasPorAprobar from './CargasPorAprobar'
import { textoAjuste } from './ajustesFotos'
import { etiquetaFoto, hora, numero } from './utilidades'

const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 12 }
const fechaCorta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}` : '')

const Miniatura = ({ url, texto }) => (
	<Box sx={{ width: 96 }}>
		<Box component="img" src={url} alt={texto} loading="lazy" sx={{ width: 96, height: 72, objectFit: 'cover', borderRadius: '4px', border: `1px solid ${colores.linea}`, bgcolor: colores.banda, display: 'block' }} />
		<Typography sx={{ fontSize: 11, color: colores.texto3, mt: 0.25 }}>{texto}</Typography>
	</Box>
)
Miniatura.propTypes = { url: PropTypes.string, texto: PropTypes.string }

// filtro opcional { idGestor, fecha } (desde el detalle del gestor)
const DialogoPorAprobar = ({ abierto, contexto, filtro, onCerrar, onCambio }) => {
	const navigate = useNavigate()
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [aviso, setAviso] = useState('')
	const [resolver, setResolver] = useState(null)
	const [recargarCargas, setRecargarCargas] = useState(0) // S05-H5.7

	const cargar = useCallback(async () => {
		setError('')
		try {
			const { data } = await operacionAjustesPendientesRequest(contexto)
			setDatos(data)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudieron cargar los cambios por aprobar.'))
		}
	}, [contexto])

	useEffect(() => {
		if (!abierto) return
		setDatos(null)
		setAviso('')
		cargar()
	}, [abierto, cargar])

	const lista = (datos?.ajustes ?? []).filter((a) => !filtro || (a.id_gestor === Number(filtro.idGestor) && a.fecha === filtro.fecha))

	return (
		<>
			<Dialog open={abierto} onClose={onCerrar} maxWidth="md" fullWidth aria-labelledby="titulo-por-aprobar">
				<DialogTitle id="titulo-por-aprobar" sx={{ pr: 6 }}>
					<Typography component="span" sx={{ fontSize: 18, fontWeight: 500, color: colores.tinta, display: 'block' }}>Fotos por aprobar</Typography>
					<Typography component="span" sx={{ fontSize: 13, color: colores.texto2, display: 'block' }}>
						Cambios de fotos pedidos desde Operación{filtro ? ` para este gestor y día${datos ? ` · ${numero(lista.length)}` : ''}` : ''}. Solo cuentan en Operación cuando se aprueban.
					</Typography>
					<IconButton onClick={onCerrar} aria-label="Cerrar" sx={{ position: 'absolute', top: 12, right: 12 }}>
						<CloseIcon />
					</IconButton>
				</DialogTitle>
				<DialogContent dividers>
					{aviso && <Alert severity="success" onClose={() => setAviso('')} sx={{ mb: 2 }}>{aviso}</Alert>}
					{error && <Alert severity="error" action={<Button onClick={cargar}>Reintentar</Button>}>{error}</Alert>}
					{!error && !datos && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} height={96} />)}
					{abierto && !filtro && contexto && (
						<CargasPorAprobar contexto={contexto} recargar={recargarCargas} onResolverFoto={setResolver} onCambio={onCambio} onAviso={setAviso} />
					)}
					{datos && lista.length > 0 && !filtro && (
						<Typography sx={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em', color: colores.texto3, mb: 1 }}>Cambios sueltos · {numero(lista.length)}</Typography>
					)}
					{datos && lista.length === 0 && <Typography sx={{ color: colores.texto2, py: 2 }}>No hay cambios sueltos de fotos por aprobar.</Typography>}
					{lista.map((a) => (
						<Box key={a.id} sx={{ display: 'flex', gap: 2, py: 2, borderTop: `1px solid ${colores.linea}`, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
							<Box sx={{ display: 'flex', gap: 1 }}>
								{a.url_objetivo && <Miniatura url={a.url_objetivo} texto={`Actual: ${etiquetaFoto(a.tipo_antes)}`} />}
								{a.url && <Miniatura url={a.url} texto={`Nueva: ${etiquetaFoto(a.tipo_despues)}`} />}
							</Box>
							<Box sx={{ minWidth: 0, flex: 1 }}>
								<Typography sx={{ fontSize: 14, fontWeight: 500, color: colores.tinta }}>{textoAjuste(a)}</Typography>
								<Typography sx={{ fontSize: 13, color: colores.texto2, mt: 0.25 }}>
									<Box component="span" sx={mono}>{a.cuenta}</Box> · {a.gestor ?? `Gestor ${a.id_gestor}`} · visita del {fechaCorta(a.fecha)}
								</Typography>
								<Typography sx={{ fontSize: 13, color: colores.texto2, mt: 0.25 }}>
									Pedido por {a.hecho_por ?? '—'} el {fechaCorta(a.creado_en)} a las {hora(a.creado_en)}: “{a.motivo}”
								</Typography>
								<Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap', alignItems: 'center' }}>
									{a.puede_resolver ? (
										<>
											<Button variant="outlined" size="small" sx={{ height: 32 }} onClick={() => setResolver({ ajuste: a, aprobar: true, cuenta: a.cuenta })}>Aprobar</Button>
											<Button variant="outlined" size="small" sx={{ height: 32, color: '#B42318', borderColor: '#F3C5C1' }} onClick={() => setResolver({ ajuste: a, aprobar: false, cuenta: a.cuenta })}>Rechazar</Button>
										</>
									) : (
										<Typography sx={{ fontSize: 12, color: colores.texto3 }}>Lo pediste tú: debe aprobarlo otra persona.</Typography>
									)}
									{!filtro && (
										<Button size="small" sx={{ height: 32, color: colores.marino }} onClick={() => { onCerrar(); navigate(`/operacion/gestor/${a.id_gestor}?fecha=${a.fecha}`) }}>
											Ver la visita ›
										</Button>
									)}
								</Box>
							</Box>
						</Box>
					))}
				</DialogContent>
			</Dialog>
			<DialogoResolverAjuste
				pedido={resolver}
				contexto={contexto}
				onCerrar={() => setResolver(null)}
				onHecho={(texto) => { setResolver(null); setAviso(texto); cargar(); setRecargarCargas((x) => x + 1); onCambio?.() }}
			/>
		</>
	)
}

DialogoPorAprobar.propTypes = {
	abierto: PropTypes.bool,
	contexto: PropTypes.object,
	filtro: PropTypes.object,
	onCerrar: PropTypes.func.isRequired,
	onCambio: PropTypes.func,
}

export default DialogoPorAprobar
