// S08-e Comparación de plazas: una fila por plaza y servicio, con su semáforo debajo. En pantallas angostas, una ficha por plaza.
import PropTypes from 'prop-types'
import { Box, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery } from '@mui/material'
import { colores } from '../../../tema/seroTheme'
import { ORDEN_SEMAFORO, SEMAFORO, celda, fecha, nombrePeriodo, numero, pct, pesos, plural, textoAdeudo, tnum } from '../gerente/comun'
import { Accion, Punto, Seccion } from '../gerente/piezas'

const SIN = {
	sin_datos: (m) => (m === 'tarda' ? 'Sin datos: tardó demasiado en responder.' : 'Sin datos: no se pudo leer esta plaza.'),
	preparando: () => 'Estamos preparando sus datos por primera vez. Tarda unos minutos.',
	sin_padron: () => 'Todavía no tiene cuentas cargadas.',
}

// Contra el periodo anterior: flecha y %, con el monto anterior al alcance.
const Contra = ({ p }) => {
	if (!p.pagos.pagos) return '—'
	if (!p.pagos.anterior.monto) return <Box component="span" sx={{ color: colores.texto3 }}>sin datos antes</Box>
	const v = Math.round(((p.pagos.monto - p.pagos.anterior.monto) / p.pagos.anterior.monto) * 100)
	if (!v) return 'Igual'
	return <Box component="span" title={`Antes: ${pesos(p.pagos.anterior.monto)}`} sx={{ color: v > 0 ? colores.exito : '#B42318', fontWeight: 500 }}>{v > 0 ? '▲' : '▼'} {numero(Math.abs(v))}%</Box>
}
Contra.propTypes = { p: PropTypes.object.isRequired }

const Validos = ({ p }) => (p.pagos.pagos ? <>{pesos(p.pagos.monto)}<Box component="span" sx={{ display: 'block', fontSize: 12, color: colores.texto3 }}>{plural(p.pagos.validos, 'pago', 'pagos')}</Box></>
	: <Box component="span" sx={{ color: colores.texto2, whiteSpace: 'normal' }}>Sin pagos cargados{p.pagos.ultimo_pago ? `; el último, del ${fecha(p.pagos.ultimo_pago)}` : ''}</Box>)
Validos.propTypes = { p: PropTypes.object.isRequired }

const Comision = ({ p }) => {
	if (!p.comision) return <Box component="span" sx={{ color: colores.texto2, whiteSpace: 'normal' }}>Sin porcentaje definido</Box>
	if (!p.pagos.pagos) return '—'
	return <>{pesos(p.comision.comision)}<Box component="span" sx={{ display: 'block', fontSize: 12, color: colores.texto3 }}>{numero(p.comision.porcentaje * 100)}%</Box></>
}
Comision.propTypes = { p: PropTypes.object.isRequired }

const Gestores = ({ g }) => <>{numero(g.en_campo)}<Box component="span" sx={{ display: 'block', fontSize: 12, color: colores.texto3 }}>{g.asignados ? `de ${numero(g.asignados)}` : 'sin asignados'}</Box></>
Gestores.propTypes = { g: PropTypes.object.isRequired }
const Cartera = ({ c }) => <>{pct(c.pct)}<Box component="span" sx={{ display: 'block', fontSize: 12, color: colores.texto3 }}>de {numero(c.cuentas)}</Box></>
Cartera.propTypes = { c: PropTypes.object.isRequired }

// Los 8 colores en cifras, siempre con nombre para quien no los distingue.
const Semaforo = ({ de, valor, onVer }) => (
	<ButtonBase onClick={onVer} aria-label={`Semáforo de ${de}: ${ORDEN_SEMAFORO.map((c) => `${SEMAFORO[c].texto} ${numero(valor(c))}`).join(', ')}. Ver el detalle`}
		sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1.75, rowGap: 0.5, justifyContent: 'flex-start', minHeight: 32, px: 0.75, mx: -0.75, borderRadius: '4px', fontSize: 13, color: colores.texto2, ...tnum, '&:hover': { bgcolor: colores.banda }, '&.Mui-focusVisible': { boxShadow: `inset 0 0 0 2px ${colores.marino}` } }}>
		{ORDEN_SEMAFORO.map((c) => <Box component="span" key={c} title={`${SEMAFORO[c].nombre}: ${SEMAFORO[c].texto}`} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, whiteSpace: 'nowrap' }}><Punto color={c} />{numero(valor(c))}</Box>)}
		<Box component="span" sx={{ color: colores.accion, fontWeight: 500 }}>Ver ›</Box>
	</ButtonBase>
)
Semaforo.propTypes = { de: PropTypes.string.isRequired, valor: PropTypes.func.isRequired, onVer: PropTypes.func.isRequired }

