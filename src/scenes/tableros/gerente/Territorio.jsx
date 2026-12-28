// S08-c Territorio: el semáforo que el equipo ya usa para planear (Reportes › Semáforo de cuentas): sus 8 colores, a una fecha de referencia y con los
// días elegidos. Reglas y propuestas: docs/sprints/S08-tableros-gerente-direccion-plan.md, 3 c-2.
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, ButtonBase, MenuItem, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import LimiteMapa from '../../../components/mapa/LimiteMapa'
import { enDias } from '../../../hooks/useDiasPagos'
import { fijaIzquierda, fijaIzquierdaEncabezado, filaSolida, tablaAlFinal, tablaEnTarjeta } from '../../../components/piezas/estilos'
import { colores, esquinas, letra, pesoLetra } from '../../../tema/nombres'
import MapaColonias from './MapaColonias'
import { ORDEN_SEMAFORO, SEMAFORO, celda, fecha, nombreMes, numero, pct, pctDe, pesos, plural, textoAdeudo, tnum } from './comun'
import { Accion, Paginas, Parte, Pill, Punto, Seccion } from './piezas'
import useBajarCuentas from './useBajarCuentas'

const FILAS = 15
// La tabla junta los colores en lo que se puede hacer: ir ya (sin visitar o vencidas) y no dejar que venzan. Los ocho salen al abrir la colonia.
const sinVisita = (c) => c.negro + c.gris
const porVencer = (c) => c.rojo + c.naranja
const GRUPOS = [
	{ clave: 'sin', texto: 'Sin visitar o vencidas', colores: ['negro', 'gris'], valor: sinVisita },
	{ clave: 'vencer', texto: 'Vencen en 14 días', colores: ['rojo', 'naranja'], valor: porVencer },
]
const ORDENES = [
	{ clave: 'adeudo', texto: 'Más adeudo sin visitar o vencido', dinero: true, valor: (c) => c.adeudo_negro + c.adeudo_gris },
	{ clave: 'sin', texto: 'Más cuentas sin visitar o vencidas', valor: sinVisita },
	{ clave: 'vencer', texto: 'Más cuentas que vencen en 14 días', valor: porVencer },
	{ clave: 'cuentas', texto: 'Más cuentas', valor: (c) => c.cuentas },
	{ clave: 'cobertura', texto: 'Menos visitadas en el periodo', valor: (c) => -(c.visitadas / c.cuentas) },
]
const Debajo = ({ children }) => <Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>{children}</Box>
Debajo.propTypes = { children: PropTypes.node }
const normal = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const alfabeto = new Intl.Collator('es')
const esDia = (t) => /^20\d{2}-\d{2}-\d{2}$/.test(t)

// Fecha de referencia. Al escribirla, el navegador manda fechas a medias (año 0002): solo se aplica una completa y que no sea futura.
const FechaReferencia = ({ valor, hoy, minimo, onFecha }) => {
	const [texto, setTexto] = useState(valor)
	useEffect(() => setTexto(valor), [valor])
	const mal = esDia(texto) && texto > hoy
	const poner = (t) => { setTexto(t); if (esDia(t) && t <= hoy && t !== valor) onFecha(t === hoy ? '' : t) }
	return (
		<Box>
			<Typography component="label" htmlFor="fecha-semaforo" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.texto2, mb: 0.5 }}>Fecha de referencia</Typography>
			<Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
				<TextField id="fecha-semaforo" type="date" size="small" value={texto} error={mal} onChange={(e) => poner(e.target.value)} onBlur={() => { if (!esDia(texto) || mal) setTexto(valor) }}
					inputProps={{ max: hoy, min: minimo ?? undefined, style: { padding: '5.5px 8px', fontSize: letra.apoyo } }} />
				<Pill activo={valor === hoy} onClick={() => onFecha('')}>Hoy</Pill>
			</Box>
			{mal && <Typography role="alert" sx={{ fontSize: letra.nota, color: colores.error, mt: 0.5 }}>No puede ser una fecha futura.</Typography>}
		</Box>
	)
}
FechaReferencia.propTypes = { valor: PropTypes.string.isRequired, hoy: PropTypes.string.isRequired, minimo: PropTypes.string, onFecha: PropTypes.func.isRequired }

