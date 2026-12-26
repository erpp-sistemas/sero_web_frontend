// S02-H2.1: armazón de la web (menú lateral + barra superior) con el tema nuevo.
// El contenido (las pantallas) queda fuera de <TemaSero>: las pantallas viejas siguen con el tema de src/theme.js.
import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'
import { Box, useMediaQuery, useTheme } from '@mui/material'
import TemaSero from '../../tema/TemaSero'
import { seroTheme } from '../../tema/seroTheme'
import Hoja from '../../tema/Hoja' // S13
import { ContextoHoja, hojaDe } from '../../tema/hojas'
import { puedeElegirTema, useModo } from '../../tema/modo'
import { colores, fuentes } from '../../tema/nombres'
import MenuLateral from './MenuLateral'
import BarraSuperior from './BarraSuperior'
import { guardarCompacto, leerCompacto } from './menuPersona' // S13-2a
import Volver from './Volver' // regla general del camino de vuelta
import Carga from '../carga/Carga' // S21
import { pagina } from '../carga/pagina'
import { misPreferenciasRequest, recordarTema } from '../../api/miCuenta' // S20
import useMenusUsuario from '../../hooks/useMenusUsuario'
import useMisPermisos from '../../hooks/useMisPermisos'
import NavConfiguracion from '../configuracion/NavConfiguracion' // S07-e
import { ContextoPantallas } from '../configuracion/contextoPantallas'
import { AVISOS, ENTRADA_BUSCADOR, seccionesVisibles, totalPantallas } from '../configuracion/secciones'

const SidebarMap = pagina(() => import('../../scenes/global/SidebarMap')) // S21: el menú del mapa trae la librería de mapas

// S14-a1: quien solo tiene "Mi asistencia" (rol "Solo Mi asistencia") no ve nada más: ni los grupos fijos ni la portada. A los demás no les cambia nada.
const MIA = '/mi-asistencia'
const MI_CUENTA = '/mi-cuenta'
const esSoloMia = (permisos) => permisos.has('mi_asistencia.read') && [...permisos].every((p) => p.startsWith('mi_asistencia.') || p.startsWith('mi_cuenta.')) // S20: también su cuenta