const Nombre = ({ p, abrir }) => (abrir ? <Accion onClick={() => abrir()} aria-label={`Abrir el Tablero de Gerente de ${p.nombre}`} sx={{ fontSize: 14, my: { md: '-7px' } }}>{p.nombre}{'\u00a0›'}</Accion>
	: <Box component="span" sx={{ fontWeight: 500, color: colores.tinta }}>{p.nombre}</Box>)
Nombre.propTypes = { p: PropTypes.object.isRequired, abrir: PropTypes.func }

const SinDatos = ({ p, onReintentar }) => <Box component="span" sx={{ color: colores.texto2 }}>{SIN[p.estado]?.(p.motivo)}{p.estado !== 'sin_padron' && <Accion onClick={onReintentar} sx={{ ml: 1, my: { md: '-7px' } }}>Reintentar</Accion>}</Box>
SinDatos.propTypes = { p: PropTypes.object.isRequired, onReintentar: PropTypes.func.isRequired }

const claveDe = (p) => `${p.id_plaza}-${p.id_servicio ?? 0}`

const Tabla = ({ d, contra, abrirGerente, verSemaforo, onReintentar }) => {
	const c = d.ve_comision
	const columnas = 8 + (c ? 1 : 0)
	const t = d.total
	const total = { pagos: { pagos: t.pagos, validos: t.validos, monto: t.monto, anterior: t.anterior } }
	return (
		<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px' }}>
			<Table size="small" aria-label="Comparación de plazas" sx={{ '& td, & th': { fontSize: 13, px: '7px', py: '8px', verticalAlign: 'top' }, '& th': { verticalAlign: 'bottom', lineHeight: 1.25, whiteSpace: 'normal' }, minWidth: c ? 700 : 600 }}>
				<TableHead>
					<TableRow>
						<TableCell>Plaza</TableCell><TableCell sx={celda}>Días</TableCell><TableCell sx={celda}>Pagos válidos</TableCell><TableCell sx={celda}>Contra {contra}</TableCell>{c && <TableCell sx={celda}>Comisión estimada</TableCell>}
						<TableCell sx={celda}>% válido</TableCell><TableCell sx={celda}>Gestores en campo</TableCell><TableCell sx={celda}>Visitas por gestor al día</TableCell><TableCell sx={celda}>Cartera vigente</TableCell>
					</TableRow>
				</TableHead>
				<TableBody>
					{d.plazas.map((p) => {
						if (p.estado !== 'ok') return <TableRow key={claveDe(p)}><TableCell><Nombre p={p} /></TableCell><TableCell colSpan={columnas - 1}><SinDatos p={p} onReintentar={onReintentar} /></TableCell></TableRow>
						return [
							<TableRow key={claveDe(p)} sx={{ '& td': { borderBottom: 0, pb: '2px !important' } }}>
								<TableCell><Nombre p={p} abrir={abrirGerente(p)} /></TableCell><TableCell sx={celda}>{d.dias}</TableCell><TableCell sx={celda}><Validos p={p} /></TableCell><TableCell sx={celda}><Contra p={p} /></TableCell>{c && <TableCell sx={celda}><Comision p={p} /></TableCell>}
								<TableCell sx={celda}>{pct(p.pagos.pct_valido)}</TableCell><TableCell sx={celda}><Gestores g={p.gestores} /></TableCell><TableCell sx={celda}>{numero(p.visitas_por_dia)}</TableCell><TableCell sx={celda}><Cartera c={p.cartera} /></TableCell>
							</TableRow>,
							<TableRow key={`${claveDe(p)}-semaforo`}>
								<TableCell colSpan={columnas}>
									<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 3 }}>
										<Semaforo de={p.nombre} valor={(k) => p.semaforo[k].cuentas} onVer={() => verSemaforo(claveDe(p))} />
										<Pie p={p} />
									</Box>
									<Adeudo a={p.adeudo} />
								</TableCell>
							</TableRow>,
						]
					})}
					{t.plazas > 1 && (
						<TableRow sx={{ '& td': { fontWeight: 500, color: colores.tinta, borderBottom: 0, bgcolor: colores.banda } }}>
							<TableCell>Total</TableCell><TableCell sx={celda}>{d.dias}</TableCell><TableCell sx={celda}><Validos p={total} /></TableCell><TableCell sx={celda}><Contra p={total} /></TableCell>{c && <TableCell sx={celda}>{t.comision && t.pagos ? pesos(t.comision.comision) : '—'}</TableCell>}
							<TableCell sx={celda}>{pct(t.pct_valido)}</TableCell><TableCell sx={celda}><Gestores g={t.gestores} /></TableCell><TableCell /><TableCell sx={celda}><Cartera c={t.cartera} /></TableCell>
						</TableRow>
					)}
				</TableBody>
			</Table>
		</TableContainer>
	)
}
Tabla.propTypes = { d: PropTypes.object.isRequired, contra: PropTypes.string, abrirGerente: PropTypes.func.isRequired, verSemaforo: PropTypes.func.isRequired, onReintentar: PropTypes.func.isRequired }

