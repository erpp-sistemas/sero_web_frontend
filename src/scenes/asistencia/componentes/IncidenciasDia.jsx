// S22-b: lo que falta aclarar de una persona en un día, y sus justificaciones (también las deshechas).
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import useMisPermisos from '../../../hooks/useMisPermisos'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { Accion } from '../../tableros/gerente/piezas'
import { DialogoDeshacerJustificacion, DialogoJustificar } from './DialogoJustificar'
import { ESTADO_INCIDENCIA, cuando, tnum } from './utilidades'

const IncidenciasDia = ({ d, fecha, idPersona, nombre, alCambiar }) => {
	const { puede } = useMisPermisos()
	const [dialogo, setDialogo] = useState(null)
	const [aviso, setAviso] = useState('')
	const puedeJustificar = Boolean(idPersona) && puede('asistencia_incidencia', 'update') && !d.incidencias.some((x) => x.propia)
	const abiertas = d.incidencias.filter((x) => x.estado !== 'justificada')
	const listo = async (texto) => { setDialogo(null); setAviso(texto); await alCambiar() }
	return (
		<>
			{aviso && <Alert severity="success" role="status" sx={{ my: 1 }} onClose={() => setAviso('')}>{aviso}</Alert>}
			{abiertas.map((x) => (
				<Box key={x.tipo} sx={{ borderTop: `1px solid ${colores.linea}`, py: 1 }}>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
						<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{x.titulo}</Typography>
						<ChipEstado tipo={ESTADO_INCIDENCIA[x.estado].tipo}>{ESTADO_INCIDENCIA[x.estado].texto}</ChipEstado>
					</Box>
					<Typography sx={{ color: colores.texto2, ...tnum }}>{x.detalle}</Typography>
				</Box>
			))}
			{abiertas.length > 0 && puedeJustificar && <Accion onClick={() => setDialogo({ que: 'justificar' })}>Justificar…</Accion>}
			{d.justificaciones.map((j) => (
				<Box key={j.id} sx={{ borderTop: `1px solid ${colores.linea}`, py: 1 }}>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
						<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{j.razon_texto}</Typography>
						<ChipEstado tipo={j.deshecho_en ? 'neutro' : 'exito'}>{j.deshecho_en ? 'Deshecha' : 'Justificada'}</ChipEstado>
					</Box>
					<Typography sx={{ color: colores.texto2 }}>{j.de}: &quot;{j.comentario}&quot;</Typography>
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>La justificó {j.quien}, {cuando(j.creado_en)}. Lo reportó: {j.como_texto.toLowerCase().replace('whatsapp', 'WhatsApp')}.</Typography>
					{j.deshecho_en && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>La deshizo {j.deshizo}, {cuando(j.deshecho_en)}{j.deshecho_comentario ? `: "${j.deshecho_comentario}"` : '.'}</Typography>}
					{!j.deshecho_en && puedeJustificar && <Accion onClick={() => setDialogo({ que: 'deshacer', j })}>Deshacer</Accion>}
				</Box>
			))}
			{dialogo?.que === 'justificar' && <DialogoJustificar fecha={fecha} gente={[{ id: idPersona, nombre }]} incidencias={abiertas} onCerrar={() => setDialogo(null)} onListo={listo} />}
			{dialogo?.que === 'deshacer' && <DialogoDeshacerJustificacion justificacion={dialogo.j} nombre={nombre} fecha={fecha} onCerrar={() => setDialogo(null)} onListo={listo} />}
		</>
	)
}
IncidenciasDia.propTypes = { d: PropTypes.object.isRequired, fecha: PropTypes.string.isRequired, idPersona: PropTypes.number, nombre: PropTypes.string, alCambiar: PropTypes.func.isRequired }
export default IncidenciasDia
