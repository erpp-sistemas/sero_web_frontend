// Auditoría de evidencia: un cambio se revisa sin salir de la lista. Arriba, qué se hizo; abajo, la misma pantalla con la que se
// corrige (fotos de la visita, posición del predio o ubicación de la visita), con su API, permisos, bitácora y deshacer.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Link as RouterLink } from 'react-router-dom'
import { Alert, Box, Button, Typography } from '@mui/material'
import PanelLateral from '../../tableros/gerente/PanelLateral'
import PanelFotos from '../../../components/cuenta/PanelFotos'
import PanelPosicion from '../../../components/cuenta/PanelPosicion'
import DialogoUbicacion from './DialogoUbicacion'
import DialogoDeshacer from './DialogoDeshacer'
import useMisPermisos from '../../../hooks/useMisPermisos'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { cuandoTexto } from './utilidades'

const punto = (p, vacio) => (p ? `${p.latitud.toFixed(6)}, ${p.longitud.toFixed(6)}` : vacio)

const Resumen = ({ cambio: c, estado }) => {
	const vacio = c.tipo === 'ubicacion' ? 'sin ubicación' : 'sin posición'
	const destino = c.tipo === 'posicion'
		? { a: `/operacion/posiciones?vista=buscar&cuenta=${encodeURIComponent(c.cuenta)}`, texto: 'Abrir en Posiciones de predios ›' }
		: { a: `/operacion/gestor/${c.id_gestor}?fecha=${c.fecha_gestion.slice(0, 10)}`, texto: 'Ver la visita en el detalle del gestor ›' }
	return (
		<Box component="section" aria-label="Cambio que se revisa" sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, p: 1.5, mb: 2, fontSize: letra.apoyo, color: colores.texto2 }}>
			<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mb: 0.5 }}>
				<Typography sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta }}>{c.que}</Typography>
				<ChipEstado tipo={estado.tipo}>{estado.texto}</ChipEstado>
				{c.marcas.map((m) => <ChipEstado key={m.tipo} tipo="advertencia">{m.texto}</ChipEstado>)}
			</Box>
			<div>{c.hecho_por ?? '—'} · {cuandoTexto(c.cuando)}{c.motivo ? ` · ${c.motivo}` : ''}</div>
			{c.comentario && <div>“{c.comentario}”</div>}
			{c.tipo !== 'foto' && (c.antes || c.despues) && <div>De {punto(c.antes, vacio)} a {punto(c.despues, vacio)}</div>}
			{c.deshecho && c.deshecho_por && <div>Lo deshizo {c.deshecho_por} · {cuandoTexto(c.deshecho_en)}</div>}
			<Button component={RouterLink} to={destino.a} size="small" sx={{ height: 32, mt: 0.5, ml: -1 }}>{destino.texto}</Button>
		</Box>
	)
}
Resumen.propTypes = { cambio: PropTypes.object.isRequired, estado: PropTypes.object.isRequired }

const PanelCambio = ({ cambio: c, estado, contexto, motivosDeshacer, onCerrar, onCambio }) => {
	const { puede } = useMisPermisos()
	const [ubicacion, setUbicacion] = useState(null) // { visita, accion }
	const [deshacer, setDeshacer] = useState(null)
	const [hecho, setHecho] = useState('')
	const resumen = <Resumen cambio={c} estado={estado} />

	if (c.tipo === 'posicion' && puede('predio_posicion', 'read')) {
		return <PanelPosicion cuenta={c.cuenta} idPlaza={contexto.idPlaza} idServicio={contexto.idServicio} encima={resumen} onCerrar={onCerrar} onCambio={onCambio} />
	}
	if (c.tipo === 'foto' && puede('operacion_fotos', 'read')) {
		return <PanelFotos cuenta={c.cuenta} dia={c.fecha_gestion.slice(0, 10)} idPlaza={contexto.idPlaza} idServicio={contexto.idServicio} idProceso={contexto.idProceso} encima={resumen} onCerrar={onCerrar} onCambio={onCambio} />
	}

	const puedeCorregir = c.tipo === 'ubicacion' && c.id_gestion && puede('operacion_ubicacion', 'create')
	const pedir = (accion) => setUbicacion({ visita: { id: c.id_gestion, cuenta: c.cuenta, hora: c.fecha_gestion }, accion })
	const listo = (texto) => { setUbicacion(null); setDeshacer(null); setHecho(texto); onCambio() }
	return (
		<PanelLateral titulo={c.tipo === 'ubicacion' ? 'Ubicación de la visita' : 'Cambio de evidencia'} subtitulo={`Cuenta ${c.cuenta}`} onCerrar={onCerrar}>
			{hecho && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setHecho('')}>{hecho}</Alert>}
			{resumen}
			{puedeCorregir && (
				<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
					<Button variant="contained" onClick={() => pedir('corregir')}>Corregir la ubicación</Button>
					{c.vigente && <Button variant="outlined" onClick={() => setDeshacer({ cambio: c, cuenta: c.cuenta })}>Deshacer este cambio</Button>}
					{c.vigente && <Button onClick={() => pedir('restaurar')}>Volver a la original</Button>}
				</Box>
			)}
			<DialogoUbicacion pedido={ubicacion} contexto={contexto} onCerrar={() => setUbicacion(null)} onHecho={listo} />
			<DialogoDeshacer pedido={deshacer} contexto={contexto} motivos={motivosDeshacer} onCerrar={() => setDeshacer(null)} onHecho={listo} />
		</PanelLateral>
	)
}
PanelCambio.propTypes = {
	cambio: PropTypes.object.isRequired, estado: PropTypes.object.isRequired, contexto: PropTypes.object.isRequired,
	motivosDeshacer: PropTypes.array.isRequired, onCerrar: PropTypes.func.isRequired, onCambio: PropTypes.func.isRequired,
}

export default PanelCambio
