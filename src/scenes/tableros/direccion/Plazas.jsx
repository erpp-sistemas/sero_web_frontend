// S08-e Comparación de plazas: una fila por plaza y servicio ("Morelia · Predial"). S22-f: cinco columnas (Plaza, Pagos válidos, Comisión, Qué tan al
// día está y Por resolver); lo demás (comparación, gestores, semáforo, adeudo) sale en "Ver detalle". En pantallas angostas, una ficha por plaza.
import PropTypes from 'prop-types'
import { Box, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery } from '@mui/material'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight'
import { tablaAlFinal, tablaEnTarjeta } from '../../../components/piezas/estilos'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { ORDEN_SEMAFORO, SEMAFORO, celda, fecha, irASeccion, nombreMes, nombrePeriodo, numero, pct, pesos, plural, tnum } from '../gerente/comun'
import { Accion, Cambio, Punto, Seccion } from '../gerente/piezas'
import { Comision } from './Comision'
import { mesesSinPorcentaje } from './textoComision'

const SIN = {
	sin_datos: (m) => (m === 'tarda' ? 'Sin datos: tardó demasiado en responder.' : 'Sin datos: no se pudo leer esta plaza.'),
	preparando: () => 'Estamos preparando sus datos por primera vez. Tarda unos minutos.',
	sin_padron: () => 'Todavía no tiene cuentas cargadas.',
}

const Contra = ({ p, contra }) => (p.pagos.pagos ? <Cambio actual={p.pagos.monto} anterior={p.pagos.anterior.monto} contra={contra} dinero sinAntes={`Sin pagos en ${contra} para comparar`} /> : 'Sin pagos cargados')
Contra.propTypes = { p: PropTypes.object.isRequired, contra: PropTypes.string }

const Validos = ({ p }) => (p.pagos.pagos ? <>{pesos(p.pagos.monto)}<Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>{plural(p.pagos.validos, 'pago', 'pagos')}</Box></>
	: <Box component="span" sx={{ color: colores.texto2, whiteSpace: 'normal' }}>Sin pagos cargados{p.pagos.ultimo_pago ? `; el último, del ${fecha(p.pagos.ultimo_pago)}` : ''}</Box>)
Validos.propTypes = { p: PropTypes.object.isRequired }

// Tres cuentas distintas, cada una con su nombre: "23 de 15" parecía un error (los distintos incluyen a quien ya no está asignado).
const Gestores = ({ g }) => (
	<>
		{!g.en_campo ? 'Sin visitas' : g.al_dia === null ? '—' : `${numero(g.al_dia)} al día`}
		{[g.en_campo > 0 && `${plural(g.en_campo, 'distinto', 'distintos')}`, `${plural(g.asignados, 'asignado', 'asignados')} hoy`].filter(Boolean).map((x) => <Box component="span" key={x} sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>{x}</Box>)}
	</>
)
Gestores.propTypes = { g: PropTypes.object.isRequired }
// Cuántas cuentas, si pagan hoy, tendrían un pago válido.
const Cartera = ({ c }) => <>{pct(c.pct)} al día<Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>{numero(c.vigentes)} de {plural(c.cuentas, 'cuenta', 'cuentas')}</Box></>
Cartera.propTypes = { c: PropTypes.object.isRequired }

// Cuántos asuntos hay y, al tocarlo, la lista (está en "Qué hay que resolver", arriba).
const PorResolver = ({ n }) => (n ? <Accion onClick={() => irASeccion('focos')} aria-label={`Ver ${plural(n, 'asunto', 'asuntos')} en Qué hay que resolver`} sx={{ color: colores.error, whiteSpace: 'nowrap', my: { md: '-7px' } }}>{plural(n, 'asunto', 'asuntos')} ›</Accion>
	: <Box component="span" sx={{ color: colores.texto2 }}>Nada</Box>)
PorResolver.propTypes = { n: PropTypes.number.isRequired }

