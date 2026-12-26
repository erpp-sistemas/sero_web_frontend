// S20-b Mi cuenta › Seguridad: dónde está abierta su cuenta, su contraseña y sus últimas entradas.
import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputAdornment, TextField, Typography } from '@mui/material'
import ComputerOutlinedIcon from '@mui/icons-material/ComputerOutlined'
import SmartphoneOutlinedIcon from '@mui/icons-material/SmartphoneOutlined'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import { cambiarContrasenaRequest, cerrarDemasSesionesRequest, cerrarSesionRequest, misDatosRequest, misEntradasRequest, misSesionesRequest } from '../../api/miCuenta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { Tarjeta } from '../../components/piezas'
import { colores, iconos } from '../../tema/nombres'
import { Campo, ChipEstado } from '../usuarios/componentes/comunes'
import { Apoyo, Fallo, Lista, Renglones } from './comun'
import useLeer from './useLeer'
import { diaYHora } from './fechas'

const esTelefono = (d) => /iPhone|iPad|Android/.test(d ?? '')

const Sesiones = ({ version }) => {
	const { datos, error, leer, poner } = useLeer(misSesionesRequest)
	const [preguntar, setPreguntar] = useState(null) // una sesión, o 'demas'
	const [ocupado, setOcupado] = useState(false)
	const [aviso, setAviso] = useState(null)
	const primera = useRef(true)
	useEffect(() => { // cambió la contraseña: las demás se cerraron
		if (primera.current) primera.current = false
		else leer()
	}, [version, leer])
	const otras = datos?.sesiones.filter((s) => !s.actual) ?? []
	const cerrar = async () => {
		setOcupado(true)
		setAviso(null)
		try {
			const { data } = await (preguntar === 'demas' ? cerrarDemasSesionesRequest() : cerrarSesionRequest(preguntar.id_sesion))
			poner({ disponible: data.disponible, sesiones: data.sesiones })
			setAviso({ tipo: 'success', texto: preguntar === 'demas' ? 'Se cerraron las demás sesiones. Solo queda abierta esta.' : `Se cerró la sesión de ${preguntar.dispositivo}.` })
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo cerrar. Intenta de nuevo.') })
			if (e?.response?.status === 404) leer()
		} finally {
			setOcupado(false)
			setPreguntar(null)
		}
	}
	return (
		<Tarjeta id="mc-sesiones" titulo="Dónde está abierta tu cuenta" descripcion="Los equipos con tu sesión de la web. Si no reconoces uno, ciérralo y cambia tu contraseña."
			acciones={otras.length > 1 && <Button variant="outlined" onClick={() => setPreguntar('demas')}>Cerrar las demás</Button>}>
			{aviso && <Alert severity={aviso.tipo} role="status" onClose={() => setAviso(null)} sx={{ mb: 2 }}>{aviso.texto}</Alert>}
			{error ? <Fallo texto={error} onReintentar={leer} /> : !datos ? <Renglones n={3} /> : !datos.disponible ? <Typography>La lista de sesiones no está disponible en este momento.</Typography> : (
				<Lista>
					{datos.sesiones.map((s) => {
						const Icono = esTelefono(s.dispositivo) ? SmartphoneOutlinedIcon : ComputerOutlinedIcon
						return (
							<Box component="li" key={s.id_sesion} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
								<Icono sx={{ fontSize: iconos.medio, color: colores.texto3 }} />
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
										<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{s.dispositivo}</Typography>
										{s.actual && <ChipEstado tipo="info">Esta sesión</ChipEstado>}
									</Box>
									<Apoyo>Entró {diaYHora(s.entro_en)}{s.actual ? '' : ` · último uso, ${diaYHora(s.ultimo_uso)}`}{s.ip ? ` · red ${s.ip}` : ''}</Apoyo>
								</Box>
								{!s.actual && <Button size="small" onClick={() => setPreguntar(s)} aria-label={`Cerrar la sesión de ${s.dispositivo}`}>Cerrar</Button>}
							</Box>
						)
					})}
				</Lista>
			)}
			<Dialog open={Boolean(preguntar)} onClose={() => !ocupado && setPreguntar(null)} maxWidth="xs" fullWidth aria-labelledby="mc-cerrar">
				<DialogTitle id="mc-cerrar">{preguntar === 'demas' ? `¿Cerrar las otras ${otras.length} sesiones?` : '¿Cerrar esta sesión?'}</DialogTitle>
				<DialogContent>
					<Typography>{preguntar === 'demas' ? 'En esos equipos habrá que iniciar sesión de nuevo.' : `En ${preguntar?.dispositivo ?? 'ese equipo'} habrá que iniciar sesión de nuevo.`} Lo que ahí no se haya guardado se pierde. No afecta a la app del teléfono.</Typography>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setPreguntar(null)} disabled={ocupado}>Cancelar</Button>
					<Button variant="contained" onClick={cerrar} disabled={ocupado}>{ocupado ? 'Cerrando…' : preguntar === 'demas' ? 'Cerrar las demás' : 'Cerrar sesión'}</Button>
				</DialogActions>
			</Dialog>
		</Tarjeta>
	)
}
Sesiones.propTypes = { version: PropTypes.number }

