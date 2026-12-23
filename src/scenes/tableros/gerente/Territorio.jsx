// S08-c Territorio: el semáforo que el equipo ya usa para planear (Reportes › Semáforo de cuentas): sus 8 colores, a una fecha de referencia y con los
// días elegidos. Reglas y propuestas: docs/sprints/S08-tableros-gerente-direccion-plan.md, 3 c-2.
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, ButtonBase, MenuItem, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material'
import LimiteMapa from '../../../components/mapa/LimiteMapa'
import SelectorDias from '../../../components/pagos/SelectorDias'
import { enDias } from '../../../hooks/useDiasPagos'
import { colores } from '../../../tema/seroTheme'
import MapaColonias from './MapaColonias'
import { ORDEN_SEMAFORO, SEMAFORO, celda, fecha, nombreMes, numero, pct, pctDe, pesos, plural, textoAdeudo, tnum } from './comun'
import { Accion, Paginas, Parte, Pill, Punto, Seccion } from './piezas'
import useBajarCuentas from './useBajarCuentas'

const FILAS = 15
const porVencer = (c) => c.rojo + c.naranja + c.amarillo + c.verde
const ORDENES = [
	{ clave: 'adeudo', texto: 'Más adeudo sin gestión o vencido', dinero: true, valor: (c) => c.adeudo_negro + c.adeudo_gris },
	{ clave: 'sin', texto: 'Más cuentas sin gestión o vencidas', valor: (c) => c.negro + c.gris },
	{ clave: 'vencer', texto: 'Más cuentas con 30 días o menos', valor: porVencer },
	{ clave: 'cuentas', texto: 'Más cuentas', valor: (c) => c.cuentas },
	{ clave: 'cobertura', texto: 'Menos visitadas en el periodo', valor: (c) => -(c.visitadas / c.cuentas) },
]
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
			<Typography component="label" htmlFor="fecha-semaforo" sx={{ display: 'block', fontSize: 13, color: colores.texto2, mb: 0.5 }}>Fecha de referencia</Typography>
			<Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
				<TextField id="fecha-semaforo" type="date" size="small" value={texto} error={mal} onChange={(e) => poner(e.target.value)} onBlur={() => { if (!esDia(texto) || mal) setTexto(valor) }}
					inputProps={{ max: hoy, min: minimo ?? undefined, style: { padding: '5.5px 8px', fontSize: 13 } }} />
				<Pill activo={valor === hoy} onClick={() => onFecha('')}>Hoy</Pill>
			</Box>
			{mal && <Typography role="alert" sx={{ fontSize: 12, color: '#B42318', mt: 0.5 }}>No puede ser una fecha futura.</Typography>}
		</Box>
	)
}
FechaReferencia.propTypes = { valor: PropTypes.string.isRequired, hoy: PropTypes.string.isRequired, minimo: PropTypes.string, onFecha: PropTypes.func.isRequired }

