// S14-a1 Asistencia (beta): una persona, para su encargado o RH.
import { useCallback, useState } from 'react'
import { Link as RouterLink, useParams, useSearchParams } from 'react-router-dom'
import { Alert, Box, Link, Skeleton } from '@mui/material'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores, estiloPagina } from '../../tema/nombres'
import useMisPermisos from '../../hooks/useMisPermisos'
import { asistenciaDiaRequest, asistenciaPersonaRequest, pedirCorreccionRequest } from '../../api/asistencia'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import DiasPersona from './componentes/DiasPersona'
import { hacerPaso } from './componentes/pasos'
import { periodoDe } from './componentes/utilidades'

const PersonaAsistencia = () => {
	const id = Number(useParams().id)
	const [busqueda, setBusqueda] = useSearchParams()
	const { puede, cargando, idUsuario } = useMisPermisos()
	const [persona, setPersona] = useState(null)
	const pedirPersona = useCallback((p) => asistenciaPersonaRequest(id, p), [id])
	const pedirDia = useCallback((f) => asistenciaDiaRequest(id, f), [id])
	const propia = id === idUsuario
	const p = persona?.id === id ? persona : null
	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<Link component={RouterLink} to={`/asistencia-beta?${busqueda}`} underline="hover" sx={{ display: 'inline-block', mb: 1, color: colores.accion, fontWeight: 500 }}>‹ Asistencia</Link>
				<EncabezadoPagina titulo={p?.nombre ?? 'Asistencia de una persona'} descripcion={p ? [p.puesto ?? p.rol, p.area && `Área de ${p.area}`, p.jefe ? `Encargado: ${p.jefe}` : 'Sin jefe capturado'].filter(Boolean).join('. ') : ' '} />
				{cargando ? <Skeleton variant="rounded" height={240} aria-label="Cargando" /> : !puede('asistencia_beta', 'read')
					? <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes permiso para esta pantalla" descripcion="Pide a un administrador el permiso de Asistencia (beta)." />
					: (
						<>
							{propia && <Alert severity="info" sx={{ mb: 2 }}>Esta es tu propia asistencia: tus correcciones se piden en Mi asistencia y las decide otra persona.</Alert>}
							{p && p.tipo === 'persona' && !p.activo && !p.baja && <Alert severity="info" sx={{ mb: 2 }}>{p.baja_desconocida ? `Esta persona está dada de baja con fecha desconocida: ${p.baja_desconocida.replace(/\.$/, '')}.` : 'Esta cuenta está apagada, pero no tiene fecha de baja.'} Los días después de que se fue salen como Sin registro.{puede('usuarios', 'deactivate') && <> <Link component={RouterLink} to={`/usuarios/${id}`}>Capturar la fecha de baja</Link></>}</Alert>}
							<DiasPersona periodo={periodoDe(busqueda, 'quincena')} onPeriodo={(x) => setBusqueda(x, { replace: true })} pedirPersona={pedirPersona} pedirDia={pedirDia} hacer={hacerPaso} onPersona={setPersona}
								pedirCorreccion={!propia && puede('asistencia_correccion', 'create') ? (x) => pedirCorreccionRequest({ ...x, id_usuario: id }) : undefined} />
						</>
					)}
			</Box>
		</TemaSero>
	)
}
export default PersonaAsistencia
