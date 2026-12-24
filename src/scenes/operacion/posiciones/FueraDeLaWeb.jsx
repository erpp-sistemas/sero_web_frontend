// S05-H5.14-f Posiciones de predios › Cambios fuera de la web: posiciones de domicilio_contribuyente que ya no coinciden
// con la esperada (el último cambio hecho aquí o la foto tomada al instalar). Pasa si alguien corrige directo en la base o
// si la app vuelve a escribir posiciones (sp_update_geoposition). "Registrar en el historial" deja constancia de quién lo
// revisó y por qué (no cambia la posición); para revertirlo, corrige la cuenta o deshaz el registro en Buscar cuenta.
import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import {
	Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Table, TableBody, TableCell,
	TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import { colores, letra } from '../../../tema/nombres'
import { Tarjeta } from '../../../components/piezas'
import { ORILLA, RELLENO, tablaAlFinal } from '../../../components/piezas/estilos'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { posicionesFueraDeLaWebRequest, posicionesRegistrarExternosRequest } from '../../../api/posiciones'
import { Campo, EsqueletoTabla, EstadoPantalla } from '../../usuarios/componentes/comunes'
import { visuallyHidden } from '@mui/utils'
import { accionesFijas, accionesFijasEncabezado, casilla, compacta, coordenadas, cuando, filaSolida, metrosTexto, mono } from './comun'

const DialogoRegistrar = ({ filas, contexto, motivos, onCerrar, onHecho }) => {
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	useEffect(() => { setMotivo(''); setComentario(''); setError('') }, [filas])
	if (!filas) return null
	const enviar = async () => {
		if (!motivo) { setError('Elige qué averiguaste (motivo).'); return }
		if (motivo === 'otro' && comentario.trim().length < 5) { setError('Con "Otro" escribe un comentario (al menos 5 caracteres).'); return }
		setEnviando(true)
		setError('')
		try {
			const { data } = await posicionesRegistrarExternosRequest(contexto, {
				filas: filas.map((f) => ({ id: f.id_domicilio, lat_esperada: f.latitud_esperada, lon_esperada: f.longitud_esperada, lat_actual: f.latitud_actual, lon_actual: f.longitud_actual })),
				motivo,
				comentario: comentario.trim() || undefined,
			})
			onHecho(data)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo registrar.'))
		} finally {
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-registrar-externos">
			<DialogTitle id="titulo-registrar-externos">Registrar {filas.length === 1 ? 'el cambio' : `${filas.length} cambios`} en el historial</DialogTitle>
			<DialogContent>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2, mb: 2 }}>
					No cambia la posición: deja constancia, con tu nombre y la hora, de que la revisaste y de qué averiguaste. Desde ahí es la posición esperada. Si estaba mal, corrígela o deshaz el registro en “Buscar cuenta”.
				</Typography>
				<Campo id="externo-motivo" etiqueta="Qué averiguaste (motivo)" obligatorio>
					<TextField id="externo-motivo" select size="small" fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value)} SelectProps={{ displayEmpty: true }}>
						<MenuItem value="" disabled>Elige el motivo</MenuItem>
						{motivos.map((m) => <MenuItem key={m.clave} value={m.clave}>{m.texto}</MenuItem>)}
					</TextField>
				</Campo>
				<Campo id="externo-comentario" etiqueta={motivo === 'otro' ? 'Comentario' : 'Comentario (opcional)'} obligatorio={motivo === 'otro'} sx={{ mt: 1.5 }}>
					<TextField id="externo-comentario" size="small" fullWidth multiline minRows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} inputProps={{ maxLength: 500 }} />
				</Campo>
				{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={enviar} disabled={enviando}>{enviando ? 'Registrando…' : 'Registrar'}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoRegistrar.propTypes = { filas: PropTypes.array, contexto: PropTypes.object, motivos: PropTypes.array, onCerrar: PropTypes.func, onHecho: PropTypes.func }

const FueraDeLaWeb = ({ contexto, motivos, puedeCorregir, onCambio, version = 0 }) => {
	const navigate = useNavigate()
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [seleccion, setSeleccion] = useState(new Set())
	const [dialogo, setDialogo] = useState(null)
	const [resultado, setResultado] = useState(null)

	const cargar = useCallback(async () => {
		setError('')
		try {
			const { data } = await posicionesFueraDeLaWebRequest(contexto)
			setDatos(data)
			setSeleccion(new Set())
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo revisar.'))
		}
	}, [contexto])
	useEffect(() => { cargar() }, [cargar, version])

	// Desde la Auditoría de evidencia: abre la cuenta en Posiciones de predios.
	const irACuenta = (cuenta) => navigate(`/operacion/posiciones?vista=buscar&cuenta=${encodeURIComponent(cuenta)}`)

	if (error) return <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo revisar" descripcion={error} accion={<Button variant="outlined" onClick={cargar}>Reintentar</Button>} />
	if (!datos) return <EsqueletoTabla columnas={6} />
	const todas = datos.filas.length > 0 && datos.filas.every((f) => seleccion.has(f.id_domicilio))
	const marcar = (id) => { const n = new Set(seleccion); if (n.has(id)) n.delete(id); else n.add(id); setSeleccion(n) }

	return (
		<>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2, maxWidth: 900 }}>
				Posiciones que cambiaron sin pasar por esta pantalla: alguien las cambió sin usar Posiciones de predios, o la app volvió a escribirlas. Revisa cada una: si está bien, regístrala en el historial; si no, corrígela.
				{datos.revision_nocturna && ` Última revisión nocturna: ${cuando(datos.revision_nocturna.revisado_en)} (${datos.revision_nocturna.total}).`}
			</Typography>
			{resultado && (
				<Alert severity={resultado.saltadas.length ? 'warning' : 'success'} onClose={() => setResultado(null)} sx={{ mb: 2 }}>
					{`Se registraron ${resultado.registradas} en el historial.`}{resultado.saltadas.length ? ` ${resultado.saltadas.length} no: ${resultado.saltadas.map((s) => s.razon).filter((v, i, a) => a.indexOf(v) === i).join(' ')}` : ''}
				</Alert>
			)}
			{datos.filas.length === 0 ? (
				<EstadoPantalla icono={CheckCircleOutlineIcon} titulo="Sin cambios fuera de la web" descripcion="Todas las posiciones coinciden con su historial." />
			) : (
				<Tarjeta aria-label="Posiciones por revisar">
					{/* Revisión UX 2026-12 (regla b): barra de selección arriba de la tabla */}
					{puedeCorregir && seleccion.size > 0 ? (
						<Box role="region" aria-label="Posiciones seleccionadas" sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mx: ORILLA, px: RELLENO, py: 1, bgcolor: colores.seleccion, borderTop: `1px solid ${colores.linea}` }}>
							<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, fontWeight: 500 }}>{seleccion.size} {seleccion.size === 1 ? 'seleccionada' : 'seleccionadas'}</Typography>
							<Button size="small" onClick={() => setSeleccion(new Set())} sx={{ height: 32 }}>Quitar selección</Button>
							<Box sx={{ flex: 1 }} />
							<Button variant="contained" onClick={() => setDialogo(datos.filas.filter((f) => seleccion.has(f.id_domicilio)))}>Registrar {seleccion.size} en el historial</Button>
						</Box>
					) : (
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>{datos.total} {datos.total === 1 ? 'posición' : 'posiciones'} por revisar</Typography>
					)}
					<TableContainer sx={{ ...tablaAlFinal, maxHeight: 600 }}>
						<Table size="small" stickyHeader aria-label="Cambios fuera de la web" sx={compacta}>
							<TableHead>
								<TableRow>
									{puedeCorregir && (
										<TableCell padding="checkbox">
											<Checkbox size="small" sx={casilla} checked={todas} indeterminate={!todas && seleccion.size > 0} onChange={() => setSeleccion(todas ? new Set() : new Set(datos.filas.map((f) => f.id_domicilio)))} inputProps={{ 'aria-label': 'Elegir todas' }} />
										</TableCell>
									)}
									<TableCell>Cuenta</TableCell>
									<TableCell>Esperada</TableCell>
									<TableCell>Actual</TableCell>
									<TableCell align="right">Metros</TableCell>
									<TableCell>Esperada desde</TableCell>
									<TableCell sx={accionesFijasEncabezado}><Box component="span" sx={visuallyHidden}>Acciones</Box></TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{datos.filas.map((f) => (
									<TableRow key={f.id_domicilio} hover selected={seleccion.has(f.id_domicilio)} sx={filaSolida}>
										{puedeCorregir && (
											<TableCell padding="checkbox">
												<Checkbox size="small" sx={casilla} checked={seleccion.has(f.id_domicilio)} onChange={() => marcar(f.id_domicilio)} inputProps={{ 'aria-label': `Elegir ${f.cuenta}` }} />
											</TableCell>
										)}
										<TableCell sx={{ ...mono, whiteSpace: 'nowrap' }}>{f.cuenta}</TableCell>
										<TableCell sx={{ ...mono, whiteSpace: 'nowrap' }}>{coordenadas(f.latitud_esperada, f.longitud_esperada)}</TableCell>
										<TableCell sx={{ ...mono, whiteSpace: 'nowrap' }}>{coordenadas(f.latitud_actual, f.longitud_actual)}</TableCell>
										<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"' }}>{metrosTexto(f.metros)}</TableCell>
										<TableCell sx={{ whiteSpace: 'nowrap' }}>{f.de_donde === 'cambio' ? 'Último cambio, ' : 'Foto inicial, '}{cuando(f.desde)}</TableCell>
										<TableCell align="right" sx={accionesFijas}><Button size="small" sx={{ height: 32 }} onClick={() => irACuenta(f.cuenta)}>{puedeCorregir ? 'Corregir ›' : 'Ver ›'}</Button></TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				</Tarjeta>
			)}
			<DialogoRegistrar
				filas={dialogo}
				contexto={contexto}
				motivos={motivos}
				onCerrar={() => setDialogo(null)}
				onHecho={(r) => { setDialogo(null); setResultado(r); onCambio?.() }}
			/>
		</>
	)
}
FueraDeLaWeb.propTypes = { contexto: PropTypes.object.isRequired, motivos: PropTypes.array.isRequired, puedeCorregir: PropTypes.bool, onCambio: PropTypes.func, version: PropTypes.number }

export default FueraDeLaWeb