const Armazon = ({ children }) => {
	const location = useLocation()
	const usuario = useSelector((state) => state.user)
	const mapa = useSelector((state) => state.plaza_mapa)
	const enMapa = location.pathname === `/map/${mapa.place_id}`
	// S13: hoja de la pantalla (tema del contenido y de lo que se abre desde ella). El menú y la barra van aparte.
	// Las pantallas listas para oscuro siguen el tema que eligió la persona; el mapa de una plaza va todo en claro.
	const { modo, reconocer, adoptar } = useModo()
	const hoja = hojaDe(location.pathname) ?? modo
	const marco = enMapa ? 'claro' : modo
	const temaViejo = useTheme().palette // el de src/theme.js
	const esMovil = useMediaQuery(seroTheme.breakpoints.down('md'))

	const { grupos, cargando, error } = useMenusUsuario(usuario.user_id)
  const { puede, tiene, idRol, permisos, cargando: cargandoPermisos } = useMisPermisos()
	const soloMia = esSoloMia(permisos)
	const conCuenta = tiene('mi_cuenta.read')
	useEffect(() => {
		if (cargandoPermisos || !usuario.user_id) return undefined
		const puedeElegir = puedeElegirTema(idRol)
		reconocer(usuario.user_id, puedeElegir, conCuenta ? recordarTema : null)
		if (!conCuenta || !puedeElegir) return undefined
		// S20: el tema guardado en su cuenta. Si no se puede leer, se queda el de este navegador.
		let vigente = true
		misPreferenciasRequest().then(({ data }) => { if (vigente && data.tema) adoptar(usuario.user_id, data.tema) }).catch(() => {})
		return () => { vigente = false }
	}, [cargandoPermisos, idRol, conCuenta, usuario.user_id, reconocer, adoptar])
  const dispositivos = tiene('dispositivos.update') && [1, 4].includes(idRol)
  const seguimiento = puede('seguimiento', 'read')
  const sos = tiene('sos.read') && [1, 4].includes(idRol)
  const publicServices = tiene('servicios_publicos.read') && [1, 4].includes(idRol)
  const formularios = tiene('formularios.publish.global')
  const gruposVisibles = useMemo(() => {
    const visibles = grupos.map((g) => ({ ...g, items: g.items.filter((item) =>
      !['/formularios-moviles', 'formularios-moviles', '/catalogos-formularios', 'catalogos-formularios', '/map-list', 'map-list'].includes(item.ruta)) }))
    if (formularios) {
      // S07-d: el grupo se busca por su recurso ("manager"), no por su nombre: se renombró a "Configuración" (V028) y
      // por eso salía aparte un grupo "MANAGER". Si la persona no ve esa sección, se crea con el nombre de hoy.
      const manager = visibles.find((g) => g.recurso === 'manager' || g.nombre.trim().toLowerCase() === 'manager')
      const item = { id: 'formularios-moviles', nombre: 'Formularios móviles', icono: 'DynamicForm',
        ruta: '/formularios-moviles', grupo: manager?.nombre || 'Configuración' }
      const catalogs = { id: 'catalogos-formularios', nombre: 'Catálogos de formularios', icono: 'ListAlt',
        ruta: '/catalogos-formularios', grupo: manager?.nombre || 'Configuración' }
      if (manager) manager.items.push(item, catalogs)
      else visibles.push({ id: 'manager-formularios', nombre: 'Configuración', icono: 'ManageAccounts', items: [item, catalogs] })
    }
    if (dispositivos) visibles.push({ id: 'dispositivos', nombre: 'Dispositivos', icono: 'PhoneAndroid', items: [
      { id: 'dispositivos-autorizados', nombre: 'Dispositivos autorizados', icono: 'PhoneAndroid', ruta: '/dispositivos', grupo: 'Dispositivos' },
    ] })
    if (seguimiento) visibles.push({
      id: 'seguimiento', nombre: 'Seguimiento', icono: 'MyLocation', items: [
        { id: 'seguimiento-gestores', nombre: 'Seguimiento de gestores', icono: 'MyLocation', ruta: '/seguimiento', grupo: 'Seguimiento' },
      ],
    })
    if (publicServices) visibles.push({ id: 'servicios-publicos', nombre: 'Servicios Públicos', icono: 'Public', items: [
      { id: 'incidencias-publicas', nombre: 'Incidencias y catálogo', icono: 'Public', ruta: '/servicios-publicos', grupo: 'Servicios Públicos' },
    ] })
    if (sos) visibles.push({ id: 'sos', nombre: 'SOS', icono: 'Warning', items: [
      { id: 'alertas-sos', nombre: 'Alertas SOS', icono: 'Warning', ruta: '/sos', grupo: 'SOS' },
    ] })
    if (soloMia) return visibles.filter((g) => g.items.length > 0)
    visibles.push({ id: 'ser0-space', nombre: 'Ser0 Space', icono: 'Map', items: [
      { id: 'ser0-space-mapas', nombre: 'Mapa de plazas', icono: 'Map', ruta: '/map-list', grupo: 'Ser0 Space' },
    ] })
    visibles.push({ id: 'soporte', nombre: 'Soporte', icono: 'HelpOutline', items: [
      { id: 'centro-soporte', nombre: 'Centro de soporte', icono: 'HelpOutline', ruta: '/soporte', grupo: 'Soporte' },
    ] })
    return visibles.filter((g) => g.items.length > 0)
  }, [grupos, seguimiento, formularios, sos, publicServices, dispositivos, soloMia])
  const conEnvios = tiene('avisos_envios.read') // S20-c: Configuración › Avisos no está en el menú lateral
  const pantallasVisibles = useMemo(() => [...gruposVisibles.flatMap((g) => g.items), ...(conEnvios ? [AVISOS] : [])], [gruposVisibles, conEnvios])
	// S07-e: Configuración. Secciones que la persona ve (salen de su menú) y la barra interna si hay más de una pantalla.
	const secciones = useMemo(() => seccionesVisibles(pantallasVisibles), [pantallasVisibles])
	const contexto = useMemo(
		() => ({ pantallas: pantallasVisibles, cargando: cargando || cargandoPermisos, error }),
		[pantallasVisibles, cargando, cargandoPermisos, error],
	)
	const conNav = !enMapa && !contexto.cargando && totalPantallas(secciones) >= 2
	// Ctrl+K también encuentra la portada de Configuración.
	const pantallasBuscador = useMemo(
		() => (secciones.length ? [...pantallasVisibles, ENTRADA_BUSCADOR] : pantallasVisibles),
		[pantallasVisibles, secciones],
	)
	const [cerrado, setCerrado] = useState(() => leerCompacto(usuario.user_id))
	useEffect(() => setCerrado(leerCompacto(usuario.user_id)), [usuario.user_id])
	const [abiertoMovil, setAbiertoMovil] = useState(false)

	const alternar = () => {
		guardarCompacto(usuario.user_id, !cerrado)
		setCerrado(!cerrado)
	}
	const cerrarMovil = useCallback(() => setAbiertoMovil(false), [])

	return (
		// overflow "clip" (no "hidden"): con "hidden" el navegador podía desplazar todo el armazón de lado al enfocar algo (p. ej. el mapa).
		<Box className="app" sx={{ height: '100vh', overflow: 'hidden', '@supports (overflow: clip)': { overflow: 'clip' }, bgcolor: temaViejo.background.default }}>
			{enMapa ? (
				<Carga espera={null} aviso={null}>
					<SidebarMap isSidebar />
				</Carga>
			) : (
				<ContextoHoja.Provider value={marco}>
					<TemaSero>
						<MenuLateral
							grupos={gruposVisibles}
							cargando={cargando}
							error={error}
							cerrado={cerrado}
							onAlternar={alternar}
							esMovil={esMovil}
							abiertoMovil={abiertoMovil}
							onCerrarMovil={cerrarMovil}
						/>
					</TemaSero>
				</ContextoHoja.Provider>
			)}
			{/* Barra superior fija (2026-12-22, regla en docs/DESIGN.md): va FUERA de lo que se desplaza, no con "sticky". Así nada
			    pasa por debajo de ella, no compite en capas con mapas, menús o diálogos, y lo que una pantalla fije con top: 0
			    queda justo debajo. Lo que se desplaza sigue siendo main.content. */}
			<Box sx={{ flex: 1, minWidth: 0, height: '100vh', display: 'flex', flexDirection: 'column' }}>
				<ContextoHoja.Provider value={marco}>
					<TemaSero>
						<BarraSuperior pantallas={pantallasBuscador} esMovil={esMovil} onAbrirMenu={() => setAbiertoMovil(true)} />
					</TemaSero>
				</ContextoHoja.Provider>
				{/* --sero-nav-config: alto de la barra de Configuración, para las tablas que miden contra la ventana. */}
				<Box
					component="main"
					className="content"
					data-tema={hoja}
					sx={{
						'&.content': { flex: 1, minHeight: 0, height: 'auto', overflow: 'auto', ...(hoja === 'anterior' ? {} : { fontFamily: fuentes.texto }) },
						// La hoja pone su propio fondo y letra: los del tema viejo en las pantallas que no cambian (los mismos que heredaban).
						...(hoja === 'anterior' ? { bgcolor: temaViejo.background.default, color: temaViejo.text.primary } : { bgcolor: colores.lienzo, color: colores.tinta }),
						// 16px de aire arriba con un espaciador, no con padding: el padding también correría lo que se fija con top: 0.
						...(enMapa ? {} : { '&::before': { content: '""', display: 'block', height: '16px' } }),
						'--sero-nav-config': conNav ? '88px' : '0px',
					}}
				>
					<Hoja hoja={hoja}>
						{conNav && (
							<TemaSero>
								<NavConfiguracion secciones={secciones} />
							</TemaSero>
						)}
						<TemaSero>
							<Volver />
						</TemaSero>
						<ContextoPantallas.Provider value={contexto}>{soloMia && ![MIA, MI_CUENTA].includes(location.pathname) ? <Navigate to={MIA} replace /> : children}</ContextoPantallas.Provider>
					</Hoja>
				</Box>
			</Box>
		</Box>
	)
}

Armazon.propTypes = { children: PropTypes.node }

export default Armazon
