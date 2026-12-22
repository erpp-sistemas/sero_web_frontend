// Administracion › Auditoría de evidencia (/administracion/auditoria-evidencia?vista=cambios|fuera_de_la_web), 2026-12-10.
// Junta lo que era "Cambios recientes" de Operación y "Cambios fuera de la web" de Posiciones de predios, para que el
// coordinador vea solo su día a día y la auditoría quede para sistemas. Permiso auditoria_evidencia (read; exportar con
// export). Registrar un cambio fuera de la web pide además predio_posicion.update. Usa el selector de contexto de arriba.
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Box, Tab, Tabs } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores } from '../../tema/seroTheme'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { posicionesCatalogoRequest } from '../../api/posiciones'
import { EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { PanelCambios } from '../operacion/cambios'
import FueraDeLaWeb from '../operacion/posiciones/FueraDeLaWeb'
import { PanelUbicaciones } from '../operacion/ubicacionesControl'

const VISTAS = [
	{ clave: 'cambios', texto: 'Cambios desde la web' },
	{ clave: 'fuera_de_la_web', texto: 'Cambios fuera de la web' },
	{ clave: 'ubicaciones', texto: 'Control de ubicaciones' }, // revisión UX 2026-12: antes en Operación
]

const AuditoriaEvidencia = () => {
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null), [plaza, servicio, proceso])
	const [busqueda, setBusqueda] = useSearchParams()
	const vista = VISTAS.some((v) => v.clave === busqueda.get('vista')) ? busqueda.get('vista') : 'cambios'
	const puedeVer = puede('auditoria_evidencia', 'read')
	const puedeRegistrar = puede('predio_posicion', 'update')
	const [motivos, setMotivos] = useState([])
	const [version, setVersion] = useState(0)

	// Los motivos para "Registrar en el historial" son los de Posiciones de predios (solo si puede registrar).
	useEffect(() => {
		if (!contexto || !puedeRegistrar) return
		posicionesCatalogoRequest(contexto).then(({ data }) => setMotivos(data.motivos)).catch(() => setMotivos([]))
	}, [contexto, puedeRegistrar])

	let contenido
	if (cargandoPermisos) contenido = <EsqueletoTabla columnas={5} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a la auditoría de evidencia" descripcion="Pide a un administrador el permiso “Auditoría de evidencia · Ver”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior." />
	else {
		contenido = (
			<>
				<Tabs
					value={vista}
					onChange={(_, v) => setBusqueda({ vista: v }, { replace: false })}
					aria-label="Vistas de la auditoría"
					sx={{ borderBottom: `1px solid ${colores.linea}`, mb: 3, '& .MuiTab-root': { textTransform: 'none', fontSize: 14, minHeight: 44 } }}
				>
					{VISTAS.map((v) => <Tab key={v.clave} value={v.clave} label={v.texto} />)}
				</Tabs>
				{vista === 'cambios' && <PanelCambios />}
				{vista === 'ubicaciones' && <PanelUbicaciones />}
				{vista === 'fuera_de_la_web' && (
					<FueraDeLaWeb contexto={contexto} motivos={motivos} puedeCorregir={puedeRegistrar && motivos.length > 0} version={version} onCambio={() => setVersion((x) => x + 1)} />
				)}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={{ px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 }, maxWidth: 1320, mx: 'auto', bgcolor: colores.blanco, minHeight: '100%' }}>
				<EncabezadoPagina
					eyebrow="Configuración › Sistema"
					titulo="Auditoría de evidencia"
					descripcion="Quién cambió fotos, ubicaciones de visitas y posiciones de predios, desde la web o fuera de ella. Para revisar, no para la operación diaria."
				/>
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default AuditoriaEvidencia
