// S08-e Comparación de plazas: una fila por plaza y servicio ("Morelia · Predial"), con su semáforo debajo. En pantallas angostas, una ficha por plaza.
import PropTypes from 'prop-types'
import { Box, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery } from '@mui/material'
import { tablaAlFinal, tablaEnTarjeta } from '../../../components/piezas/estilos'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { ORDEN_SEMAFORO, SEMAFORO, celda, fecha, nombreMes, nombrePeriodo, numero, pct, pesos, plural, tnum } from '../gerente/comun'
import { Accion, Punto, Seccion } from '../gerente/piezas'
import { Comision } from './Comision'
import { mesesSinPorcentaje } from './textoComision'

const SIN = {
	sin_datos: (m) => (m === 'tarda' ? 'Sin datos: tardó demasiado en responder.' : 'Sin datos: no se pudo leer esta plaza.'),
	preparando: () => 'Estamos preparando sus datos por primera vez. Tarda unos minutos.',
	sin_padron: () => 'Todavía no tiene cuentas cargadas.',
}

// Contra el periodo anterior: flecha y %, con el monto anterior debajo.
const Contra = ({ p }) => {
	if (!p.pagos.pagos) return '—'
	if (!p.pagos.anterior.monto) return <Box component="span" sx={{ color: colores.texto3 }}>sin datos antes</Box>
	const v = Math.round(((p.pagos.monto - p.pagos.anterior.monto) / p.pagos.anterior.monto) * 100)
	return (
		<>
			{!v ? 'Igual' : <Box component="span" sx={{ color: v > 0 ? colores.exito : colores.error, fontWeight: 500 }}>{v > 0 ? '▲' : '▼'} {numero(Math.abs(v))}%</Box>}
			<Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>antes {pesos(p.pagos.anterior.monto)}</Box>
		</>
	)
}
Contra.propTypes = { p: PropTypes.object.isRequired }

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
const Cartera = ({ c }) => <>{pct(c.pct)}<Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>de {numero(c.cuentas)}</Box></>
Cartera.propTypes = { c: PropTypes.object.isRequired }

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

