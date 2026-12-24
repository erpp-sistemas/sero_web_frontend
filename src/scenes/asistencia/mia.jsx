// S14-a1 Mi asistencia: cada persona ve solo lo suyo (el servidor toma la persona de la sesión) y puede pedir correcciones.
import { useSearchParams } from 'react-router-dom'
import { Box, Skeleton } from '@mui/material'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import TemaSero from '../../tema/TemaSero'
import { estiloPagina } from '../../tema/nombres'
import useMisPermisos from '../../hooks/useMisPermisos'
import { cancelarMiCorreccionRequest, miAsistenciaRequest, miDiaRequest, pedirMiCorreccionRequest } from '../../api/asistencia'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import DiasPersona from './componentes/DiasPersona'
import { periodoDe } from './componentes/utilidades'

const cancelar = (paso, c) => cancelarMiCorreccionRequest(c.id)

const MiAsistencia = () => {
	const [busqueda, setBusqueda] = useSearchParams()
	const { puede, cargando } = useMisPermisos()
	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina titulo="Mi asistencia" descripcion="Tus entradas y salidas, tal como se registraron, y tus correcciones. Si un día está mal, ábrelo y pide que se corrija." />
				{cargando ? <Skeleton variant="rounded" height={240} aria-label="Cargando" /> : !puede('mi_asistencia', 'read')
					? <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes permiso para esta pantalla" descripcion="Pide a un administrador el permiso de Mi asistencia." />
					: <DiasPersona propia periodo={periodoDe(busqueda, 'mes')} onPeriodo={(p) => setBusqueda(p, { replace: true })} pedirPersona={miAsistenciaRequest} pedirDia={miDiaRequest} pedirCorreccion={pedirMiCorreccionRequest} hacer={cancelar} />}
			</Box>
		</TemaSero>
	)
}
export default MiAsistencia