// Los 8 colores en cifras, cada uno con su nombre a la vista y su explicación al pasar el mouse.
const Semaforo = ({ de, dias, hoy, valor, onVer }) => (
	<ButtonBase onClick={onVer} aria-label={`Semáforo de ${de}: ${ORDEN_SEMAFORO.map((c) => `${SEMAFORO[c].texto} ${numero(valor(c))}`).join(', ')}. Ver el detalle`}
		sx={{ display: { xs: 'grid', sm: 'flex' }, gridTemplateColumns: 'minmax(0, 1fr)', width: { xs: '100%', sm: 'auto' }, flexWrap: 'wrap', columnGap: 1.5, rowGap: 0.5, textAlign: 'left', justifyContent: 'flex-start', minHeight: 32, px: 0.75, mx: -0.75, borderRadius: esquinas.control, fontSize: letra.apoyo, color: colores.texto2, ...tnum, '&:hover': { bgcolor: colores.banda }, '&.Mui-focusVisible': { boxShadow: `inset 0 0 0 2px ${colores.marino}` } }}>
		{ORDEN_SEMAFORO.map((c) => <Box component="span" key={c} title={`${SEMAFORO[c].nombre}. ${SEMAFORO[c].explica(dias, hoy, hoy)}`} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, whiteSpace: 'nowrap' }}><Punto color={c} />{SEMAFORO[c].texto}<Box component="span" sx={{ color: colores.tinta, fontWeight: 500 }}>{numero(valor(c))}</Box></Box>)}
		<Box component="span" sx={{ color: colores.accion, fontWeight: 500, whiteSpace: 'nowrap' }}>Ver ›</Box>
	</ButtonBase>
)
Semaforo.propTypes = { de: PropTypes.string.isRequired, dias: PropTypes.number.isRequired, hoy: PropTypes.string.isRequired, valor: PropTypes.func.isRequired, onVer: PropTypes.func.isRequired }

const Nombre = ({ p, abrir }) => (abrir ? <Accion onClick={() => abrir()} aria-label={`Abrir el Tablero de Gerente de ${p.nombre}`} sx={{ fontSize: letra.cuerpo, my: { md: '-7px' } }}>{p.nombre}{'\u00a0›'}</Accion>
	: <Box component="span" sx={{ fontWeight: 500, color: colores.tinta }}>{p.nombre}</Box>)
Nombre.propTypes = { p: PropTypes.object.isRequired, abrir: PropTypes.func }

const SinDatos = ({ p, onReintentar }) => <Box component="span" sx={{ color: colores.texto2 }}>{SIN[p.estado]?.(p.motivo)}{p.estado !== 'sin_padron' && <Accion onClick={onReintentar} sx={{ ml: 1, my: { md: '-7px' } }}>Reintentar</Accion>}</Box>
SinDatos.propTypes = { p: PropTypes.object.isRequired, onReintentar: PropTypes.func.isRequired }

const claveDe = (p) => `${p.id_plaza}-${p.id_servicio ?? 0}`

// Con varias plazas, el de cada una en corto y con su mes; el total y su nota van en las cifras principales.
const Adeudo = ({ a }) => (a ? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1, ...tnum }}>{a.mes ? <>Adeudo de {nombreMes(a.mes, true)}: <Box component="span" sx={{ color: colores.tinta }}>{pesos(a.total)}</Box></> : 'Sin adeudo cargado'}</Typography> : null)
Adeudo.propTypes = { a: PropTypes.object }

// De dónde sale el porcentaje de la comisión.
const Origen = ({ p }) => (p.comision ? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.5, ...tnum }}>Comisión: {p.comision.origen}. {mesesSinPorcentaje(p.comision)}</Typography> : null)
Origen.propTypes = { p: PropTypes.object.isRequired }

const Dato = ({ nombre, children }) => (
	<Box sx={{ minWidth: 0 }}>
		<Typography component="dt" sx={{ fontSize: letra.nota, color: colores.texto3 }}>{nombre}</Typography>
		<Typography component="dd" sx={{ m: 0, fontSize: letra.apoyo, color: colores.tinta, ...tnum }}>{children}</Typography>
	</Box>
)
Dato.propTypes = { nombre: PropTypes.string.isRequired, children: PropTypes.node }

const REJILLA = { m: 0, display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.5 }
const GESTORES = 'Gestores: cuántos salieron en promedio por día hábil, cuántas personas distintas hubo en el periodo (aunque ya no estén asignadas) y cuántas hay asignadas hoy.'

