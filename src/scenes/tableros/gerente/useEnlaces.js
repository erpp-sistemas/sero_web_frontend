// S08-d: enlaces del tablero a los módulos de detalle, con sus filtros y los días puestos. Cada uno solo existe si la persona tiene el permiso
// (null = no se muestra). Operación trabaja con un proceso a la vez: al ir ahí se pone en el selector de la barra superior el proceso del filtro o,
// con todos, el que más visitas tiene.
// Antes de salir, el tablero deja en su dirección los días elegidos; todo lo demás que se ve ya vive ahí. Regresar (Atrás o "‹ Volver a…",
// con la altura de la página) lo hace la regla general: hooks/camino.js.
import { useDispatch } from 'react-redux'
import { useLocation, useNavigate } from 'react-router-dom'
import { setContexto } from '../../../features/contexto/contextoSlice'
import useMisPermisos from '../../../hooks/useMisPermisos'
import { conDias } from '../../../hooks/useDiasPagos'
import { finDeMes } from './comun'

const MAXIMO_DESEMPENO = 92 // Desempeño acepta hasta 92 días
const ruta = (base, params) => {
	const p = new URLSearchParams()
	Object.entries(params).forEach(([k, v]) => { if (v) p.set(k, v) })
	const texto = p.toString()
	return texto ? `${base}?${texto}` : base
}

const useEnlaces = ({ idPlaza, idServicio, procesos, idProcesoOperacion, dias, periodo, hoy }) => {
	const navigate = useNavigate()
	const dispatch = useDispatch()
	const { puede } = useMisPermisos()
	const { pathname, search } = useLocation()
	const ir = (destino) => {
		const p = new URLSearchParams(search)
		if (dias) p.set('dias', String(dias))
		navigate(`${pathname}?${p}`, { replace: true })
		navigate(conDias(destino, dias))
	}
	const enProceso = (idProceso, destino) => {
		dispatch(setContexto({ id_plaza: idPlaza, id_servicio: idServicio, id_proceso: idProceso || idProcesoOperacion }))
		ir(destino)
	}
	const inicioDesempeno = () => {
		const limite = new Date(Date.parse(`${periodo.hasta}T00:00:00Z`) - (MAXIMO_DESEMPENO - 1) * 86400000).toISOString().slice(0, 10) // resta de fechas en UTC, sin hora local
		return periodo.desde > limite ? periodo.desde : limite
	}
	const operacion = puede('operacion', 'read')
	const posiciones = puede('predio_posicion', 'read')
	return {
		beta: puede('pagos_validos_beta', 'read') && procesos?.length
			? (mes, foco) => {
				const fin = finDeMes(mes)
				ir(ruta('/pagos-validos-beta', { plaza: idPlaza, servicio: idServicio, desde: `${mes}-01`, hasta: hoy && fin > hoy ? hoy : fin, procesos: procesos.join(','), foco: foco ?? '' }))
			}
			: null,
		hoyEnCampo: operacion ? (filtro) => enProceso(null, ruta('/operacion', { filtro })) : null,
		desempeno: operacion && periodo ? (filtro) => enProceso(null, ruta('/operacion/desempeno', { desde: inicioDesempeno(), hasta: periodo.hasta, filtro })) : null,
		gestor: operacion && periodo ? (g) => enProceso(g.id_proceso, ruta(`/operacion/desempeno/gestor/${g.id_usuario}`, { desde: inicioDesempeno(), hasta: periodo.hasta })) : null,
		dia: operacion ? (g, fecha) => enProceso(g.id_proceso, ruta(`/operacion/gestor/${g.id_usuario}`, { fecha })) : null,
		completar: puede('operacion_completar', 'read') ? (g, fecha) => enProceso(g.id_proceso, ruta('/operacion/completar', { dia: fecha, gestor: String(g.id_usuario) })) : null,
		completarPeriodo: puede('operacion_completar', 'read') && periodo ? () => enProceso(null, ruta('/operacion/completar', { hasta: periodo.hasta })) : null,
		descargas: puede('operacion', 'export') && periodo ? () => enProceso(null, ruta('/operacion/descargas', { desde: periodo.desde, hasta: periodo.hasta })) : null,
		posiciones: posiciones ? (vista, filtros = {}) => ir(ruta('/operacion/posiciones', { vista, ...filtros })) : null,
		fotos: puede('operacion_fotos', 'read') ? () => enProceso(null, '/operacion/fotos') : null,
		usuarios: puede('usuarios', 'read') ? () => ir('/usuarios') : null, // una sola persona se abre en panel
	}
}

export default useEnlaces
