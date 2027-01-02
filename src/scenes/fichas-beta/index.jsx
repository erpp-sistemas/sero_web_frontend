// S18 Fichas técnicas › Fichas (beta) (/fichas-beta). Planes docs/sprints/S18-fichas-beta-plan.md y S18-rediseno-experiencia-plan.md.
// Gira alrededor de una tarea: preparar y entregar las fichas del mes. Dos pestañas, "Fichas del mes" (cómo va y los cuatro pasos) y "Entregas" (lo hecho). Formato,
// comparar con el sistema anterior y encender la generación están en Ajustes, sin pestañas: cada quien ve solo los que puede usar.
// Registro, Creación y Backup siguen igual (regla 12). Lo que se ve vive en la dirección, y los enlaces de antes siguen sirviendo.
// Donde Fichas todavía no está lista (sin formato impreso o plaza sin conectar) un aviso dice dónde sí funciona.
import { useCallback, useMemo, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Menu, MenuItem, Typography } from '@mui/material'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined'
import { leerInterruptorRequest, mesesRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import useAvisoAbierto from '../../components/avisos/useAvisoAbierto'
import { SelectorVista } from '../../components/piezas'
import useContexto from '../../hooks/useContexto'
import useDeLaPlaza from '../../hooks/useDeLaPlaza'
import useMisPermisos from '../../hooks/useMisPermisos'
import TemaSero from '../../tema/TemaSero'
import { colores, estiloPagina, letra } from '../../tema/nombres'
import { Accion } from '../tableros/gerente/piezas'
import { EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { cuandoFue, nombreMes, useLectura } from './comun'
import Comparacion from './Comparacion'
import Comparar from './Comparar'
import Entrega from './Entrega'
import Entregas from './Entregas'
import Formato from './Formato'
import Interruptor from './Interruptor'
import Mes from './Mes'
import MesAnterior from './MesAnterior'
import { dondeFunciona } from './textos'

const CERRADO = { cambiar: null, abierta: null, cuenta: null, ver: null, pagina: null, causa: null, completar: null, ficha: null, paso: null, antes: null, q: null }

/* eslint-disable react/prop-types */
const Contenido = ({ ctx, plaza, servicio, procesosServicio, puede, esSuperadmin }) => {
	const [busqueda, setBusqueda] = useSearchParams()
	const [version, setVersion] = useState(0)
	const [ancla, setAncla] = useState(null)
	const [interruptor, setInterruptor] = useState(null) // cómo está hoy la generación, para encenderla o apagarla
	const [aviso, setAviso] = useState(null)
	const poner = useCallback((cambios, { nuevo = false } = {}) => setBusqueda((previa) => {
		const p = new URLSearchParams(previa)
		Object.entries(cambios).forEach(([k, v]) => (v === null || v === undefined || v === '' ? p.delete(k) : p.set(k, String(v))))
		return p
	}, { replace: !nuevo }), [setBusqueda])
	const base = `${ctx.idPlaza}|${ctx.idServicio}`
	const meses = useLectura(`${base}|${version}`, () => mesesRequest(ctx), { base, falla: 'No se pudieron cargar los meses.' })
	const cambio = useCallback(() => setVersion((v) => v + 1), [])
	const veFormato = puede('fichas_beta_formato', 'read')
	const enciende = esSuperadmin && puede('fichas_beta', 'approve')
	const generacion = useLectura(enciende && `${base}|${version}|generacion`, () => leerInterruptorRequest(ctx), { base: `${base}|generacion` }) // si ya está encendida, el menú dice Apagar
	const pedida = busqueda.get('vista')
	const vista = pedida === 'entregas' || (pedida === 'formato' && veFormato) || (pedida === 'pruebas' && esSuperadmin) ? pedida : 'mes'
	const id = vista === 'entregas' || vista === 'pruebas' ? busqueda.get('abierta') : null
	const antes = vista === 'entregas' && /^20\d{2}-(0[1-9]|1[0-2])$/.test(busqueda.get('antes') ?? '') ? busqueda.get('antes') : null // un mes que se entregó antes de usar esta pantalla
	const abrirAnterior = (mes) => poner({ ...CERRADO, vista: 'entregas', antes: mes }, { nuevo: true })
	const irA = (v) => poner({ ...CERRADO, vista: v === 'mes' ? null : v }, { nuevo: true })
	const abrir = (v, cual) => poner({ ...CERRADO, vista: v, abierta: cual }, { nuevo: true })
	const url = { paso: busqueda.get('paso'), cuenta: busqueda.get('cuenta'), completar: busqueda.get('completar'), ficha: busqueda.get('ficha'), ver: busqueda.get('ver'), causa: busqueda.get('causa'), q: busqueda.get('q') ?? '', pagina: Math.max(1, Number(busqueda.get('pagina')) || 1) }
	const abrirInterruptor = async () => {
		setAviso(null)
		try { setInterruptor((await leerInterruptorRequest(ctx)).data) } catch (e) { setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo leer cómo está la generación.') }) }
	}
	// Lo abierto por su número no espera ni se tapa: él mismo dice si es de otra plaza.
	if (!id && !meses.data && !meses.error) return <EsqueletoTabla columnas={5} />
	if (!id && meses.data?.disponible === false) return <EstadoPantalla icono={DescriptionOutlinedIcon} titulo={`Fichas todavía no está lista para ${servicio} en ${plaza}`} descripcion={dondeFunciona(meses.data.funciona)} />

	const ajustes = [
		...(veFormato ? [['formato', 'Formato de las fichas', () => irA('formato')]] : []),
		...(esSuperadmin ? [['pruebas', 'Comparar con el sistema anterior', () => irA('pruebas')]] : []),
		...(enciende && meses.data?.meses.length ? [['encender', generacion.data?.real.encendida ? 'Apagar la generación' : 'Encender la generación', abrirInterruptor]] : []),
	]
	const enPestanas = vista === 'mes' || vista === 'entregas'
	return (
		<>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 3 }}>
				{enPestanas ? <SelectorVista vistas={[{ clave: 'mes', texto: 'Fichas del mes', ayuda: 'fichas-vista-mes' }, { clave: 'entregas', texto: 'Entregas', ayuda: 'fichas-vista-entregas' }].map((v) => ({ ...v, onClick: () => irA(v.clave) }))} actual={vista} etiqueta="Vistas de fichas" />
					: <Accion onClick={() => irA('mes')}>‹ Volver a Fichas del mes</Accion>}
				{ajustes.length > 0 && <Button data-ayuda="fichas-ajustes" startIcon={<SettingsOutlinedIcon />} aria-haspopup="menu" aria-expanded={Boolean(ancla)} onClick={(e) => setAncla(e.currentTarget)}>Ajustes</Button>}
				<Menu anchorEl={ancla} open={Boolean(ancla)} onClose={() => setAncla(null)} MenuListProps={{ 'aria-label': 'Ajustes' }}>
					{ajustes.map(([k, t, hacer]) => <MenuItem key={k} selected={k === vista} onClick={() => { setAncla(null); hacer() }}>{t}</MenuItem>)}
				</Menu>
			</Box>
			{aviso && <Alert severity={aviso.tipo} role="status" onClose={() => setAviso(null)} sx={{ mb: 2 }}>{aviso.texto}</Alert>}
			{vista === 'mes' && <Mes ctx={ctx} meses={meses} servicio={servicio} procesosServicio={procesosServicio} mes={busqueda.get('mes')} url={url} poner={poner} puede={puede} version={version} onCambio={cambio} onEncender={enciende ? abrirInterruptor : undefined} onEntrega={(x) => abrir('entregas', x)} onAnterior={abrirAnterior} />}
			{vista === 'pruebas' && (id ? <Comparacion key={id} ctx={ctx} id={id} url={url} poner={poner} puede={puede} /> : <Comparar ctx={ctx} meses={meses} servicio={servicio} procesosServicio={procesosServicio} onAbrir={(x) => abrir('pruebas', x)} />)}
			{vista === 'formato' && <Formato ctx={ctx} meses={meses} servicio={servicio} plaza={plaza} cambiar={busqueda.get('cambiar') === '1'} poner={poner} puede={puede} onCambio={cambio} />}
			{vista === 'entregas' && (id ? <Entrega key={id} ctx={ctx} id={id} url={url} poner={poner} puede={puede} /> : antes ? <MesAnterior key={antes} ctx={ctx} mes={antes} url={url} poner={poner} puede={puede} /> : <Entregas ctx={ctx} onAbrir={(x) => abrir('entregas', x)} onAnterior={abrirAnterior} />)}
			{interruptor && (
				<Interruptor ctx={ctx} real={interruptor.real} meses={meses.data?.meses ?? []} siguiente={interruptor.folio_siguiente} onCerrar={(si) => {
					setInterruptor(null)
					if (si) { setAviso({ tipo: 'success', texto: interruptor.real.encendida ? 'La generación quedó apagada.' : 'La generación quedó encendida.' }); cambio() }
				}}>
					{interruptor.real.encendida && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>La encendió {interruptor.real.quien} el {cuandoFue(interruptor.real.cuando)}, desde {nombreMes(interruptor.real.desde_mes)}.</Typography>}
				</Interruptor>
			)}
		</>
	)
}
/* eslint-enable react/prop-types */

const FichasBeta = () => {
	const { puede, cargando, error, idRol } = useMisPermisos()
	const { plaza, servicio } = useContexto()
	const { listo, nota } = useAvisoAbierto() // desde un aviso o el Inicio: elige su plaza y servicio
	const ctx = useMemo(() => (plaza && servicio ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio } : null), [plaza, servicio])
	const deOtra = useDeLaPlaza(listo ? ctx : null) // lo abierto es de otra plaza o servicio: se regresa al inicio
	let contenido
	if (cargando || !listo) contenido = <EsqueletoTabla columnas={5} />
	else if (error) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puede('fichas_beta', 'read')) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a Fichas (beta)" descripcion="Pide a un administrador el permiso “Fichas (beta) · Ver”." />
	else if (nota) contenido = <EstadoPantalla icono={DescriptionOutlinedIcon} titulo="Esa entrega es de otra plaza" descripcion="Ya no la tienes asignada. Pide a un administrador que te la asigne en Usuarios." />
	else if (!ctx) contenido = <EstadoPantalla icono={DescriptionOutlinedIcon} titulo="Elige plaza y servicio" descripcion="Usa el selector del menú. Los procesos se eligen aquí." />
	else if (deOtra) contenido = <Navigate to="/fichas-beta" replace />
	else contenido = <Contenido key={`${ctx.idPlaza}|${ctx.idServicio}`} ctx={ctx} plaza={plaza.nombre_plaza} servicio={servicio.nombre_servicio} procesosServicio={servicio.procesos ?? []} puede={puede} esSuperadmin={idRol === 1} />
	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina eyebrow="Fichas técnicas · beta" titulo="Fichas" descripcion={`Prepara y entrega las fichas de los pagos válidos${servicio ? ` de ${servicio.nombre_servicio}` : ''}.`} />
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default FichasBeta