// Lo que se abre con "Ver detalle". total = el renglón de la suma: no tiene semáforo ni visitas por gestor.
const Detalle = ({ p, d, contra, verSemaforo, total = false }) => (
	<>
		<Box component="dl" sx={REJILLA}>
			<Dato nombre="Comparado con el periodo anterior"><Contra p={p} contra={contra} /></Dato>
			<Dato nombre="De lo recaudado, es válido">{pct(p.pagos.pct_valido)}</Dato>
			<Dato nombre="Gestores en campo"><Gestores g={p.gestores} /></Dato>
			{!total && <Dato nombre="Visitas por gestor al día">{numero(p.visitas_por_dia)}</Dato>}
		</Box>
		<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 1 }}>{GESTORES}</Typography>
		{!total && (
			<>
				<Box sx={{ mt: 1.5 }}><Semaforo de={p.nombre} dias={d.dias} hoy={d.hoy} valor={(k) => p.semaforo[k].cuentas} onVer={() => verSemaforo(claveDe(p))} /></Box>
				{d.total.plazas > 1 && <Adeudo a={p.adeudo} />}
				<Origen p={p} />
			</>
		)}
	</>
)
Detalle.propTypes = { p: PropTypes.object.isRequired, d: PropTypes.object.isRequired, contra: PropTypes.string, verSemaforo: PropTypes.func.isRequired, total: PropTypes.bool }

const Abrir = ({ abierto, nombre, onClick }) => (
	<Accion onClick={onClick} aria-expanded={abierto} aria-label={`${abierto ? 'Ocultar' : 'Ver'} el detalle de ${nombre}`} sx={{ display: 'flex', alignItems: 'center', gap: 0.25, minHeight: 28, fontSize: letra.apoyo }}>
		{abierto ? <KeyboardArrowDownIcon aria-hidden sx={{ fontSize: iconos.normal }} /> : <KeyboardArrowRightIcon aria-hidden sx={{ fontSize: iconos.normal }} />}
		{abierto ? 'Ocultar detalle' : 'Ver detalle'}
	</Accion>
)
Abrir.propTypes = { abierto: PropTypes.bool, nombre: PropTypes.string.isRequired, onClick: PropTypes.func.isRequired }

const sumaDe = (d) => {
	const t = d.total
	return { nombre: 'el total', pagos: { pagos: t.pagos, validos: t.validos, monto: t.monto, anterior: t.anterior, pct_valido: t.pct_valido }, gestores: t.gestores }
}
const focosEnTotal = (d) => d.plazas.reduce((s, p) => s + (p.focos?.length ?? 0), 0)

const Tabla = ({ d, contra, conNota, abierta, onAbierta, abrirGerente, verSemaforo, onCapturar, onReintentar }) => {
	const c = d.ve_comision
	const columnas = 4 + (c ? 1 : 0)
	const t = d.total
	const detalle = (p, total) => (
		<TableRow key={`${total ? 'total' : claveDe(p)}-detalle`}>
			<TableCell colSpan={columnas} sx={{ bgcolor: colores.banda }}><Detalle p={p} d={d} contra={contra} verSemaforo={verSemaforo} total={total} /></TableCell>
		</TableRow>
	)
	return (
		<TableContainer sx={conNota ? tablaEnTarjeta : tablaAlFinal}>
			<Table size="small" aria-label="Comparación de plazas" sx={{ '& td, & th': { fontSize: letra.apoyo, px: { xs: '4px', lg: '8px' }, py: '10px', verticalAlign: 'top' }, '& th': { verticalAlign: 'bottom', lineHeight: 1.25, whiteSpace: 'normal' } }}>
				<TableHead>
					<TableRow>
						<TableCell>Plaza</TableCell><TableCell sx={celda}>Pagos válidos</TableCell>{c && <TableCell sx={celda}>Comisión estimada</TableCell>}
						<TableCell sx={celda}>Qué tan al día está</TableCell><TableCell sx={celda}>Por resolver</TableCell>
					</TableRow>
				</TableHead>
				<TableBody>
					{d.plazas.map((p) => {
						if (p.estado !== 'ok') return <TableRow key={claveDe(p)}><TableCell><Nombre p={p} /></TableCell><TableCell colSpan={columnas - 1}><SinDatos p={p} onReintentar={onReintentar} /></TableCell></TableRow>
						const abierto = abierta === claveDe(p)
						return [
							<TableRow key={claveDe(p)} sx={abierto ? { '& td': { borderBottom: 0 } } : undefined}>
								<TableCell><Nombre p={p} abrir={abrirGerente(p)} /><Box sx={{ mt: 0.5 }}><Abrir abierto={abierto} nombre={p.nombre} onClick={() => onAbierta(abierto ? '' : claveDe(p))} /></Box></TableCell>
								<TableCell sx={celda}><Validos p={p} /></TableCell>{c && <TableCell sx={celda}><Comision p={p} falla={d.comision_falla} onCapturar={onCapturar} /></TableCell>}
								<TableCell sx={celda}><Cartera c={p.cartera} /></TableCell><TableCell sx={celda}><PorResolver n={p.focos.length} /></TableCell>
							</TableRow>,
							abierto ? detalle(p) : null,
						]
					})}
					{t.plazas > 1 && [
						<TableRow key="total" sx={{ '& td': { fontWeight: 500, color: colores.tinta, borderBottom: 0, bgcolor: colores.banda } }}>
							<TableCell>Total<Box sx={{ mt: 0.5 }}><Abrir abierto={abierta === 'total'} nombre="el total" onClick={() => onAbierta(abierta === 'total' ? '' : 'total')} /></Box></TableCell>
							<TableCell sx={celda}><Validos p={sumaDe(d)} /></TableCell>{c && <TableCell sx={celda}>{t.comision && t.pagos ? pesos(t.comision.comision) : '—'}</TableCell>}
							<TableCell sx={celda}><Cartera c={t.cartera} /></TableCell><TableCell sx={celda}><PorResolver n={focosEnTotal(d)} /></TableCell>
						</TableRow>,
						abierta === 'total' ? detalle(sumaDe(d), true) : null,
					]}
				</TableBody>
			</Table>
		</TableContainer>
	)
}
Tabla.propTypes = { d: PropTypes.object.isRequired, contra: PropTypes.string, conNota: PropTypes.bool, abierta: PropTypes.string, onAbierta: PropTypes.func.isRequired, onCapturar: PropTypes.func, abrirGerente: PropTypes.func.isRequired, verSemaforo: PropTypes.func.isRequired, onReintentar: PropTypes.func.isRequired }

