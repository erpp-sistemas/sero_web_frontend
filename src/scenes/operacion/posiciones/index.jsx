// S05-H5.14 Operación › Posiciones de predios (/operacion/posiciones?vista=…). Plan:
// docs/sprints/S05-H5.14-posiciones-predio-plan.md. La posición oficial del predio es latitud/longitud de
// domicilio_contribuyente: la app la muestra a los gestores. Se corrige solo desde aquí, con historial y "Deshacer".
// Permisos predio_posicion.* (ver, corregir, carga masiva, exportar). Usa plaza y servicio del selector de arriba.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Box, Skeleton, Tab, Tabs } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import TemaSero from '../../../tema/TemaSero'
import { colores } from '../../../tema/seroTheme'
import useMisPermisos from '../../../hooks/useMisPermisos'
import useContexto from '../../../hooks/useContexto'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { posicionesCatalogoRequest, posicionesConteosRequest } from '../../../api/posiciones'
import { EncabezadoPagina, EstadoPantalla } from '../../usuarios/componentes/comunes'
import BuscarCuenta from './BuscarCuenta'
import ListaPosiciones from './ListaPosiciones'
import CargaPosiciones from './CargaPosiciones'
import FueraDeLaWeb from './FueraDeLaWeb'

const VISTAS = [
	{ clave: 'buscar', texto: 'Buscar cuenta' },
	{ clave: 'sin_posicion', texto: 'Sin posición', lista: true },
	{ clave: 'aproximadas', texto: 'Aproximadas', lista: true },
	{ clave: 'fuera_del_area', texto: 'Fuera del área', lista: true },
	{ clave: 'carga', texto: 'Carga masiva', permisos: ['create', 'update'] },
	// Siempre visible para quien puede ver, con su número aunque sea (0).
	{ clave: 'fuera_de_la_web', texto: 'Cambios fuera de la web', lista: true },
]
const numero = (n) => new Intl.NumberFormat('es-MX').format(n)

const Posiciones = () => {
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	// La posición es de plaza + servicio; el proceso solo lo usa la descarga de la plantilla (cola de Descargas).
	const contexto = useMemo(() => (plaza && servicio ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso?.id_proceso } : null), [plaza, servicio, proceso])
	const [busqueda, setBusqueda] = useSearchParams()
	const vista = VISTAS.some((v) => v.clave === busqueda.get('vista')) ? busqueda.get('vista') : 'buscar'
	const [catalogo, setCatalogo] = useState(null)
	const [errorCatalogo, setErrorCatalogo] = useState(null)
	const puedeVer = puede('predio_posicion', 'read')
	const [conteos, setConteos] = useState(null)
	// Sube con cada cambio (corregir, deshacer, sugerencias, cargas, registrar externos): las pestañas recargan sus datos
	// y los contadores se vuelven a pedir. También se piden al cambiar de pestaña.
	const [version, setVersion] = useState(0)

	const cargarConteos = useCallback(() => {
		if (!contexto || !puedeVer) return
		posicionesConteosRequest(contexto).then(({ data }) => setConteos(data)).catch(() => setConteos(null))
	}, [contexto, puedeVer])
	useEffect(() => { cargarConteos() }, [cargarConteos, vista, version])
	const huboCambio = useCallback(() => setVersion((v) => v + 1), [])

	useEffect(() => {
		if (!contexto || !puedeVer) return
		setErrorCatalogo(null)
		posicionesCatalogoRequest(contexto)
			.then(({ data }) => setCatalogo(data))
			.catch((e) => setErrorCatalogo({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudo abrir la pantalla.') }))
	}, [contexto, puedeVer])

	const cambiarVista = (_, v) => {
		const p = new URLSearchParams()
		p.set('vista', v)
		setBusqueda(p, { replace: false })
	}

	let contenido
	if (cargandoPermisos) contenido = <Skeleton variant="rectangular" height={300} sx={{ borderRadius: '4px' }} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a las posiciones de predios" descripcion="Pide a un administrador el permiso “Operación › Posiciones de predios”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza y servicio" descripcion="Usa el selector de la barra superior. El proceso no importa: la posición es del predio." />
	else if (errorCatalogo) {
		contenido = (
			<EstadoPantalla
				icono={errorCatalogo.status === 403 ? LockOutlinedIcon : ErrorOutlineIcon}
				titulo={errorCatalogo.status === 409 ? 'Operación aún no está disponible en esta plaza' : 'No se pudo abrir la pantalla'}
				descripcion={errorCatalogo.mensaje}
			/>
		)
	} else if (!catalogo) contenido = <Skeleton variant="rectangular" height={300} sx={{ borderRadius: '4px' }} />
	else {
		const comunes = { contexto, motivos: catalogo.motivos, puedeCorregir: puede('predio_posicion', 'update'), version, onCambio: huboCambio }
		const etiqueta = (v) => (v.lista && conteos?.[v.clave] && conteos[v.clave].total !== null && conteos[v.clave].total !== undefined ? `${v.texto} (${numero(conteos[v.clave].total)})` : v.texto)
		contenido = (
			<>
				<Tabs value={vista} onChange={cambiarVista} aria-label="Vistas de posiciones" variant="scrollable" sx={{ borderBottom: `1px solid ${colores.linea}`, mb: 3, '& .MuiTab-root': { textTransform: 'none', fontSize: 14, minHeight: 44 } }}>
					{VISTAS.filter((v) => !v.permisos || v.permisos.some((a) => puede('predio_posicion', a))).map((v) => <Tab key={v.clave} value={v.clave} label={etiqueta(v)} />)}
				</Tabs>
				{vista === 'buscar' && <BuscarCuenta {...comunes} />}
				{vista === 'carga' && (puede('predio_posicion', 'create') || puede('predio_posicion', 'update')) && (
					<CargaPosiciones {...comunes} puedeCargar={puede('predio_posicion', 'create')} puedeExportar={puede('predio_posicion', 'export')} />
				)}
				{vista === 'fuera_de_la_web' && <FueraDeLaWeb {...comunes} />}
				{VISTAS.find((v) => v.clave === vista)?.lista && vista !== 'fuera_de_la_web' && (
					<ListaPosiciones key={vista} tipo={vista} {...comunes} puedeExportar={puede('predio_posicion', 'export')} />
				)}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={{ px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 }, maxWidth: 1320, mx: 'auto', bgcolor: colores.blanco, minHeight: '100%' }}>
				<EncabezadoPagina
					eyebrow="Operación · beta"
					titulo="Posiciones de predios"
					descripcion={`La posición oficial de cada predio${servicio ? ` de ${servicio.nombre_servicio}` : ''}: la que ve la app de los gestores. Corrígela aquí, con motivo e historial.`}
				/>
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default Posiciones
