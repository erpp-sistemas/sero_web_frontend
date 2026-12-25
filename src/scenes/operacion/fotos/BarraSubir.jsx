// S05-H5.16: el final igual para las tres formas: motivo de catálogo, comentario, "Subir N fotos" (botón principal) y
// avance. La barra se queda abajo de la pantalla mientras haya fotos por subir.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, LinearProgress, Typography } from '@mui/material'
import { colores, esquinas, letra, sombras } from '../../../tema/nombres'
import { RELLENO, estiloTarjeta } from '../../../components/piezas/estilos'
import { numero } from '../componentes/utilidades'
import MotivoCambio from '../componentes/MotivoCambio'
import { RECORDATORIO_FOTOS, revisarMotivo } from '../componentes/ajustesFotos'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { mono } from './comun'

export const Avance = ({ subida, onDetener, onCerrar, donde = '“Mis cargas”' }) => {
	if (!subida) return null
	return (
		<Box sx={{ ...estiloTarjeta, p: RELLENO, mb: 2 }} aria-live="polite">
			<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, mb: 1 }}>
				{subida.enCurso ? `Subiendo la carga #${subida.id}: ` : `Carga #${subida.id}: `}
				{numero(subida.hechas)} de {numero(subida.total)} fotos subidas{subida.errores.length ? ` · ${numero(subida.errores.length)} con error` : ''}
				{subida.noEstan ? ` · ${numero(subida.noEstan)} no están en lo que elegiste` : ''}
			</Typography>
			<LinearProgress variant="determinate" value={subida.total ? (subida.hechas / subida.total) * 100 : 0} sx={{ height: 6, borderRadius: esquinas.pildora, bgcolor: colores.seleccion, '& .MuiLinearProgress-bar': { bgcolor: colores.marino } }} />
			{!subida.enCurso && subida.hechas >= subida.total && (
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.exito, mt: 1 }}>Listo: las fotos ya cuentan en sus visitas. Si algo salió mal, usa “Deshacer carga” en {donde}.</Typography>
			)}
			{subida.errores.slice(0, 5).map((x) => (
				<Typography key={x.clave} sx={{ fontSize: letra.apoyo, color: colores.error, mt: 0.5 }}><Box component="span" sx={mono}>{x.nombre}</Box>: {x.texto}</Typography>
			))}
			{subida.enCurso
				? <Button size="small" sx={{ mt: 1, color: colores.error }} onClick={onDetener}>Detener (podrás continuar después)</Button>
				: <Button size="small" sx={{ mt: 1 }} onClick={onCerrar}>Cerrar aviso</Button>}
		</Box>
	)
}
Avance.propTypes = { subida: PropTypes.object, onDetener: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired, donde: PropTypes.string }

// cantidad: fotos listas; comentarioObligatorio: texto que explica por qué se pide (o null); children: resumen de lo que sube.
const BarraSubir = ({ cantidad, motivos, motivoPorDefecto, comentarioObligatorio, onSubir, ocupado, bloqueo, atajo, children }) => {
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [errores, setErrores] = useState({})
	const [error, setError] = useState('')

	useEffect(() => { setMotivo((m) => m || motivoPorDefecto || '') }, [motivoPorDefecto])

	const subir = async () => {
		const e = revisarMotivo(motivo, comentario)
		if (comentarioObligatorio && comentario.trim().length < 10) e.comentario = 'Escribe el comentario (al menos 10 caracteres).'
		setErrores(e)
		setError('')
		if (Object.keys(e).length) return
		try {
			await onSubir(motivo, comentario)
			setComentario('')
		} catch (err) {
			setError(mensajeDeError(err, 'No se pudo crear la carga.'))
		}
	}

	if (!cantidad) return null
	return (
		<Box component="section" aria-label="Subir las fotos" sx={{ ...estiloTarjeta, position: 'sticky', bottom: { xs: 8, md: 16 }, zIndex: 4, borderColor: colores.borde, boxShadow: sombras.lista, p: RELLENO, mt: 2 }}>
			{children}
			<Typography sx={{ fontSize: letra.apoyo, color: colores.tinta, mb: 1.5 }}>{RECORDATORIO_FOTOS}</Typography>
			{error && <Alert severity="error" sx={{ mb: 1.5 }} onClose={() => setError('')}>{error}</Alert>}
			{bloqueo && <Typography sx={{ fontSize: letra.apoyo, color: colores.aviso, mb: 1 }}>{bloqueo}</Typography>}
			{comentarioObligatorio && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1 }}>{comentarioObligatorio}</Typography>}
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(220px, 280px) 1fr auto' }, gap: 2, alignItems: 'start' }}>
				<MotivoCambio id="subir" motivos={motivos} motivo={motivo} comentario={comentario} onMotivo={setMotivo} onComentario={setComentario} errores={errores} ayudaComentario="" filasComentario={1} comentarioObligatorio={Boolean(comentarioObligatorio)} />
				<Box sx={{ alignSelf: 'start', mt: { md: 3 } }}>
					<Button variant="contained" onClick={subir} disabled={ocupado || Boolean(bloqueo)} data-atajo={atajo}>
						{ocupado ? 'Subiendo…' : `Subir ${numero(cantidad)} ${cantidad === 1 ? 'foto' : 'fotos'}`}
					</Button>
				</Box>
			</Box>
		</Box>
	)
}

BarraSubir.propTypes = {
	cantidad: PropTypes.number.isRequired,
	motivos: PropTypes.array.isRequired,
	motivoPorDefecto: PropTypes.string,
	comentarioObligatorio: PropTypes.string,
	onSubir: PropTypes.func.isRequired,
	ocupado: PropTypes.bool,
	bloqueo: PropTypes.string,
	atajo: PropTypes.string,
	children: PropTypes.node,
}

export default BarraSubir