const Tabla = ({ d, contra, compara, conNota, abrirGerente, verSemaforo, onCapturar, onReintentar }) => {
	const c = d.ve_comision
	const columnas = 7 + (compara ? 1 : 0) + (c ? 1 : 0)
	const t = d.total
	const total = { pagos: { pagos: t.pagos, validos: t.validos, monto: t.monto, anterior: t.anterior } }
	return (
		<TableContainer sx={conNota ? tablaEnTarjeta : tablaAlFinal}>
			<Table size="small" aria-label="Comparación de plazas" sx={{ '& td, & th': { fontSize: letra.apoyo, px: { xs: '4px', lg: '6px' }, py: '8px', verticalAlign: 'top' }, '& th': { verticalAlign: 'bottom', lineHeight: 1.25, whiteSpace: 'normal' }, minWidth: c ? 700 : 600 }}>
				<TableHead>
					<TableRow>
						<TableCell>Plaza</TableCell><TableCell sx={celda}>Días</TableCell><TableCell sx={celda}>Pagos válidos</TableCell>{compara && <TableCell sx={celda}>Contra el periodo anterior<Box component="span" sx={{ display: 'block', fontWeight: 400, fontSize: letra.nota, color: colores.texto3 }}>{contra}</Box></TableCell>}{c && <TableCell sx={celda}>Comisión estimada</TableCell>}
						<TableCell sx={celda}>% válido</TableCell><TableCell sx={celda}>Gestores en campo</TableCell><TableCell sx={celda}>Visitas por gestor al día</TableCell><TableCell sx={celda}>Cartera vigente</TableCell>
					</TableRow>
				</TableHead>
				<TableBody>
					{d.plazas.map((p) => {
						if (p.estado !== 'ok') return <TableRow key={claveDe(p)}><TableCell><Nombre p={p} /></TableCell><TableCell colSpan={columnas - 1}><SinDatos p={p} onReintentar={onReintentar} /></TableCell></TableRow>
						return [
							<TableRow key={claveDe(p)} sx={{ '& td': { borderBottom: 0, pb: '2px !important' } }}>
								<TableCell><Nombre p={p} abrir={abrirGerente(p)} /></TableCell><TableCell sx={celda}>{d.dias}</TableCell><TableCell sx={celda}><Validos p={p} /></TableCell>{compara && <TableCell sx={celda}><Contra p={p} /></TableCell>}{c && <TableCell sx={celda}><Comision p={p} falla={d.comision_falla} onCapturar={onCapturar} /></TableCell>}
								<TableCell sx={celda}>{pct(p.pagos.pct_valido)}</TableCell><TableCell sx={celda}><Gestores g={p.gestores} /></TableCell><TableCell sx={celda}>{numero(p.visitas_por_dia)}</TableCell><TableCell sx={celda}><Cartera c={p.cartera} /></TableCell>
							</TableRow>,
							<TableRow key={`${claveDe(p)}-semaforo`}>
								<TableCell colSpan={columnas}>
									<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 3 }}>
										<Semaforo de={p.nombre} dias={d.dias} hoy={d.hoy} valor={(k) => p.semaforo[k].cuentas} onVer={() => verSemaforo(claveDe(p))} />
										<Pie p={p} />
									</Box>
									{t.plazas > 1 && <Adeudo a={p.adeudo} />}
									<Origen p={p} />
								</TableCell>
							</TableRow>,
						]
					})}
					{t.plazas > 1 && (
						<TableRow sx={{ '& td': { fontWeight: 500, color: colores.tinta, borderBottom: 0, bgcolor: colores.banda } }}>
							<TableCell>Total</TableCell><TableCell sx={celda}>{d.dias}</TableCell><TableCell sx={celda}><Validos p={total} /></TableCell>{compara && <TableCell sx={celda}><Contra p={total} /></TableCell>}{c && <TableCell sx={celda}>{t.comision && t.pagos ? pesos(t.comision.comision) : '—'}</TableCell>}
							<TableCell sx={celda}>{pct(t.pct_valido)}</TableCell><TableCell sx={celda}><Gestores g={t.gestores} /></TableCell><TableCell /><TableCell sx={celda}><Cartera c={t.cartera} /></TableCell>
						</TableRow>
					)}
				</TableBody>
			</Table>
		</TableContainer>
	)
}
Tabla.propTypes = { d: PropTypes.object.isRequired, contra: PropTypes.string, compara: PropTypes.bool, conNota: PropTypes.bool, onCapturar: PropTypes.func, abrirGerente: PropTypes.func.isRequired, verSemaforo: PropTypes.func.isRequired, onReintentar: PropTypes.func.isRequired }

const Pie = ({ p }) => <Typography component="span" sx={{ fontSize: letra.apoyo, color: p.focos.length ? colores.error : colores.texto2 }}>{p.focos.length ? plural(p.focos.length, 'foco rojo', 'focos rojos') : 'Sin focos rojos'}</Typography>
Pie.propTypes = { p: PropTypes.object.isRequired }

// Con varias plazas, el de cada una en corto y con su mes; el total y su nota van en las cifras principales.
const Adeudo = ({ a }) => (a ? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.5, ...tnum }}>{a.mes ? <>Adeudo de {nombreMes(a.mes, true)}: <Box component="span" sx={{ color: colores.tinta }}>{pesos(a.total)}</Box></> : 'Sin adeudo cargado'}</Typography> : null)
Adeudo.propTypes = { a: PropTypes.object }

// De dónde sale el porcentaje de la comisión.
const Origen = ({ p }) => (p.comision ? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.5, ...tnum }}>Comisión: {p.comision.origen}. {mesesSinPorcentaje(p.comision)}</Typography> : null)
Origen.propTypes = { p: PropTypes.object.isRequired }

const Dato = ({ nombre, children }) => (
	<Box sx={{ minWidth: 0 }}>
		<Typography component="dt" sx={{ fontSize: letra.nota, color: colores.texto3 }}>{nombre}</Typography>
		<Typography component="dd" sx={{ m: 0, color: colores.tinta, ...tnum }}>{children}</Typography>
	</Box>
)
Dato.propTypes = { nombre: PropTypes.string.isRequired, children: PropTypes.node }