const Pie = ({ p }) => <Typography component="span" sx={{ fontSize: 13, color: p.focos.length ? '#B42318' : colores.texto2 }}>{p.focos.length ? plural(p.focos.length, 'foco rojo', 'focos rojos') : 'Sin focos rojos'}</Typography>
Pie.propTypes = { p: PropTypes.object.isRequired }

// El adeudo cargado es el de un mes y no baja con los pagos: siempre se dice de cuál es (regla en el servidor, SP de la cartera).
const Adeudo = ({ a }) => (a ? <Typography sx={{ fontSize: 13, color: colores.texto2, mt: 0.5, ...tnum }}>{a.mes && <Box component="span" sx={{ color: colores.tinta }}>{pesos(a.total)} · </Box>}{textoAdeudo(a)}</Typography> : null)
Adeudo.propTypes = { a: PropTypes.object }

const Dato = ({ nombre, children }) => (
	<Box sx={{ minWidth: 0 }}>
		<Typography component="dt" sx={{ fontSize: 12, color: colores.texto3 }}>{nombre}</Typography>
		<Typography component="dd" sx={{ m: 0, color: colores.tinta, ...tnum }}>{children}</Typography>
	</Box>
)
Dato.propTypes = { nombre: PropTypes.string.isRequired, children: PropTypes.node }

const Fichas = ({ d, contra, abrirGerente, verSemaforo, onReintentar }) => (
	<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 2 }}>
		{d.plazas.map((p) => (
			<Box component="li" key={claveDe(p)} sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px', p: 2 }}>
				<Nombre p={p} abrir={p.estado === 'ok' ? abrirGerente(p) : null} />
				{p.estado !== 'ok' ? <Box sx={{ mt: 0.5 }}><SinDatos p={p} onReintentar={onReintentar} /></Box> : (
					<>
						<Box component="dl" sx={{ m: 0, mt: 1, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.5 }}>
							<Dato nombre={`Pagos válidos, ${d.dias} días`}><Validos p={p} /></Dato><Dato nombre={`Contra ${contra}`}><Contra p={p} /></Dato>
							{d.ve_comision && <Dato nombre="Comisión estimada"><Comision p={p} /></Dato>}<Dato nombre="% válido">{pct(p.pagos.pct_valido)}</Dato>
							<Dato nombre="Gestores en campo"><Gestores g={p.gestores} /></Dato><Dato nombre="Visitas por gestor al día">{numero(p.visitas_por_dia)}</Dato>
							<Dato nombre="Cartera vigente"><Cartera c={p.cartera} /></Dato><Dato nombre="Focos"><Pie p={p} /></Dato>
						</Box>
						<Box sx={{ mt: 1.5 }}><Semaforo de={p.nombre} valor={(k) => p.semaforo[k].cuentas} onVer={() => verSemaforo(claveDe(p))} /></Box>
						<Adeudo a={p.adeudo} />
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
		<Seccion id="plazas" titulo="Plazas" descripcion={`Pagos de ${nombrePeriodo(d.pagos.periodo)}; visitas y gestores de ${nombrePeriodo(d.periodo)}; cartera y semáforo, de hoy. Cartera vigente: si la cuenta paga hoy, el pago es válido.`}>
			{d.plazas.length > 0 && <Vista {...props} />}
			{d.sin_conectar.length > 0 && <Typography sx={{ fontSize: 13, color: colores.texto2, mt: d.plazas.length ? 1.5 : 0 }}>Sin conectar ({numero(d.sin_conectar.length)}): {d.sin_conectar.join(', ')}. Todavía no mandan datos a este tablero.</Typography>}
		</Seccion>
	)
}
Plazas.propTypes = Tabla.propTypes

export default Plazas