const CON_ARO = ['negro', 'blanco'] // su franja se confunde con la tarjeta (el negro en oscuro, el blanco en claro): lleva el aro del semáforo

// Una tarjeta: blanca como todo el sistema; el color del semáforo va en su franja y en su punto (el nombre y el número nunca dependen de él).
// Clic = filtrar; sus acciones van aparte, abajo.
const Tarjeta = ({ k, d, dinero, activa, onClick, onVer, onBajar, bajando, sinDescarga }) => {
	const s = SEMAFORO[k]
	const n = d.total[k]
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, borderRadius: esquinas.tarjeta, border: `1px solid ${activa ? colores.marino : colores.linea}`, boxShadow: activa ? `0 0 0 1px ${colores.marino}` : 'none', bgcolor: activa ? colores.seleccion : colores.tarjeta, overflow: 'hidden' }}>
			<Box aria-hidden sx={{ height: 4, bgcolor: s.hex, borderBottom: CON_ARO.includes(k) ? `1px solid ${colores.aroSemaforo}` : 0, boxSizing: 'content-box' }} />
			<ButtonBase aria-pressed={activa} onClick={onClick}
				sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', textAlign: 'left', px: 2, pt: 1.5, pb: 1, color: colores.tinta, '&:hover': { bgcolor: activa ? colores.accionSuaveHover : colores.banda }, '&:focus-visible': { boxShadow: `inset 0 0 0 2px ${colores.marino}` } }}>
				<Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75, fontSize: letra.cuerpo }}>
					<Punto color={k} /><Box component="span" sx={{ fontWeight: 500, flex: 1, minWidth: 0 }}>{s.texto}</Box><Box component="span" sx={{ fontSize: letra.nota, color: colores.texto3 }}>{s.nombre}</Box>
				</Box>
				<Box component="span" sx={{ fontSize: letra.cifraChica, fontWeight: pesoLetra.titulo, lineHeight: 1.25, mt: 0.75, ...tnum }}>{numero(n)} <Box component="span" sx={{ fontSize: letra.apoyo, fontWeight: 400, color: colores.texto2, display: 'inline-block', whiteSpace: 'nowrap' }}>{n === 1 ? 'cuenta' : 'cuentas'} ({pct(pctDe(n, d.total.cuentas))})</Box></Box>
				{dinero && <Box component="span" sx={{ fontSize: letra.apoyo, overflowWrap: 'anywhere', ...tnum }}>{pesos(d.total[`adeudo_${k}`])} de adeudo</Box>}
				<Box component="span" sx={{ fontSize: letra.nota, mt: 0.5, color: colores.texto2 }}>{s.explica(d.dias, d.fecha, d.hoy)}</Box>
			</ButtonBase>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, px: 2, pb: 0.75, minHeight: 33, alignItems: 'center' }}>
				{n > 0 ? <><Accion onClick={onVer} aria-label={`Ver las cuentas de ${s.texto} (${s.nombre})`} sx={{ mx: 0, px: 0 }}>Ver cuentas</Accion>
					{onBajar && <Accion onClick={onBajar} disabled={bajando || sinDescarga} aria-label={`Descargar las cuentas de ${s.texto} (${s.nombre})`} sx={{ mx: 0, px: 0, '&.Mui-disabled': { color: colores.texto3 } }}>{bajando ? 'Preparando…' : 'Descargar'}</Accion>}</>
					: <Typography component="span" sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Ninguna cuenta</Typography>}
			</Box>
		</Box>
	)
}
Tarjeta.propTypes = { k: PropTypes.string.isRequired, d: PropTypes.object.isRequired, dinero: PropTypes.bool, activa: PropTypes.bool, onClick: PropTypes.func.isRequired, onVer: PropTypes.func.isRequired, onBajar: PropTypes.func, bajando: PropTypes.bool, sinDescarga: PropTypes.bool }

