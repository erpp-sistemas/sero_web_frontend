// S20-c y d Mi cuenta › Avisos: el resumen diario, los avisos al momento y las notificaciones en cada equipo. Se guardan al momento.
import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, MenuItem, Switch, TextField, Typography } from '@mui/material'
import ComputerOutlinedIcon from '@mui/icons-material/ComputerOutlined'
import SmartphoneOutlinedIcon from '@mui/icons-material/SmartphoneOutlined'
import { activarEquipoRequest, guardarPrefAvisosRequest, misEquiposRequest, prefAvisosRequest, probarEquiposRequest, quitarEquipoRequest } from '../../api/avisos'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { ErrorEquipo, apagarEsteEquipo, apoyo, huellaDeEsteEquipo, suscribir } from '../../components/avisos/equipo'
import { Pill, Tarjeta } from '../../components/piezas'
import { colores, iconos, letra } from '../../tema/nombres'
import { Campo, ChipEstado } from '../usuarios/componentes/comunes'
import { Apoyo, Fallo, Lista, Renglones } from './comun'
import { diaYHora } from './fechas'
import useLeer from './useLeer'

const DIAS = [['L', 'lunes'], ['M', 'martes'], ['X', 'miércoles'], ['J', 'jueves'], ['V', 'viernes'], ['S', 'sábado'], ['D', 'domingo']]
const hora = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
const horas = ({ desde, hasta, cada }) => Array.from({ length: (hasta - desde) / cada + 1 }, (_, i) => desde + i * cada)

const Apagador = ({ id, titulo, descripcion, encendido, ocupado, onCambiar }) => (
	<Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
		<Box sx={{ minWidth: 0 }}>
			<Typography component="label" htmlFor={id} sx={{ fontWeight: 500, color: colores.tinta }}>{titulo}</Typography>
			<Apoyo id={`${id}-nota`}>{descripcion}</Apoyo>
		</Box>
		<Switch id={id} checked={encendido} disabled={ocupado} onChange={(e) => onCambiar(e.target.checked)} inputProps={{ 'aria-describedby': `${id}-nota` }} />
	</Box>
)
Apagador.propTypes = { id: PropTypes.string, titulo: PropTypes.string, descripcion: PropTypes.node, encendido: PropTypes.bool, ocupado: PropTypes.bool, onCambiar: PropTypes.func }

const ESTADO = {
	apagado: 'Los avisos todavía no están encendidos en SERO. Puedes dejar listo cuándo los quieres: empezarán a llegarte cuando se enciendan.',
	prueba: 'Los avisos están en prueba y todavía no te llegan. Puedes dejar listo cuándo los quieres.',
}

