// S19 Inicio › "Tu día". Qué bloques hay lo deciden los permisos, no el nombre del rol; con uno solo no hay pestañas. Son las mismas cifras de
// Hoy en campo, el Tablero de Gerente y el de Dirección, en corto. La pestaña vive en la dirección (?dia=).
import PropTypes from 'prop-types'
import { useSearchParams } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import { tuDiaRequest } from '../../api/inicio'
import { Pill, Tarjeta } from '../../components/piezas'
import { colores, iconos, letra } from '../../tema/nombres'
import { Variacion } from '../operacion/componentes/Indicadores'
import { fecha, nombreMes, numero, pct, pesos, plural, tnum } from '../tableros/gerente/comun'
import { Cambio } from '../tableros/gerente/piezas'
import { focosSinRepetir } from './gravedad'
import { EsqueletoRenglones, Lista, NoSePudo, VerMas } from './piezas'
import Sistema from './Sistema'
import useRenovar from './useRenovar'
import RenglonFoco from './RenglonFoco'

const linea = { fontSize: letra.apoyo, color: colores.texto2, ...tnum }
const nota = { fontSize: letra.apoyo, color: colores.texto3 }

const Coordinador = ({ d }) => {
	const i = d.indicadores
	const { modo, hora, fecha: dia, feriado, dia_inhabil: inhabil, ve, alertas } = d
	const enCurso = modo === 'en_curso'
	const gente = enCurso && inhabil ? [`${numero(i.trabajando)} trabajando`] : enCurso
		? [`${numero(i.trabajando)} trabajando`, ...(i.sin_entrada ? [`${numero(i.sin_entrada)} sin entrada`] : []), ...(i.sin_visitas ? [`${numero(i.sin_visitas)} todavía no ${i.sin_visitas === 1 ? 'hace' : 'hacen'} visitas`] : []), `${numero(i.sin_actividad)} sin actividad`, ...(d.conteos.aun_no_entra ? [`${numero(d.conteos.aun_no_entra)} aún no ${d.conteos.aun_no_entra === 1 ? 'entra' : 'entran'}`] : [])]
		: [`${numero(i.trabajaron)} ${i.trabajaron === 1 ? 'trabajó' : 'trabajaron'}`, `${numero(i.no_trabajaron)} no ${i.no_trabajaron === 1 ? 'trabajó' : 'trabajaron'}`]
	const normal = enCurso ? i.promedio_a_esta_hora : i.promedio_dia
	const compara = i.variacion_pct !== null && i.variacion_pct !== undefined
	return (
		<>
			<Typography sx={{ fontWeight: 500 }}>{enCurso ? `Tu gente en campo${hora ? `, ${hora}` : ''}` : modo === 'resumen_anterior' ? `Último día con visitas: ${fecha(dia)}` : 'Cierre del día'}</Typography>
			{inhabil && <Typography sx={nota}>Hoy es {feriado ? `descanso obligatorio (${feriado})` : 'día inhábil'}: no hay alertas de entrada.</Typography>}
			<Typography sx={{ mt: 1, ...tnum }}>{gente.join(' · ')}, de {numero(i.asignados)}</Typography>
			<Typography sx={{ ...linea, mt: 0.5 }}>
				{plural(i.visitas, 'visita', 'visitas')}{i.pct_completas !== null ? ` · ${pct(i.pct_completas)} completas` : ''}
				{compara && <><br /><Variacion pct={i.variacion_pct} normal={normal} esDia={!enCurso} /></>}
			</Typography>
			{ve === 'sin_equipo' && <Typography sx={{ ...nota, mt: 0.5 }}>No tienes gente capturada a tu cargo: ves a todo el proceso.</Typography>}
			{alertas.length > 0 && (
				<Box sx={{ mt: 1.5 }}>
					<Lista etiqueta="Requiere tu atención">
						{alertas.slice(0, 4).map((a) => <RenglonFoco key={a.tipo} titulo={a.texto} a={a.filtro ? `/operacion?${new URLSearchParams({ filtro: a.filtro })}` : '/operacion'} />)}
					</Lista>
				</Box>
			)}
		</>
	)
}
Coordinador.propTypes = { d: PropTypes.object.isRequired }

