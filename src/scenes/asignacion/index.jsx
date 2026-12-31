// S15 Asignación › Asignación (beta) (/asignacion): etapas a, b, c y d (plan docs/sprints/S15-asignacion-beta-plan.md).
// Gestores (su carga; el panel de cada uno quita y reasigna), Asignar (por colonia, mapa, lista o Excel, a uno o repartido) y Movimientos (bitácora con Deshacer).
// Asignación › Manual y Administrador de cuentas siguen igual. Lo que se ve vive en la dirección. Permisos asignacion_beta.*.
import { useCallback, useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Box, Button } from '@mui/material'
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { gestoresRequest, opcionesRequest } from '../../api/asignacionBeta'
import { SelectorVista } from '../../components/piezas'
import useContexto from '../../hooks/useContexto'
import useDeLaPlaza from '../../hooks/useDeLaPlaza'
import useDiasPagos from '../../hooks/useDiasPagos'
import useMisPermisos from '../../hooks/useMisPermisos'
import TemaSero from '../../tema/TemaSero'
import { estiloPagina } from '../../tema/nombres'
import PanelLateral from '../tableros/gerente/PanelLateral'
import { EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import Asignar from './Asignar'
import Cambio from './Cambio'
import Gestores from './Gestores'
import Movimientos from './Movimientos'
import PanelGestor from './PanelGestor'
import { SIN_TOCAR, SIN_TOCAR_INICIAL, useLectura } from './comun'

const entero = (t) => (/^[1-9]\d{0,8}$/.test(t ?? '') ? Number(t) : null)
const ORDENES = ['nombre', 'alcanza_dias', 'asignadas', 'vencidas', 'sin_tocar', 'visitas_por_dia']

const Contenido = ({ ctx, puede }) => { // eslint-disable-line react/prop-types
	const [busqueda, setBusqueda] = useSearchParams()
	const location = useLocation()
	const navigate = useNavigate()
	const poner = useCallback((cambios, { nuevo = false } = {}) => setBusqueda((previa) => {
		const p = new URLSearchParams(previa)
		Object.entries(cambios).forEach(([k, v]) => (v === null || v === undefined || v === '' ? p.delete(k) : p.set(k, String(v))))
		return p
	}, { replace: !nuevo, state: nuevo ? { paso: true } : undefined }), [setBusqueda])
	// El reparto y "Qué va a cambiar" son pasos: Atrás del navegador y el botón de volver regresan por el mismo camino.
	const dejarPaso = (cambios) => (location.state?.paso ? navigate(-1) : poner(cambios))
	const preferencia = useDiasPagos(ctx) // eslint-disable-line react/prop-types
	const [version, setVersion] = useState(0)
	const huboCambio = useCallback(() => setVersion((v) => v + 1), [])
	const puedeAsignar = puede('asignacion_beta', 'create')
	const pedida = busqueda.get('vista')
	const vista = pedida === 'movimientos' || (pedida === 'asignar' && puedeAsignar) ? pedida : 'gestores'
	const sinTocar = SIN_TOCAR.includes(Number(busqueda.get('sin_tocar'))) ? Number(busqueda.get('sin_tocar')) : SIN_TOCAR_INICIAL
	const pagina = entero(busqueda.get('pagina')) ?? 1
	const gestor = busqueda.get('gestor') === 'todos' ? 'todos' : entero(busqueda.get('gestor'))
	const movimiento = entero(busqueda.get('movimiento'))
	const [campo, sentido] = (busqueda.get('orden') ?? '').split('.')
	const base = `${ctx.idPlaza}|${ctx.idServicio}` // eslint-disable-line react/prop-types
	const { dias } = preferencia

	const carga = useLectura(dias && vista === 'gestores' ? `${base}|${dias}|${sinTocar}|${version}` : null, () => gestoresRequest(ctx, dias, sinTocar), { base, falla: 'No se pudo cargar la carga de los gestores.' })
	const opciones = useLectura(base, () => opcionesRequest(ctx), { base, falla: 'No se pudieron cargar los gestores y las tareas.' })
	const irA = (v) => poner({ vista: v === 'gestores' ? null : v, gestor: null, atajo: null, movimiento: null, pagina: null, lote: null, reparto: null }, { nuevo: true })
	const vistas = [{ clave: 'gestores', texto: 'Gestores', ayuda: 'asignacion-vista-gestores' }, ...(puedeAsignar ? [{ clave: 'asignar', texto: 'Asignar', ayuda: 'asignacion-vista-asignar' }] : []), { clave: 'movimientos', texto: 'Movimientos', ayuda: 'asignacion-movimientos' }].map((v) => ({ ...v, onClick: () => irA(v.clave) }))

	return (
		<>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'space-between', mb: 3 }}>
				<SelectorVista vistas={vistas} actual={vista} etiqueta="Vistas de asignación" />
				{puedeAsignar && vista === 'gestores' && <Button variant="contained" data-ayuda="asignacion-asignar" onClick={() => irA('asignar')}>Asignar cuentas</Button>}
			</Box>
			{vista === 'gestores' && (
				<Gestores lectura={carga} preferencia={preferencia} sinTocar={sinTocar} onSinTocar={(n) => poner({ sin_tocar: n === SIN_TOCAR_INICIAL ? null : n })}
					orden={ORDENES.includes(campo) ? [campo, sentido === 'asc' ? 'asc' : 'desc'] : ['asignadas', 'desc']} onOrden={(c, s) => poner({ orden: `${c}.${s}` })}
					onAbrir={(id, atajo) => poner({ gestor: id, atajo: atajo ?? null, pagina: null })} />
			)}
			{vista === 'asignar' && (
				<Asignar ctx={ctx} dias={dias} opciones={opciones.data} errorOpciones={opciones.error} modo={['mapa', 'lista', 'excel'].includes(busqueda.get('modo')) ? busqueda.get('modo') : 'colonia'} onModo={(m) => poner({ modo: m === 'colonia' ? null : m })}
					enReparto={busqueda.get('reparto') === '1'} onReparto={(si) => (si ? poner({ reparto: 1 }, { nuevo: true }) : dejarPaso({ reparto: null }))} onSinReparto={() => poner({ reparto: null })}
					cuentasIniciales={(busqueda.get('cuentas') ?? '').slice(0, 2000).split(',').filter(Boolean).join('\n')} idLote={entero(busqueda.get('lote'))} onLote={(id) => (id ? poner({ lote: id }, { nuevo: true }) : dejarPaso({ lote: null }))} puede={puede} onCambio={huboCambio} />
			)}
			{vista === 'movimientos' && <Movimientos ctx={ctx} pagina={pagina} onPagina={(p) => poner({ pagina: p > 1 ? p : null })} onAbrir={(id) => poner({ movimiento: id })} version={version} />}
			{vista === 'gestores' && gestor && (
				<PanelGestor key={`${base}|${gestor}`} ctx={ctx} idGestor={gestor} dias={dias} sinTocar={sinTocar} atajo={busqueda.get('atajo') ?? ''} pagina={pagina} onUrl={poner} opciones={opciones.data} puede={puede} onCambio={huboCambio}
					onCerrar={() => poner({ gestor: null, atajo: null, pagina: null })} />
			)}
			{vista === 'movimientos' && movimiento && (
				<PanelLateral titulo={`Movimiento ${movimiento}`} onCerrar={() => poner({ movimiento: null })}><Cambio key={movimiento} ctx={ctx} id={movimiento} puede={puede} onCambio={huboCambio} /></PanelLateral>
			)}
		</>
	)
}