const Cuando = () => {
	const { datos, error, leer, poner } = useLeer(prefAvisosRequest)
	const [ocupado, setOcupado] = useState(false)
	const [resultado, setResultado] = useState(null) // { donde, mal, texto }
	if (error) return <Tarjeta id="mc-resumen" titulo="Resumen diario"><Fallo texto={error} onReintentar={leer} /></Tarjeta>
	if (!datos) return <Tarjeta id="mc-resumen" titulo="Resumen diario"><Renglones n={3} /></Tarjeta>
	const pref = datos.preferencia
	const cambiar = async (donde, cambio) => {
		setOcupado(true)
		setResultado(null)
		poner({ ...datos, preferencia: { ...pref, ...cambio } }) // se ve al momento; si falla, regresa
		try {
			const { data } = await guardarPrefAvisosRequest({ ...pref, ...cambio })
			poner(data)
			setResultado({ donde, texto: 'Guardado.' })
		} catch (e) {
			poner(datos)
			setResultado({ donde, mal: true, texto: mensajeDeError(e, 'No se pudo guardar. Intenta de nuevo.') })
		} finally {
			setOcupado(false)
		}
	}
	const dicho = (donde) => <Box role="status" aria-live="polite" sx={{ minHeight: 20, mt: 1, fontSize: letra.apoyo, color: resultado?.mal ? colores.error : colores.exito }}>{resultado?.donde === donde ? resultado.texto : ''}</Box>
	const conDia = (i) => [...pref.dias].map((x, j) => (j === i ? (x === '1' ? '0' : '1') : x)).join('')
	return (
		<>
			{!datos.recibe ? <Alert severity="info">A esta cuenta no se le mandan avisos: son para personas con permiso para ver el Inicio (beta).</Alert> : ESTADO[datos.estado] && <Alert severity="info">{ESTADO[datos.estado]}</Alert>}
			<Tarjeta id="mc-resumen" titulo="Resumen diario" descripcion="Lo que espera de ti, como en el Inicio. Llega a la campana solo si hay algo por resolver.">
				<Apagador id="mc-resumen-si" titulo="Recibir el resumen" descripcion="Una vez al día, a la hora que elijas." encendido={pref.resumen} ocupado={ocupado} onCambiar={(resumen) => cambiar('resumen', { resumen })} />
				{pref.resumen && (
					<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 2, mt: 2 }}>
						<Campo id="mc-resumen-hora" etiqueta="Hora (México)">
							<TextField select id="mc-resumen-hora" size="small" value={pref.hora} disabled={ocupado} onChange={(e) => cambiar('resumen', { hora: e.target.value })} sx={{ width: 120 }} SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 320 } } } }}>
								{horas(datos.horas).map((m) => <MenuItem key={m} value={m}>{hora(m)}</MenuItem>)}
							</TextField>
						</Campo>
						<Box role="group" aria-labelledby="mc-resumen-dias">
							<Typography id="mc-resumen-dias" sx={{ mb: 0.75, color: colores.tinta }}>Días</Typography>
							<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
								{DIAS.map(([l, nombre], i) => <Pill key={l} texto={l} alto={36} aria-label={nombre} activo={pref.dias[i] === '1'} disabled={ocupado || conDia(i) === '0000000'} onClick={() => cambiar('resumen', { dias: conDia(i) })} />)}
							</Box>
						</Box>
					</Box>
				)}
				{dicho('resumen')}
			</Tarjeta>
			<Tarjeta id="mc-momento" titulo="Al momento" descripcion="Un aviso cuando aparece algo nuevo. Una sola vez por asunto, máximo 3 al día, de lunes a sábado entre 7:00 y 20:00.">
				<Lista>
					<li><Apagador id="mc-cobros" titulo="Algo detiene cobros" descripcion="Por ejemplo, faltan los pagos o el adeudo del mes, o hay pagos válidos sin evidencia completa." encendido={pref.cobros} ocupado={ocupado} onCambiar={(cobros) => cambiar('momento', { cobros })} /></li>
					<li><Apagador id="mc-campo" titulo="Algo detiene campo" descripcion="Por ejemplo, gestores sin cuentas asignadas. Las fotos sin subir solo van en el resumen." encendido={pref.campo} ocupado={ocupado} onCambiar={(campo) => cambiar('momento', { campo })} /></li>
				</Lista>
				{dicho('momento')}
			</Tarjeta>
		</>
	)
}

const Pasos = () => (
	<Box component="ol" sx={{ m: 0, mt: 1, pl: 2.5, display: 'grid', gap: 0.5 }}>
		<li>Abre SERO en Safari y toca Compartir (el cuadro con una flecha hacia arriba).</li>
		<li>Elige “Agregar a inicio” y confirma.</li>
		<li>Abre SERO desde su ícono nuevo e inicia sesión.</li>
		<li>Entra a Mi cuenta › Avisos y toca Activar.</li>
	</Box>
)
const NO_SE_PUEDE = {
	inseguro: 'Las notificaciones solo funcionan si SERO se abre con https://.',
	iphone_viejo: 'Este iPhone o iPad necesita iOS 16.4 o posterior. Actualízalo en Ajustes › General › Actualización de software.',
	safari_viejo: 'Safari las permite desde la versión 16, en macOS Ventura o posterior. También puedes usar Chrome, Edge o Firefox.',
	no: 'Este navegador no las permite, o está en una ventana privada. Funcionan en Chrome, Edge y Firefox (computadora y Android) y en Safari.',
}
const RESULTADO = { entregado: 'enviada', reintentar: 'el servicio de notificaciones no contestó; intenta más tarde', ya_no_existe: 'ese equipo ya no las recibe y se quitó de la lista', rechazado: 'el servicio de notificaciones la rechazó; quita el equipo y actívalo otra vez' }

