// S18 Fichas técnicas › Fichas (beta) (/fichas-beta). Plan docs/sprints/S18-fichas-beta-plan.md.
// Genera las fichas técnicas desde Pagos válidos (beta), sin Excel. Mes (qué hay, completar lo que falta, porcentaje, probar y generar), Pruebas
// (la comparación contra lo entregado), Entregas (folios, PDF, cierre, corrección e historial) y Formato (cómo se ve la ficha, con permiso propio). Registro, Creación y Backup siguen igual (regla 12). Lo que se ve vive en la dirección.
// Donde Fichas todavía no está lista (sin formato impreso o plaza sin conectar) no hay ninguna de las cuatro: un aviso dice dónde sí funciona.
import { useCallback, useMemo, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { Box } from '@mui/material'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { mesesRequest } from '../../api/fichasBeta'
import useAvisoAbierto from '../../components/avisos/useAvisoAbierto'
import { SelectorVista } from '../../components/piezas'
import useContexto from '../../hooks/useContexto'
import useDeLaPlaza from '../../hooks/useDeLaPlaza'
import useMisPermisos from '../../hooks/useMisPermisos'
import TemaSero from '../../tema/TemaSero'
import { estiloPagina } from '../../tema/nombres'
import { EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { useLectura } from './comun'
import Comparacion from './Comparacion'
import Entrega from './Entrega'
import Entregas from './Entregas'
import Formato from './Formato'
import Mes from './Mes'
import Pruebas from './Pruebas'
import { dondeFunciona } from './textos'

const Contenido = ({ ctx, plaza, servicio, procesosServicio, puede, esSuperadmin }) => { // eslint-disable-line react/prop-types
	const [busqueda, setBusqueda] = useSearchParams()
	const [version, setVersion] = useState(0)
	const poner = useCallback((cambios, { nuevo = false } = {}) => setBusqueda((previa) => {
		const p = new URLSearchParams(previa)
		Object.entries(cambios).forEach(([k, v]) => (v === null || v === undefined || v === '' ? p.delete(k) : p.set(k, String(v))))
		return p
	}, { replace: !nuevo }), [setBusqueda])
	const base = `${ctx.idPlaza}|${ctx.idServicio}`
	const meses = useLectura(`${base}|${version}`, () => mesesRequest(ctx), { base, falla: 'No se pudieron cargar los meses.' })
	const veFormato = puede('fichas_beta_formato', 'read')
	const vista = ['pruebas', 'entregas', ...(veFormato ? ['formato'] : [])].includes(busqueda.get('vista')) ? busqueda.get('vista') : 'mes'
	const id = busqueda.get('abierta')
	const irA = (v) => poner({ cambiar: null, vista: v === 'mes' ? null : v, abierta: null, cuenta: null, ver: null, pagina: null, causa: null, completar: null }, { nuevo: true })
	const abrir = (v, cual) => poner({ vista: v, abierta: cual, cuenta: null, ver: null, pagina: null, causa: null, completar: null }, { nuevo: true })
	const url = { cuenta: busqueda.get('cuenta'), completar: busqueda.get('completar'), ver: busqueda.get('ver'), causa: busqueda.get('causa'), pagina: Math.max(1, Number(busqueda.get('pagina')) || 1) }
	const vistas = [{ clave: 'mes', texto: 'Mes', ayuda: 'fichas-vista-mes' }, { clave: 'pruebas', texto: 'Pruebas' }, { clave: 'entregas', texto: 'Entregas', ayuda: 'fichas-vista-entregas' }, ...(veFormato ? [{ clave: 'formato', texto: 'Formato', ayuda: 'fichas-vista-formato' }] : [])].map((v) => ({ ...v, onClick: () => irA(v.clave) }))
	// Lo abierto por su número no espera ni se tapa: él mismo dice si es de otra plaza.
	if (!id && !meses.data && !meses.error) return <EsqueletoTabla columnas={5} />
	if (!id && meses.data?.disponible === false) return <EstadoPantalla icono={DescriptionOutlinedIcon} titulo={`Fichas todavía no está lista para ${servicio} en ${plaza}`} descripcion={dondeFunciona(meses.data.funciona)} />
	return (
		<>
			<Box sx={{ display: 'flex', mb: 3 }}><SelectorVista vistas={vistas} actual={id ? '' : vista} etiqueta="Vistas de fichas" /></Box>
			{vista === 'mes' && <Mes ctx={ctx} meses={meses} servicio={servicio} procesosServicio={procesosServicio} mes={busqueda.get('mes')} procesosUrl={busqueda.get('procesos')} url={url} poner={poner} puede={puede} esSuperadmin={esSuperadmin} version={version} onCambio={() => setVersion((v) => v + 1)} onPrueba={(x) => abrir('pruebas', x)} onEntrega={(x) => abrir('entregas', x)} />}
			{vista === 'pruebas' && (id ? <Comparacion key={id} ctx={ctx} id={id} url={url} poner={poner} puede={puede} /> : <Pruebas ctx={ctx} onAbrir={(x) => abrir('pruebas', x)} onMes={() => irA('mes')} />)}
			{vista === 'formato' && <Formato ctx={ctx} meses={meses} servicio={servicio} plaza={plaza} procesosServicio={procesosServicio} cambiar={busqueda.get('cambiar') === '1'} poner={poner} puede={puede} onCambio={() => setVersion((v) => v + 1)} />}
			{vista === 'entregas' && (id ? <Entrega key={id} ctx={ctx} id={id} url={url} poner={poner} puede={puede} /> : <Entregas ctx={ctx} onAbrir={(x) => abrir('entregas', x)} />)}
		</>
	)
}

const FichasBeta = () => {
	const { puede, cargando, error, idRol } = useMisPermisos()
	const { plaza, servicio } = useContexto()
	const { listo, nota } = useAvisoAbierto() // desde un aviso o el Inicio: elige su plaza y servicio
	const ctx = useMemo(() => (plaza && servicio ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio } : null), [plaza, servicio])
	const deOtra = useDeLaPlaza(listo ? ctx : null) // lo abierto es de otra plaza o servicio: se regresa a Mes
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
				<EncabezadoPagina eyebrow="Fichas técnicas · beta" titulo="Fichas" descripcion={`Las fichas de los pagos válidos${servicio ? ` de ${servicio.nombre_servicio}` : ''}, sin pasar por Excel.`} />
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default FichasBeta