// vista = { orden, busca, chicas, pagina }: vive en la dirección, para que el tablero regrese igual.
const Contenido = ({ d, ctx, color, onColor, colonia, abrirLista, verFuera, claveEncuadre, vista, onVista, puedeExportar, grande }) => {
	const dinero = d.ve_dinero && Boolean(d.adeudo?.mes)
	const ordenes = ORDENES.filter((o) => dinero || !o.dinero)
	const { orden, chicas, pagina } = vista
	const [busca, setBusca] = useState(vista.busca)
	useEffect(() => {
		if (busca === vista.busca) return undefined
		const t = setTimeout(() => onVista({ busca, pagina: 1 }), 250)
		return () => clearTimeout(t)
	}, [busca]) // eslint-disable-line react-hooks/exhaustive-deps
	const { bajando, error, bajar, quitarError } = useBajarCuentas({ ctx, grande })
	const t = d.total
	const def = ordenes.find((o) => o.clave === orden) ?? ordenes[0]
	const valor = color ? (c) => c[color] : def.valor
	const esChica = (c) => c.cuentas < d.colonia_chica
	const deChicas = d.colonias.filter(esChica)
	const texto = normal(busca.trim())
	const filas = useMemo(
		() => d.colonias.filter((c) => (texto ? normal(c.colonia).includes(texto) : chicas || !esChica(c)) && (!color || c[color] > 0)).sort((a, b) => valor(b) - valor(a) || b.cuentas - a.cuentas || alfabeto.compare(a.colonia, b.colonia)),
		[d, texto, chicas, color, def.clave], // eslint-disable-line react-hooks/exhaustive-deps
	)
	// El mapa sigue a la tabla: las colonias chicas solo salen si se piden (con ellas los círculos se enciman).
	const enMapa = useMemo(() => (chicas ? d.colonias : d.colonias.filter((c) => c.cuentas >= d.colonia_chica)), [d, chicas])
	const enPagina = Math.min(pagina, Math.max(1, Math.ceil(filas.length / FILAS)))
	const visibles = filas.slice((enPagina - 1) * FILAS, enPagina * FILAS)
	const fuera = d.fuera_del_padron
	const sinAdeudo = d.padron.sin_adeudo

	if (t.cuentas === 0) return <Typography sx={{ color: colores.texto2 }}>No hay cuentas en el padrón de este servicio.</Typography>
	return (
		<>
			<Box data-ayuda="gerente-semaforo" role="group" aria-label="Semáforo de cuentas" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.5 }}>
				{ORDEN_SEMAFORO.map((k) => (
					<Tarjeta key={k} k={k} d={d} dinero={dinero} activa={color === k} onClick={() => onColor(color === k ? '' : k)} onVer={() => abrirLista({ color: k })}
						onBajar={puedeExportar ? () => bajar({ color: k }, { total: t[k], directa: d.descarga_directa, que: `Cuentas ${SEMAFORO[k].frase}` }) : undefined}
						bajando={bajando === k} sinDescarga={Boolean(bajando) || (t[k] > d.descarga_directa && grande.enCurso)} />
				))}
			</Box>
			{error && <Alert severity="error" sx={{ mt: 1.5 }} onClose={quitarError}>{error}</Alert>}
			<Box role="status" sx={{ mt: color ? 1.5 : 0, fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>
				{color && <><Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, color: colores.tinta, fontWeight: 500 }}><Punto color={color} />Mapa y tabla: solo {SEMAFORO[color].texto} ({SEMAFORO[color].nombre.toLowerCase()}).</Box> <Accion onClick={() => onColor('')} sx={{ mx: 0, minHeight: 24 }}>Ver todos los colores</Accion></>}
			</Box>
			<Typography component="div" sx={{ mt: 0.5, fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>
				{numero(t.cuentas)} cuentas en el padrón.
				{sinAdeudo > 0 && ` ${numero(sinAdeudo)} sin adeudo de ${nombreMes(d.padron.mes_adeudo)}: ${sinAdeudo === 1 ? 'cuenta' : 'cuentan'} con $0.`}
				{fuera?.cuentas > 0 && <> Aparte, {plural(fuera.cuentas, 'cuenta tiene', 'cuentas tienen')} adeudo{dinero && ` (${pesos(fuera.total)})`} pero no {fuera.cuentas === 1 ? 'está' : 'están'} en el padrón. <Accion onClick={verFuera} sx={{ mx: 0, px: 0, minHeight: 24 }}>Ver cuáles ›</Accion></>}
			</Typography>

			<Box sx={{ mt: 3 }}>
				<LimiteMapa alto={400}><MapaColonias colonias={enMapa} color={color} elegida={colonia} onColonia={(c) => abrirLista({ colonia: c, ...(color ? { color } : {}) })} claveEncuadre={claveEncuadre} /></LimiteMapa>
			</Box>

			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', mt: 3, mb: 1.5 }}>
				<TextField size="small" label="Buscar colonia" value={busca} onChange={(e) => setBusca(e.target.value)} sx={{ width: 240 }} />
				{color ? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Ordenadas por cuentas {SEMAFORO[color].frase}.</Typography> : (
					<TextField select size="small" label="Ordenar por" value={def.clave} onChange={(e) => onVista({ orden: e.target.value, pagina: 1 })} sx={{ minWidth: 290 }}>{ordenes.map((o) => <MenuItem key={o.clave} value={o.clave}>{o.texto}</MenuItem>)}</TextField>
				)}
				{deChicas.length > 0 && !texto && <Pill activo={chicas} onClick={() => onVista({ chicas: !chicas, pagina: 1 })}>Colonias con menos de {d.colonia_chica} cuentas ({numero(deChicas.length)})</Pill>}
			</Box>
			{filas.length === 0 ? <Typography sx={{ color: colores.texto2 }}>{texto ? `Ninguna colonia coincide con “${busca.trim()}”.` : 'Ninguna colonia tiene cuentas de este color.'}</Typography> : (
				<>
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1 }}>
						{color ? 'Toca una colonia para ver sus ocho colores y sus cuentas.' : '“Sin visitar o vencidas” junta las negras y las grises; “Vencen en 14 días”, las rojas y las naranjas. Toca una colonia para ver sus ocho colores y sus cuentas.'}
					</Typography>
					<TableContainer data-ayuda="gerente-colonias" sx={filas.length > FILAS ? tablaEnTarjeta : tablaAlFinal}>
						<Table size="small" aria-label="Colonias" sx={{ '& td, & th': { fontSize: letra.apoyo, px: { xs: '4px', sm: '8px' }, py: '6px', verticalAlign: 'top' }, '& th': { fontSize: letra.chicaMas, letterSpacing: 0, whiteSpace: 'normal', lineHeight: 1.25, verticalAlign: 'bottom' } }}>
							<TableHead>
								<TableRow>
									<TableCell sx={fijaIzquierdaEncabezado}>Colonia</TableCell><TableCell sx={celda}>Cuentas</TableCell>
									{(color ? [{ clave: color, texto: SEMAFORO[color].texto, colores: [color] }] : GRUPOS).map((g) => (
										<TableCell key={g.clave} sx={{ textAlign: 'right' }}>
											<Box component="span" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
												<Box component="span" aria-hidden sx={{ display: 'flex', gap: 0.5 }}>{g.colores.map((k) => <Punto key={k} color={k} />)}</Box>
												{g.texto}
											</Box>
										</TableCell>
									))}
									{dinero && <TableCell sx={{ textAlign: 'right' }}>{color ? 'Adeudo de ese color' : 'Adeudo'}</TableCell>}
								</TableRow>
							</TableHead>
							<TableBody>
								{visibles.map((c) => (
									<TableRow key={c.colonia} hover selected={c.colonia === colonia} sx={filaSolida}>
										<TableCell sx={{ ...fijaIzquierda, minWidth: 104, maxWidth: { xs: 130, sm: 280 } }}><Accion onClick={() => abrirLista({ colonia: c.colonia, ...(color ? { color } : {}) })} sx={{ minHeight: 24 }}>{c.colonia}</Accion></TableCell>
										<TableCell sx={celda}>{numero(c.cuentas)}{!color && def.clave === 'cobertura' && <Debajo>{pct(pctDe(c.visitadas, c.cuentas))} visitadas</Debajo>}</TableCell>
										{color ? <TableCell sx={celda}>{numero(c[color])}</TableCell> : GRUPOS.map((g) => (
											<TableCell key={g.clave} sx={{ ...celda, color: g.valor(c) ? colores.tinta : colores.texto3 }}>
												{numero(g.valor(c))}{g.clave === 'sin' && def.clave === 'adeudo' && c.adeudo_negro + c.adeudo_gris > 0 && <Debajo>{pesos(c.adeudo_negro + c.adeudo_gris)}</Debajo>}
											</TableCell>
										))}
										{dinero && <TableCell sx={celda}>{pesos(color ? c[`adeudo_${color}`] : c.adeudo)}</TableCell>}
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				</>
			)}
			<Paginas pagina={enPagina} porPagina={FILAS} total={filas.length} que="colonias" onPagina={(p) => onVista({ pagina: p })} />
		</>
	)
}
Contenido.propTypes = { d: PropTypes.object.isRequired, ctx: PropTypes.object.isRequired, color: PropTypes.string, onColor: PropTypes.func.isRequired, colonia: PropTypes.string, abrirLista: PropTypes.func.isRequired, verFuera: PropTypes.func.isRequired, claveEncuadre: PropTypes.string, vista: PropTypes.object.isRequired, onVista: PropTypes.func.isRequired, puedeExportar: PropTypes.bool, grande: PropTypes.object.isRequired }

// La fecha va fuera de lo que carga: si una fecha falla, se puede elegir otra. Los días son los del selector de arriba.
const Territorio = ({ parte, fechaRef, hoy, onFecha, dias, ...resto }) => {
	const cuando = fechaRef === hoy ? `hoy (${fecha(hoy)})` : `el ${fecha(fechaRef)}`
	const d = parte.data
	return (
		<Seccion id="territorio" data-ayuda="gerente-territorio" titulo="Territorio: semáforo de cuentas"
			descripcion={<>
				El semáforo muestra cómo está la cartera en una fecha; lo demás del tablero, lo que pasó en el periodo.
				<Box component="span" sx={{ display: 'block' }}>Cada cuenta {cuando}, según su última visita{fechaRef === hoy ? '' : ' hasta ese día'}{dias ? ` y ${enDias(dias)} de validez` : ''}. Toca un color para ver solo esas cuentas.</Box>
				{parte.actual && <Box component="span" sx={{ display: 'block' }}>{textoAdeudo(d?.adeudo)}</Box>}
			</>}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 2, alignItems: 'flex-start', mb: 2 }}>
				<FechaReferencia valor={fechaRef} hoy={hoy} minimo={d?.primera_visita} onFecha={onFecha} />
			</Box>
			<Parte parte={parte} nombre="el semáforo" esqueleto={<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.5 }}>{ORDEN_SEMAFORO.map((k) => <Skeleton key={k} variant="rounded" height={170} />)}</Box>}>
				{(x) => <Contenido d={x} {...resto} />}
			</Parte>
		</Seccion>
	)
}
Territorio.propTypes = { parte: PropTypes.object.isRequired, fechaRef: PropTypes.string.isRequired, hoy: PropTypes.string.isRequired, onFecha: PropTypes.func.isRequired, dias: PropTypes.number }

export default Territorio