const AsignacionBeta = () => {
	const { puede, cargando, error } = useMisPermisos()
	const { plaza, servicio } = useContexto()
	const ctx = useMemo(() => (plaza && servicio ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio } : null), [plaza, servicio])
	const deOtra = useDeLaPlaza(ctx) // "Qué va a cambiar" o las cuentas de un enlace son de otra plaza o servicio: se regresa al inicio
	let contenido
	if (cargando) contenido = <EsqueletoTabla columnas={6} />
	else if (error) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puede('asignacion_beta', 'read')) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a Asignación (beta)" descripcion="Pide a un administrador el permiso “Asignación (beta) · Ver”." />
	else if (!ctx) contenido = <EstadoPantalla icono={AssignmentIndOutlinedIcon} titulo="Elige plaza y servicio" descripcion="Usa el selector del menú. El proceso no importa: aquí se ve todo el servicio." />
	else if (deOtra) contenido = <Navigate to="/asignacion" replace />
	else contenido = <Contenido key={`${ctx.idPlaza}|${ctx.idServicio}`} ctx={ctx} puede={puede} />
	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina eyebrow="Asignación · beta" titulo="Asignación" descripcion={`Quién tiene qué cuentas${servicio ? ` de ${servicio.nombre_servicio}` : ''}, a quién le caben más y qué cambia antes de guardar.`} />
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default AsignacionBeta
