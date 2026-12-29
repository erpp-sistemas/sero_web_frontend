// S14-a1: cifras, días y correcciones de una persona. La misma vista para "Mi asistencia" y para el encargado o RH: lo que cambia es de dónde se piden los datos.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { Cifra, Tarjeta } from '../../../components/piezas'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { EsqueletoTabla, EstadoPantalla } from '../../usuarios/componentes/comunes'
import { textoVigencia } from '../../usuarios/componentes/utilidades'
import Correccion from './Correccion'
import DialogoPedir from './DialogoPedir'
import PanelDia from './PanelDia'
import Periodo from './Periodo'
import TablaDias from './TablaDias'
import { enLosQueDebia, horas, numero } from './utilidades'

const DiasPersona = ({ periodo, onPeriodo, pedirPersona, pedirDia, pedirCorreccion, hacer, propia, onPersona }) => {
	const clave = `${periodo.desde}|${periodo.hasta}`
	const vigente = useRef(clave)
	vigente.current = clave
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState(null)
	const [dia, setDia] = useState(null)
	const [pidiendo, setPidiendo] = useState(null)
	const [aviso, setAviso] = useState('')
	const [version, setVersion] = useState(0)

	const cargar = useCallback(async () => {
		setError(null)
		try {
			const { data } = await pedirPersona(periodo)
			if (vigente.current !== clave) return
			setDatos({ clave, data })
			onPersona?.(data.persona)
		} catch (e) {
			if (vigente.current === clave) setError({ status: e?.response?.status, mensaje: mensajeDeError(e, 'No se pudo cargar la asistencia.') })
		}
	}, [clave, pedirPersona]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => { cargar() }, [cargar])

	const d = datos?.clave === clave ? datos.data : null
	const pendientes = useMemo(() => new Set((d?.correcciones ?? []).filter((c) => c.estado === 'pendiente').map((c) => c.fecha)), [d])
	const alHacer = async (...a) => { await hacer(...a); setAviso({ aprobada: 'Corrección aprobada.', rechazada: 'Corrección rechazada.', anulada: 'Corrección anulada.', cancelada: 'Solicitud cancelada.' }[a[0]]); await cargar() }

	return (
		<>
			<Box data-ayuda="asistencia-periodo" sx={{ mb: 2 }}><Periodo {...periodo} onCambiar={onPeriodo} /></Box>
			{aviso && <Alert severity="success" role="status" sx={{ mb: 2 }} onClose={() => setAviso('')}>{aviso}</Alert>}
			{pendientes.size > 0 && propia && <Alert severity="info" sx={{ mb: 2 }}>{pendientes.size === 1 ? 'Tienes 1 corrección en espera' : `Tienes ${pendientes.size} correcciones en espera`} en este periodo. {d.quien_decide}.</Alert>}
			{d?.persona.sin_jornada.map((v) => (
				<Alert key={v.desde} severity="info" sx={{ mb: 2 }}>
					{propia ? 'No llevas' : 'No lleva'} registro de jornada {textoVigencia(v)}: {v.motivo}. En esas fechas no se marcan faltas; lo que se haya checado se muestra igual.
				</Alert>
			))}
			{d && d.persona.tipo !== 'persona' && <Alert severity="info" sx={{ mb: 2 }}>Cuenta de {d.persona.tipo === 'prueba' ? 'prueba' : 'sistema o integración'}: no se cuenta en Asistencia ni entra en su reporte.</Alert>}
			{error ? (
				<EstadoPantalla icono={error.status === 403 ? LockOutlinedIcon : ErrorOutlineIcon} titulo={error.status === 403 ? 'No puedes ver a esta persona' : 'No se pudo cargar'} descripcion={error.mensaje} accion={error.status === 403 ? null : <Button variant="outlined" onClick={cargar}>Reintentar</Button>} />
			) : (
				<>
					{d && (
						<Box data-ayuda="asistencia-cifras" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 2 }}>
							<Cifra valor={numero(d.persona.resumen.dias)} etiqueta={d.persona.resumen.dias === 1 ? 'Día con registro' : 'Días con registro'} detalle="Con entrada o salida" />
							<Cifra valor={horas(d.persona.resumen.minutos)} etiqueta="Horas registradas" detalle={d.persona.resumen.dias_con_horas === 1 ? 'De 1 día con entrada y salida' : `De ${numero(d.persona.resumen.dias_con_horas)} días con entrada y salida`} />
							<Cifra valor={numero(d.persona.resumen.sin_salida)} etiqueta={d.persona.resumen.sin_salida === 1 ? 'Día sin entrada o salida' : 'Días sin entrada o salida'} detalle={`No suman horas${enLosQueDebia(d, 'sin_salida')}`} />
							<Cifra valor={numero(d.persona.resumen.sin_registro)} etiqueta={d.persona.resumen.sin_registro === 1 ? 'Día sin registro' : 'Días sin registro'} detalle={`Sin contar descansos ni feriados${enLosQueDebia(d, 'sin_registro')}`} />
						</Box>
					)}
					<Tarjeta id="titulo-dias" data-ayuda="asistencia-dias" titulo="Día por día" sx={{ mb: 2 }}
						descripcion={`Lo que registró la app o el checador. Lo que falta no se rellena.${d?.checar.texto ? ` ${d.checar.texto}` : ''}${d && !d.persona.con_horario ? ' No hay horario por día capturado: solo se sabe que el domingo es descanso.' : ''}`}>
						{!d ? <EsqueletoTabla dentro columnas={6} /> : d.dias.length === 0
							? <EstadoPantalla dentro icono={EventNoteOutlinedIcon} titulo="Ese periodo todavía no llega" descripcion="Elige fechas de hoy hacia atrás." />
							: <TablaDias dias={d.dias} pendientes={pendientes} onVer={setDia} />}
					</Tarjeta>
					{d?.correcciones.length > 0 && (
						<Tarjeta id="titulo-correcciones" titulo="Correcciones del periodo" descripcion="También las rechazadas, canceladas y anuladas.">
							{d.correcciones.map((c) => <Correccion key={c.id} c={c} hacer={alHacer} />)}
						</Tarjeta>
					)}
				</>
			)}
			{dia && <PanelDia key={`${dia}-${version}`} fecha={dia} persona={propia ? undefined : d?.persona.nombre} pedirDatos={pedirDia} onCerrar={() => setDia(null)} hacer={alHacer} onPedir={pedirCorreccion ? setPidiendo : null} idPersona={propia ? undefined : d?.persona.id} onCambio={cargar} />}
			{pidiendo && d && (
				<DialogoPedir dia={pidiendo} persona={propia ? '' : d.persona.nombre} plazoDias={d.plazo_dias} quienDecide={d.quien_decide} porOtro={!propia} onCerrar={() => setPidiendo(null)}
					enviar={async (x) => { const { data } = await pedirCorreccion(x); setPidiendo(null); setVersion((v) => v + 1); setAviso(`Corrección pedida. ${data.espera}.`); await cargar() }} />
			)}
		</>
	)
}
DiasPersona.propTypes = {
	periodo: PropTypes.object.isRequired, onPeriodo: PropTypes.func.isRequired, pedirPersona: PropTypes.func.isRequired, pedirDia: PropTypes.func.isRequired,
	pedirCorreccion: PropTypes.func, hacer: PropTypes.func.isRequired, propia: PropTypes.bool, onPersona: PropTypes.func,
}
export default DiasPersona