// Una tarjeta: blanca como todo el sistema; el color del semáforo va en su franja y en su punto (el nombre y el número nunca dependen de él).
// Clic = filtrar; sus acciones van aparte, abajo.
const Tarjeta = ({ k, d, dinero, activa, onClick, onVer, onBajar, bajando, sinDescarga }) => {
	const s = SEMAFORO[k]
	const n = d.total[k]
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, borderRadius: '4px', border: `1px solid ${activa ? colores.marino : colores.linea}`, boxShadow: activa ? `0 0 0 1px ${colores.marino}` : 'none', bgcolor: activa ? colores.seleccion : colores.blanco, overflow: 'hidden' }}>
			<Box aria-hidden sx={{ height: 4, bgcolor: s.hex, borderBottom: k === 'blanco' ? `1px solid ${colores.borde}` : 0, boxSizing: 'content-box' }} />
			<ButtonBase aria-pressed={activa} onClick={onClick}
				sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', textAlign: 'left', px: 2, pt: 1.5, pb: 1, color: colores.tinta, '&:hover': { bgcolor: activa ? colores.accionSuaveHover : colores.banda }, '&:focus-visible': { boxShadow: `inset 0 0 0 2px ${colores.marino}` } }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: 14 }}>
					<Punto color={k} /><Box component="span" sx={{ fontWeight: 500, flex: 1, minWidth: 0 }}>{s.texto}</Box><Box component="span" sx={{ fontSize: 12, color: colores.texto3 }}>{s.nombre}</Box>
				</Box>
				<Box component="span" sx={{ fontSize: 28, fontWeight: 300, lineHeight: 1.25, mt: 0.75, ...tnum }}>{numero(n)} <Box component="span" sx={{ fontSize: 13, fontWeight: 400, color: colores.texto2, display: 'inline-block', whiteSpace: 'nowrap' }}>{n === 1 ? 'cuenta' : 'cuentas'} · {pct(pctDe(n, d.total.cuentas))}</Box></Box>
				{dinero && <Box component="span" sx={{ fontSize: 13, overflowWrap: 'anywhere', ...tnum }}>{pesos(d.total[`adeudo_${k}`])} de adeudo</Box>}
				<Box component="span" sx={{ fontSize: 12, mt: 0.5, color: colores.texto2 }}>{s.explica(d.dias, d.fecha, d.hoy)}</Box>
			</ButtonBase>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, px: 2, pb: 0.75, minHeight: 33, alignItems: 'center' }}>
				{n > 0 ? <><Accion onClick={onVer} aria-label={`Ver las cuentas de ${s.texto} (${s.nombre})`} sx={{ mx: 0, px: 0 }}>Ver cuentas</Accion>
					{onBajar && <Accion onClick={onBajar} disabled={bajando || sinDescarga} aria-label={`Descargar las cuentas de ${s.texto} (${s.nombre})`} sx={{ mx: 0, px: 0, '&.Mui-disabled': { color: colores.texto3 } }}>{bajando ? 'Preparando…' : 'Descargar'}</Accion>}</>
					: <Typography component="span" sx={{ fontSize: 13, color: colores.texto3 }}>Ninguna cuenta</Typography>}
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
			<Box role="group" aria-label="Semáforo de cuentas" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.5 }}>
				{ORDEN_SEMAFORO.map((k) => (
					<Tarjeta key={k} k={k} d={d} dinero={dinero} activa={color === k} onClick={() => onColor(color === k ? '' : k)} onVer={() => abrirLista({ color: k })}
						onBajar={puedeExportar ? () => bajar({ color: k }, { total: t[k], directa: d.descarga_directa, que: `Cuentas ${SEMAFORO[k].frase}` }) : undefined}
						bajando={bajando === k} sinDescarga={Boolean(bajando) || (t[k] > d.descarga_directa && grande.enCurso)} />
				))}
			</Box>
			{error && <Alert severity="error" sx={{ mt: 1.5 }} onClose={quitarError}>{error}</Alert>}
			<Box role="status" sx={{ mt: 1.5, fontSize: 13, color: colores.texto2, ...tnum }}>
				{color ? <><Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, color: colores.tinta, fontWeight: 500 }}><Punto color={color} />Mapa y tabla: solo {SEMAFORO[color].texto} ({SEMAFORO[color].nombre.toLowerCase()}).</Box> <Accion onClick={() => onColor('')} sx={{ mx: 0, minHeight: 24 }}>Ver todos los colores</Accion></>
					: 'Elige una tarjeta para ver solo ese color en el mapa y en la tabla.'}
			</Box>
			<Typography component="div" sx={{ mt: 0.5, fontSize: 13, color: colores.texto2, ...tnum }}>
				Los 8 colores suman las {numero(t.cuentas)} cuentas del padrón de hoy.
				{sinAdeudo > 0 && ` De ellas, ${numero(sinAdeudo)} no ${sinAdeudo === 1 ? 'trae' : 'traen'} adeudo de ${nombreMes(d.padron.mes_adeudo)}: ${sinAdeudo === 1 ? 'cuenta' : 'cuentan'} con $0.`}
				{fuera?.cuentas > 0 && <> Aparte, {plural(fuera.cuentas, 'cuenta tiene', 'cuentas tienen')} adeudo{dinero && ` (${pesos(fuera.total)})`} pero no {fuera.cuentas === 1 ? 'está' : 'están'} en el padrón. <Accion onClick={verFuera} sx={{ mx: 0, px: 0, minHeight: 24 }}>Ver cuáles ›</Accion></>}
			</Typography>

			<Box sx={{ mt: 3 }}>
				<LimiteMapa alto={400}><MapaColonias colonias={enMapa} color={color} elegida={colonia} onColonia={(c) => abrirLista({ colonia: c, ...(color ? { color } : {}) })} claveEncuadre={claveEncuadre} /></LimiteMapa>
			</Box>

			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', mt: 3, mb: 1.5 }}>
				<TextField size="small" label="Buscar colonia" value={busca} onChange={(e) => setBusca(e.target.value)} sx={{ width: 240 }} />
				{color ? <Typography sx={{ fontSize: 13, color: colores.texto2 }}>Ordenadas por cuentas {SEMAFORO[color].frase}.</Typography> : (
					<TextField select size="small" label="Ordenar por" value={def.clave} onChange={(e) => onVista({ orden: e.target.value, pagina: 1 })} sx={{ minWidth: 290 }}>{ordenes.map((o) => <MenuItem key={o.clave} value={o.clave}>{o.texto}</MenuItem>)}</TextField>
				)}
				{deChicas.length > 0 && !texto && <Pill activo={chicas} onClick={() => onVista({ chicas: !chicas, pagina: 1 })}>Colonias chicas · {numero(deChicas.length)}</Pill>}
			</Box>
			{filas.length === 0 ? <Typography sx={{ color: colores.texto2 }}>{texto ? `Ninguna colonia coincide con “${busca.trim()}”.` : 'Ninguna colonia tiene cuentas de este color.'}</Typography> : (
				<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px', overflowX: 'auto' }}>
					<Table size="small" aria-label="Colonias" sx={{ '& td, & th': { fontSize: 13, px: '4px', py: '6px' }, '& th': { fontSize: 11.5, letterSpacing: 0, textTransform: 'none' }, '& td:first-of-type, & th:first-of-type': { pl: '12px', position: 'sticky', left: 0, zIndex: 1, bgcolor: colores.blanco }, '& th:first-of-type': { bgcolor: colores.banda }, '& tr.Mui-selected td:first-of-type': { bgcolor: colores.seleccion }, '& td:last-of-type, & th:last-of-type': { pr: '12px' } }}>
						<TableHead>
							<TableRow>
								<TableCell>Colonia</TableCell><TableCell sx={celda}>Cuentas</TableCell>
								{ORDEN_SEMAFORO.map((k) => (
									<TableCell key={k} aria-label={`${SEMAFORO[k].texto} (${SEMAFORO[k].nombre})`} sx={{ ...celda, whiteSpace: 'normal', lineHeight: 1.2, verticalAlign: 'bottom', minWidth: 42, bgcolor: color === k ? colores.seleccion : undefined, fontWeight: color === k ? 500 : undefined }}>
										<Box component="span" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}><Punto color={k} />{SEMAFORO[k].texto}</Box>
									</TableCell>
								))}
								<TableCell sx={celda}><Tooltip title="Cuentas de la colonia visitadas en el periodo elegido arriba"><span>Visitadas</span></Tooltip></TableCell>
								{dinero && <TableCell sx={celda}>Adeudo</TableCell>}
							</TableRow>
						</TableHead>
						<TableBody>
							{visibles.map((c) => (
								<TableRow key={c.colonia} hover selected={c.colonia === colonia}>
									<TableCell sx={{ minWidth: 104, maxWidth: 240 }}><Accion onClick={() => abrirLista({ colonia: c.colonia, ...(color ? { color } : {}) })} sx={{ minHeight: 24 }}>{c.colonia}</Accion></TableCell>
									<TableCell sx={celda}>{numero(c.cuentas)}</TableCell>
									{ORDEN_SEMAFORO.map((k) => <TableCell key={k} sx={{ ...celda, color: c[k] ? colores.tinta : colores.texto3, bgcolor: color === k ? colores.seleccion : undefined, fontWeight: color === k ? 500 : 400 }}>{numero(c[k])}</TableCell>)}
									<TableCell sx={celda}>{pct(pctDe(c.visitadas, c.cuentas))}</TableCell>
									{dinero && <TableCell sx={celda}>{pesos(color ? c[`adeudo_${color}`] : c.adeudo)}</TableCell>}
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>
			)}
			<Paginas pagina={enPagina} porPagina={FILAS} total={filas.length} que="colonias" onPagina={(p) => onVista({ pagina: p })} />
			{dinero && color && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 1 }}>El adeudo de la tabla es solo el de las cuentas {SEMAFORO[color].frase}.</Typography>}
			{deChicas.length > 0 && !chicas && !texto && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 1 }}>Aparte, {plural(deChicas.length, 'colonia', 'colonias')} con menos de {d.colonia_chica} cuentas ({plural(deChicas.reduce((s, c) => s + c.cuentas, 0), 'cuenta', 'cuentas')} en total).</Typography>}
		</>
	)
}
Contenido.propTypes = { d: PropTypes.object.isRequired, ctx: PropTypes.object.isRequired, color: PropTypes.string, onColor: PropTypes.func.isRequired, colonia: PropTypes.string, abrirLista: PropTypes.func.isRequired, verFuera: PropTypes.func.isRequired, claveEncuadre: PropTypes.string, vista: PropTypes.object.isRequired, onVista: PropTypes.func.isRequired, puedeExportar: PropTypes.bool, grande: PropTypes.object.isRequired }