const Gerente = ({ d, pendientes }) => {
	const { estado, dias } = d
	if (estado !== 'ok') return <Typography sx={{ color: colores.texto2 }}>{estado === 'preparando' ? 'Estamos preparando los datos de este servicio. Tarda unos minutos.' : 'No hay datos de este servicio por ahora.'}</Typography>
	const focos = focosSinRepetir(d.focos, pendientes)
	const repetidos = focos.length < d.focos.length
	if (!focos.length && repetidos) return <Typography sx={{ color: colores.texto2 }}>Sin otros focos rojos: lo que hay está en “Lo que espera de ti”.</Typography>
	if (!focos.length) return <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}><CheckCircleOutlineIcon aria-hidden sx={{ fontSize: iconos.normal, color: colores.exito }} />Sin focos rojos por ahora.</Box>
	return (
		<>
			<Typography sx={{ fontWeight: 500, mb: 1 }}>{repetidos ? 'Tus otros focos rojos' : 'Tus focos rojos'}</Typography>
			<Lista etiqueta="Focos rojos">
				{focos.map((f) => <RenglonFoco key={f.clave} titulo={f.titulo} detalle={f.detalle} monto={f.monto === null ? undefined : `${pesos(f.monto)} ${f.monto_de}`} a={`/tablero/gerente?${new URLSearchParams({ seccion: f.seccion, dias: String(dias) })}`} />)}
			</Lista>
		</>
	)
}
Gerente.propTypes = { d: PropTypes.object.isRequired, pendientes: PropTypes.instanceOf(Set) }

const SIN_DATOS = { sin_datos: 'No se pudieron leer sus datos.', preparando: 'Se están preparando sus datos.', sin_padron: 'Aún no tiene padrón cargado.' }
// Los pendientes son de la plaza del selector: solo a esa se le quitan los focos que ya están allá.
const Direccion = ({ d, ctx, pendientes }) => {
	const { pagos, sin_conectar: sin } = d
	const plazas = d.plazas.map((p) => ({ ...p, otros: p.focos && ctx?.idPlaza === p.id_plaza && ctx.idServicio === p.id_servicio ? focosSinRepetir(p.focos, pendientes) : p.focos }))
	return (
		<>
			{plazas.map((p) => (
				<Box key={`${p.id_plaza}-${p.id_servicio}`} sx={{ '& + &': { mt: 2, pt: 2, borderTop: `1px solid ${colores.linea}` } }}>
					<Typography sx={{ fontWeight: 500 }}>{p.nombre}</Typography>
					{p.estado !== 'ok' ? <Typography sx={linea}>{SIN_DATOS[p.estado] ?? SIN_DATOS.sin_datos}</Typography> : (
						<>
							<Typography sx={{ fontSize: letra.destacado, mt: 0.75, ...tnum }}>{p.pagos ? pesos(p.monto) : 'Sin pagos cargados'}</Typography>
							{p.pagos > 0 && <Typography sx={linea}>{plural(p.validos, 'pago válido', 'pagos válidos')} de {nombreMes(pagos.mes_desde)}{pagos.otro_mes ? ', el último mes con pagos' : ''}<br /><Cambio actual={p.monto} anterior={p.anterior} contra={pagos.contra} dinero sinAntes={`Sin pagos en ${pagos.contra} para comparar`} /></Typography>}
							{p.comision !== undefined && p.comision !== null && <Typography sx={linea}>{pesos(p.comision)} de comisión, sin IVA</Typography>}
							<Typography sx={{ ...linea, mt: 0.75 }}>Cartera al día {pct(p.cartera.pct)} · {numero(p.gestores.en_campo)} de {plural(p.gestores.asignados, 'gestor', 'gestores')} con visitas este mes</Typography>
							{p.otros.length > 0 ? (
								<Box sx={{ mt: 1.5 }}>
									<Typography component="h3" sx={{ fontSize: letra.apoyo, fontWeight: 500, mb: 1 }}>{p.otros.length < p.focos.length ? (p.otros.length === 1 ? 'Otro foco rojo' : `Otros ${numero(p.otros.length)} focos rojos`) : plural(p.focos.length, 'foco rojo', 'focos rojos')}</Typography>
									<Lista etiqueta={`Focos rojos de ${p.nombre}`}>
										{p.otros.map((f) => <RenglonFoco key={f.clave} titulo={f.titulo} monto={f.monto === null ? undefined : `${pesos(f.monto)} ${f.monto_de}`} a="/tablero/direccion" />)}
									</Lista>
								</Box>
							) : <Typography sx={{ ...linea, mt: 0.75 }}>{p.focos.length ? 'Sin otros focos rojos.' : 'Sin focos rojos.'}</Typography>}
						</>
					)}
				</Box>
			))}
			{!plazas.length && <Typography sx={{ color: colores.texto2 }}>No tienes plazas conectadas.</Typography>}
			{sin.length > 0 && <Typography sx={{ ...nota, mt: 1.5 }}><Box component="span" title={sin.join(', ')}>{plural(sin.length, 'plaza', 'plazas')} sin conectar.</Box></Typography>}
		</>
	)
}
Direccion.propTypes = { d: PropTypes.object.isRequired, ctx: PropTypes.object, pendientes: PropTypes.instanceOf(Set) }