const CampoClave = ({ id, etiqueta, valor, onCambio, error, ayuda, autoComplete }) => {
	const [ver, setVer] = useState(false)
	return (
		<Campo id={id} etiqueta={etiqueta} error={error} ayuda={ayuda}>
			<TextField id={id} size="small" fullWidth type={ver ? 'text' : 'password'} value={valor} onChange={(e) => onCambio(e.target.value)} error={Boolean(error)} autoComplete={autoComplete}
				inputProps={{ 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined }}
				InputProps={{ endAdornment: (
					<InputAdornment position="end">
						<IconButton edge="end" size="small" onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={ver} sx={{ color: colores.texto2 }}>{ver ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}</IconButton>
					</InputAdornment>
				) }} />
		</Campo>
	)
}
CampoClave.propTypes = { id: PropTypes.string, etiqueta: PropTypes.string, valor: PropTypes.string, onCambio: PropTypes.func, error: PropTypes.string, ayuda: PropTypes.string, autoComplete: PropTypes.string }

const VACIA = { actual: '', nueva: '', repetida: '' }
const Contrasena = ({ onCambio }) => {
	const usuario = useSelector((s) => s.user.username)
	const { datos, error, leer } = useLeer(misDatosRequest)
	const [f, setF] = useState(VACIA)
	const [errores, setErrores] = useState({})
	const [aviso, setAviso] = useState(null)
	const [ocupado, setOcupado] = useState(false)
	const poner = (campo) => (v) => {
		setF((x) => ({ ...x, [campo]: v }))
		setErrores((x) => ({ ...x, [campo]: undefined }))
	}
	const enviar = async (e) => {
		e.preventDefault()
		if (ocupado) return
		const mal = {}
		if (!f.actual) mal.actual = 'Escribe tu contraseña actual.'
		if (f.nueva.length < 8) mal.nueva = 'Usa al menos 8 caracteres.'
		if (f.repetida !== f.nueva) mal.repetida = 'No es igual a la nueva.'
		setErrores(mal)
		setAviso(null)
		if (Object.keys(mal).length) return
		setOcupado(true)
		try {
			const { data } = await cambiarContrasenaRequest({ actual: f.actual, nueva: f.nueva })
			setF(VACIA)
			const n = data.sesiones_cerradas
			setAviso({ tipo: 'success', texto: `Tu contraseña cambió.${n ? ` Se ${n === 1 ? 'cerró otra sesión' : `cerraron otras ${n} sesiones`}; esta sigue abierta.` : ''}` })
			onCambio()
		} catch (err) {
			const { campo, codigo } = err?.response?.data ?? {}
			const texto = mensajeDeError(err, 'No se pudo cambiar. Intenta de nuevo.')
			if (campo) setErrores({ [campo]: texto })
			else setAviso({ tipo: 'error', texto })
			if (codigo === 'tiene_app') leer()
		} finally {
			setOcupado(false)
		}
	}
	return (
		<Tarjeta id="mc-clave" titulo="Contraseña">
			{error ? <Fallo texto={error} onReintentar={leer} /> : !datos ? <Renglones n={3} /> : datos.app
				? <Typography>Tu contraseña también es la de la app del teléfono. Para que las dos sigan iguales, pídele el cambio a quien administra Usuarios.</Typography>
				: (
					<Box component="form" noValidate onSubmit={enviar} sx={{ display: 'grid', gap: 2, maxWidth: 400 }}>
						{/* Para que el administrador de contraseñas del navegador sepa de quién es. */}
						<input type="text" name="username" autoComplete="username" value={usuario ?? ''} readOnly hidden />
						<CampoClave id="mc-actual" etiqueta="Contraseña actual" valor={f.actual} onCambio={poner('actual')} error={errores.actual} autoComplete="current-password" />
						<CampoClave id="mc-nueva" etiqueta="Contraseña nueva" valor={f.nueva} onCambio={poner('nueva')} error={errores.nueva} ayuda="Al menos 8 caracteres." autoComplete="new-password" />
						<CampoClave id="mc-repetida" etiqueta="Repite la nueva" valor={f.repetida} onCambio={poner('repetida')} error={errores.repetida} autoComplete="new-password" />
						<Apoyo>Al cambiarla se cierran tus demás sesiones de la web.</Apoyo>
						<Box><Button type="submit" variant="contained" disabled={ocupado}>{ocupado ? 'Cambiando…' : 'Cambiar contraseña'}</Button></Box>
					</Box>
				)}
			{aviso && <Alert severity={aviso.tipo} role="status" sx={{ mt: 2 }}>{aviso.texto}</Alert>}
		</Tarjeta>
	)
}
Contrasena.propTypes = { onCambio: PropTypes.func.isRequired }

const Entradas = () => {
	const { datos, error, leer } = useLeer(misEntradasRequest)
	return (
		<Tarjeta id="mc-entradas" titulo="Últimas veces que se usó tu usuario" descripcion="Entradas a la web y a la app, juntas. No se guarda desde qué equipo.">
			{error ? <Fallo texto={error} onReintentar={leer} /> : !datos ? <Renglones n={3} /> : !datos.entradas.length ? <Typography>Todavía no hay entradas registradas.</Typography> : (
				<Lista>
					{datos.entradas.map((x, i) => (
						<Box component="li" key={`${x.cuando}-${i}`} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
							<Typography>{diaYHora(x.cuando).replace(/^el /, '').replace(/^./, (c) => c.toUpperCase())}</Typography>
							<ChipEstado tipo={x.entro ? 'exito' : 'advertencia'}>{x.entro ? 'Entró' : 'Contraseña incorrecta'}</ChipEstado>
						</Box>
					))}
				</Lista>
			)}
		</Tarjeta>
	)
}

const Seguridad = () => {
	const [version, setVersion] = useState(0)
	return (
		<>
			<Sesiones version={version} />
			<Contrasena onCambio={() => setVersion((v) => v + 1)} />
			<Entradas />
		</>
	)
}
export default Seguridad