// La fecha y los días van fuera de lo que carga: si una fecha falla, se puede elegir otra.
const Territorio = ({ parte, fechaRef, hoy, onFecha, dias, ...resto }) => {
	const d = parte.data
	return (
		<Seccion id="territorio" titulo="Territorio: semáforo de cuentas"
			descripcion={<>Cómo {fechaRef === hoy ? 'está hoy' : 'estaba'} cada cuenta {fechaRef === hoy ? `(${fecha(hoy)})` : `el ${fecha(fechaRef)}`}, según su última visita{fechaRef === hoy ? '' : ' hasta ese día'}, de cualquier proceso,{dias.dias ? ` y ${enDias(dias.dias)} de validez` : ''}. {parte.actual && textoAdeudo(d?.adeudo)}</>}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 2, alignItems: 'flex-start', mb: 2 }}>
				<FechaReferencia valor={fechaRef} hoy={hoy} minimo={d?.primera_visita} onFecha={onFecha} />
				<SelectorDias key={dias.clave} preferencia={dias} valor={dias.dias} onCambio={dias.elegir} conBoton />
			</Box>
			<Parte parte={parte} nombre="el semáforo" esqueleto={<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.5 }}>{ORDEN_SEMAFORO.map((k) => <Skeleton key={k} variant="rounded" height={170} />)}</Box>}>
				{(x) => <Contenido d={x} {...resto} />}
			</Parte>
		</Seccion>
	)
}
Territorio.propTypes = { parte: PropTypes.object.isRequired, fechaRef: PropTypes.string.isRequired, hoy: PropTypes.string.isRequired, onFecha: PropTypes.func.isRequired, dias: PropTypes.object.isRequired }

export default Territorio