const BLOQUES = [
	{ clave: 'direccion', texto: 'Dirección', permiso: 'tablero_direccion.read', Vista: Direccion, a: '/tablero/direccion', ver: 'Ver Tablero de Dirección', sinPlaza: true },
	{ clave: 'gerente', texto: 'Gerente', permiso: 'tablero_gerente.read', Vista: Gerente, a: '/tablero/gerente', ver: 'Ver Tablero de Gerente' },
	{ clave: 'coordinador', texto: 'Coordinador', permiso: 'operacion.read', Vista: Coordinador, a: '/operacion', ver: 'Ver Hoy en campo' },
	{ clave: 'sistema', texto: 'Sistema', permiso: 'sistema_salud.read' },
]
const SIN_PLAZA = { sin_elegir: 'Elige una plaza en el selector para ver tu día.', no_disponible: 'Esta plaza aún no está conectada a los módulos nuevos.', sin_proceso: 'Elige un proceso de campo en el selector para ver a tu gente.' }

const Bloque = ({ bloque, ctx, base, pendientes }) => {
	const { Vista } = bloque
	const { data, error, cargando, reintentar } = useRenovar(`${bloque.clave}|${bloque.sinPlaza ? '' : base}`, () => tuDiaRequest(ctx, bloque.clave), 'No se pudo cargar tu día.')
	return (
		<>
			{cargando && <EsqueletoRenglones n={3} />}
			{error && <NoSePudo texto={error} onReintentar={reintentar} />}
			{data && (data.plaza === 'ok' ? <Vista d={data.datos} ctx={ctx} pendientes={pendientes} /> : <Typography sx={{ color: colores.texto2 }}>{SIN_PLAZA[data.plaza] ?? SIN_PLAZA.no_disponible}</Typography>)}
			<Box sx={{ mt: 0.5, mb: -1 }}><VerMas a={bloque.a}>{bloque.ver}</VerMas></Box>
		</>
	)
}
Bloque.propTypes = { bloque: PropTypes.object.isRequired, ctx: PropTypes.object, base: PropTypes.string.isRequired, pendientes: PropTypes.instanceOf(Set) }

const TuDia = ({ ctx, base, tiene, pendientes }) => {
	const [busqueda, setBusqueda] = useSearchParams()
	const suyos = BLOQUES.filter((b) => tiene(b.permiso))
	if (!suyos.length) return null
	const bloque = suyos.find((b) => b.clave === busqueda.get('dia')) ?? suyos[0]
	const elegir = (clave) => setBusqueda((p) => { const n = new URLSearchParams(p); n.set('dia', clave); return n }, { replace: true })
	return (
		<Tarjeta id="inicio-dia" data-ayuda="inicio-dia" titulo="Tu día">
			{suyos.length > 1 && (
				<Box data-ayuda="inicio-bloques" role="group" aria-label="Bloques de tu día" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 2 }}>
					{suyos.map((b) => <Pill key={b.clave} activo={b.clave === bloque.clave} texto={b.texto} onClick={() => elegir(b.clave)} />)}
				</Box>
			)}
			{bloque.clave === 'sistema' ? <Sistema /> : <Bloque key={bloque.clave} bloque={bloque} ctx={ctx} base={base} pendientes={pendientes} />}
		</Tarjeta>
	)
}
TuDia.propTypes = { ctx: PropTypes.object, base: PropTypes.string.isRequired, tiene: PropTypes.func.isRequired, pendientes: PropTypes.instanceOf(Set) }

export default TuDia