const Fichas = ({ d, contra, abierta, onAbierta, abrirGerente, verSemaforo, onCapturar, onReintentar }) => (
	<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
		{d.plazas.map((p, i) => (
			<Box component="li" key={claveDe(p)} sx={{ py: 2, '&:first-of-type': { pt: 0.5 }, '&:last-of-type': { pb: 0 }, borderTop: i ? `1px solid ${colores.linea}` : 'none' }}>
				<Nombre p={p} abrir={p.estado === 'ok' ? abrirGerente(p) : null} />
				{p.estado !== 'ok' ? <Box sx={{ mt: 0.5 }}><SinDatos p={p} onReintentar={onReintentar} /></Box> : (
					<>
						<Box component="dl" sx={{ m: 0, mt: 1, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.5 }}>
							<Dato nombre={`Pagos válidos, ${d.dias} días`}><Validos p={p} /></Dato>
							{d.ve_comision && <Dato nombre="Comisión estimada"><Comision p={p} falla={d.comision_falla} onCapturar={onCapturar} /></Dato>}
							<Dato nombre="Qué tan al día está"><Cartera c={p.cartera} /></Dato><Dato nombre="Por resolver"><PorResolver n={p.focos.length} /></Dato>
						</Box>
						<Box sx={{ mt: 1 }}><Abrir abierto={abierta === claveDe(p)} nombre={p.nombre} onClick={() => onAbierta(abierta === claveDe(p) ? '' : claveDe(p))} /></Box>
						{abierta === claveDe(p) && <Box sx={{ mt: 1 }}><Detalle p={p} d={d} contra={contra} verSemaforo={verSemaforo} /></Box>}
					</>
				)}
			</Box>
		))}
	</Box>
)
Fichas.propTypes = Tabla.propTypes

const Plazas = (props) => {
	const { d } = props
	const angosta = useMediaQuery('(max-width: 899px)')
	const Vista = angosta ? Fichas : Tabla
	return (
		<Seccion id="plazas" data-ayuda="direccion-plazas" titulo="Plazas" descripcion={`${d.pagos.otro_mes ? `Pagos de ${nombrePeriodo(d.pagos.periodo)}, con ${d.dias} días válidos.` : `Pagos de ${nombrePeriodo(d.periodo)}, con ${d.dias} días válidos.`} Qué tan al día está: cuántas cuentas, si pagan hoy, tendrían un pago válido. En “Ver detalle” salen los gestores, el semáforo y la comparación.`}>
			{d.plazas.length > 0 && <Vista {...props} conNota={d.sin_conectar.length > 0} />}
			{d.sin_conectar.length > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: d.plazas.length ? 1.5 : 0 }}>Sin conectar ({numero(d.sin_conectar.length)}): {d.sin_conectar.join(', ')}. Todavía no mandan datos a este tablero.</Typography>}
		</Seccion>
	)
}
Plazas.propTypes = Tabla.propTypes

export default Plazas