const Fichas = ({ d, contra, compara, abrirGerente, verSemaforo, onCapturar, onReintentar }) => (
	<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
		{d.plazas.map((p, i) => (
			<Box component="li" key={claveDe(p)} sx={{ py: 2, '&:first-of-type': { pt: 0.5 }, '&:last-of-type': { pb: 0 }, borderTop: i ? `1px solid ${colores.linea}` : 'none' }}>
				<Nombre p={p} abrir={p.estado === 'ok' ? abrirGerente(p) : null} />
				{p.estado !== 'ok' ? <Box sx={{ mt: 0.5 }}><SinDatos p={p} onReintentar={onReintentar} /></Box> : (
					<>
						<Box component="dl" sx={{ m: 0, mt: 1, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.5 }}>
							<Dato nombre={`Pagos válidos, ${d.dias} días`}><Validos p={p} /></Dato>{compara && <Dato nombre={`Contra el periodo anterior (${contra})`}><Contra p={p} /></Dato>}
							{d.ve_comision && <Dato nombre="Comisión estimada"><Comision p={p} falla={d.comision_falla} onCapturar={onCapturar} /></Dato>}<Dato nombre="% válido">{pct(p.pagos.pct_valido)}</Dato>
							<Dato nombre="Gestores en campo"><Gestores g={p.gestores} /></Dato><Dato nombre="Visitas por gestor al día">{numero(p.visitas_por_dia)}</Dato>
							<Dato nombre="Cartera vigente"><Cartera c={p.cartera} /></Dato><Dato nombre="Focos"><Pie p={p} /></Dato>
						</Box>
						<Box sx={{ mt: 1.5 }}><Semaforo de={p.nombre} dias={d.dias} hoy={d.hoy} valor={(k) => p.semaforo[k].cuentas} onVer={() => verSemaforo(claveDe(p))} /></Box>
						{d.total.plazas > 1 && <Adeudo a={p.adeudo} />}
						<Origen p={p} />
					</>
				)}
			</Box>
		))}
	</Box>
)
Fichas.propTypes = Tabla.propTypes

const Plazas = (props) => {
	const { d, contra } = props
	const angosta = useMediaQuery('(max-width: 899px)')
	const Vista = angosta ? Fichas : Tabla
	// Si ninguna plaza tiene con qué compararse, la columna sobra: se dice en una nota.
	const compara = d.plazas.some((p) => p.estado === 'ok' && p.pagos.pagos && p.pagos.anterior.monto)
	const hayPagos = d.plazas.some((p) => p.estado === 'ok' && p.pagos.pagos)
	return (
		<Seccion id="plazas" data-ayuda="direccion-plazas" titulo="Plazas" descripcion={`${d.pagos.otro_mes ? `Pagos de ${nombrePeriodo(d.pagos.periodo)}; visitas y gestores de ${nombrePeriodo(d.periodo)}` : `Pagos, visitas y gestores de ${nombrePeriodo(d.periodo)}`}; cartera y semáforo, de hoy. Cartera vigente: si la cuenta paga hoy, el pago es válido. Gestores: promedio por día hábil, personas distintas en el periodo (aunque ya no estén asignadas) y asignados hoy.`}>
			{d.plazas.length > 0 && <Vista {...props} compara={compara} conNota={(hayPagos && !compara) || d.sin_conectar.length > 0} />}
			{hayPagos && !compara && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1.5 }}>Sin comparación con el periodo anterior ({contra}): no tiene pagos válidos cargados.</Typography>}
			{d.sin_conectar.length > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: d.plazas.length ? 1.5 : 0 }}>Sin conectar ({numero(d.sin_conectar.length)}): {d.sin_conectar.join(', ')}. Todavía no mandan datos a este tablero.</Typography>}
		</Seccion>
	)
}
Plazas.propTypes = Tabla.propTypes

export default Plazas