const Equipos = () => {
	const { datos, error, leer, poner } = useLeer(misEquiposRequest)
	const [este, setEste] = useState(null) // la huella de este equipo si aquí están activadas
	const [ocupado, setOcupado] = useState('')
	const [aviso, setAviso] = useState(null)
	const estado = apoyo()
	const reconocer = useCallback(() => huellaDeEsteEquipo().then(setEste), [])
	useEffect(() => { reconocer() }, [reconocer])
	const hacer = async (que, accion) => {
		setOcupado(que)
		setAviso(null)
		try {
			await accion()
		} catch (e) {
			setAviso({ tipo: 'error', texto: e instanceof ErrorEquipo ? e.message : mensajeDeError(e, 'No se pudo completar. Intenta de nuevo.') })
			if (e?.response?.status === 404) leer()
		} finally {
			await reconocer()
			setOcupado('')
		}
	}
	const activar = () => hacer('activar', async () => {
		const equipo = await suscribir(datos.clave)
		try {
			const { data } = await activarEquipoRequest(equipo)
			await reconocer() // antes de enseñar la lista, para que diga cuál es este equipo
			poner(data)
			setOcupado('')
		} catch (e) {
			await apagarEsteEquipo() // no quedó en su cuenta: tampoco en el navegador
			throw e
		}
		setAviso({ tipo: 'success', texto: 'Listo: tus avisos también llegan a este equipo. Puedes mandar una de prueba.' })
	})
	const quitar = (e) => hacer(`quitar-${e.id_equipo}`, async () => {
		poner((await quitarEquipoRequest(e.id_equipo)).data)
		if (e.huella === este) await apagarEsteEquipo()
		setAviso({ tipo: 'success', texto: `Ya no llegan notificaciones a ${e.dispositivo}. Los avisos siguen en la campana.` })
	})
	const probar = () => hacer('probar', async () => {
		const { data } = await probarEquiposRequest()
		poner({ clave: data.clave, equipos: data.equipos })
		const bien = data.resultados.every((r) => r.resultado === 'entregado')
		setAviso({ tipo: bien ? 'success' : 'warning', texto: bien ? 'Enviada. Si no la ves en unos segundos, revisa que el sistema permita las notificaciones de tu navegador y que no esté en “No molestar”.' : data.resultados.map((r) => `${r.dispositivo}: ${RESULTADO[r.resultado]}`).join('. ') + '.' })
	})
	const activo = datos?.equipos.some((e) => e.huella === este)
	return (
		<Tarjeta id="mc-equipos" titulo="Notificaciones en tus equipos" descripcion="Opcional. El mismo aviso de la campana, también en tu computadora o teléfono aunque SERO esté cerrado. Solo dice qué pasa y a dónde ir: nunca lleva montos, cuentas ni nombres. Son aparte de los avisos de SOS y soporte de la campana, que solo suenan con la web abierta.">
			{aviso && <Alert severity={aviso.tipo} role="status" onClose={() => setAviso(null)} sx={{ mb: 2 }}>{aviso.texto}</Alert>}
			{error ? <Fallo texto={error} onReintentar={leer} /> : !datos ? <Renglones n={2} /> : !datos.clave ? <Typography>Todavía no están disponibles en SERO. Tus avisos llegan a la campana.</Typography> : (
				<>
					{estado === 'iphone_agregar' ? <Alert severity="info">En iPhone y iPad hay que agregar SERO a la pantalla de inicio (iOS 16.4 o posterior):<Pasos /></Alert>
						: estado !== 'listo' ? <Alert severity="info">{NO_SE_PUEDE[estado]}</Alert>
							: !activo && <Button variant="contained" onClick={activar} disabled={Boolean(ocupado)}>{ocupado === 'activar' ? 'Activando…' : 'Activar en este equipo'}</Button>}
					{datos.equipos.length > 0 && (
						<Box sx={{ mt: activo ? 0 : 2 }}>
							<Lista aria-label="Equipos con notificaciones">
								{datos.equipos.map((e) => {
									const Icono = /iPhone|iPad|Android/.test(e.dispositivo) ? SmartphoneOutlinedIcon : ComputerOutlinedIcon
									return (
										<Box component="li" key={e.id_equipo} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
											<Icono sx={{ fontSize: iconos.medio, color: colores.texto3 }} />
											<Box sx={{ flex: 1, minWidth: 0 }}>
												<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
													<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{e.dispositivo}</Typography>
													{e.huella === este && <ChipEstado tipo="info">Este equipo</ChipEstado>}
												</Box>
												<Apoyo>Activado {diaYHora(e.activado_en)}{e.ultimo_envio ? ` · último envío, ${diaYHora(e.ultimo_envio)}` : ''}</Apoyo>
											</Box>
											<Button size="small" onClick={() => quitar(e)} disabled={Boolean(ocupado)} aria-label={`Quitar las notificaciones de ${e.dispositivo}`}>{ocupado === `quitar-${e.id_equipo}` ? 'Quitando…' : 'Quitar'}</Button>
										</Box>
									)
								})}
							</Lista>
							<Button variant="outlined" onClick={probar} disabled={Boolean(ocupado)} sx={{ mt: 2 }}>{ocupado === 'probar' ? 'Mandando…' : 'Mandar una de prueba'}</Button>
							<Apoyo sx={{ mt: 1 }}>Se apagan solas en un equipo cuando cierras sesión ahí.</Apoyo>
						</Box>
					)}
				</>
			)}
		</Tarjeta>
	)
}

const Avisos = () => (
	<>
		<Cuando />
		<Equipos />
	</>
)
export default Avisos
