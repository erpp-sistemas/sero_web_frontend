// S08-c Territorio: semáforo de la cartera por colonia, con los días elegidos. Reemplaza lo útil de Reportes › Semáforo de cuentas (plan, 1.5).
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, ButtonBase, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material'
import LimiteMapa from '../../../components/mapa/LimiteMapa'
import { enDias } from '../../../hooks/useDiasPagos'
import { colores } from '../../../tema/seroTheme'
import MapaColonias from './MapaColonias'
import { ORDEN_SEMAFORO, SEMAFORO, SEMANAS, celda, fecha, numero, pct, pctDe, pesos, plural, textoAdeudo, tnum } from './comun'
import { Accion, Paginas, Pill, Punto, Seccion } from './piezas'

const FILAS = 15
const EXPLICA = {
	verde: (d) => `Su última visita fue hace ${enDias(Math.max(d.dias - d.margen, 0))} o menos: si pagan hoy, el pago es válido.`,
	amarillo: (d) => `Todavía valen, pero en los próximos ${enDias(d.margen)} su última visita deja de contar.`,
	rojo: (d) => `Su última visita fue hace más de ${enDias(d.dias)}: si pagan hoy, el pago no es válido.`,
	gris: () => 'Ningún gestor las ha visitado nunca.',
}
const sinVentana = (c) => c.rojo + c.gris
const ORDENES = [
	{ clave: 'adeudo', texto: 'Más adeudo sin visita vigente', dinero: true, valor: (c) => c.adeudo_rojo + c.adeudo_gris },
	{ clave: 'sin', texto: 'Más cuentas sin visita vigente', valor: sinVentana },
	{ clave: 'vencer', texto: 'Más por vencer', valor: (c) => c.amarillo },
	{ clave: 'cuentas', texto: 'Más cuentas', valor: (c) => c.cuentas },
	{ clave: 'cobertura', texto: 'Menos visitadas en el periodo', valor: (c) => -(c.visitadas / c.cuentas) },
]
const normal = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const alfabeto = new Intl.Collator('es')

// vista = { orden, busca, chicas, pagina }: vive en la dirección, para que el tablero regrese igual.
const Territorio = ({ d, color, onColor, colonia, abrirLista, claveEncuadre, vista, onVista }) => {
	const dinero = d.ve_dinero && Boolean(d.adeudo?.mes)
	const ordenes = ORDENES.filter((o) => dinero || !o.dinero)
	const { orden, chicas, pagina } = vista
	const [busca, setBusca] = useState(vista.busca)
	useEffect(() => {
		if (busca === vista.busca) return undefined
		const t = setTimeout(() => onVista({ busca, pagina: 1 }), 250)
		return () => clearTimeout(t)
	}, [busca]) // eslint-disable-line react-hooks/exhaustive-deps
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
	const fuera = d.adeudo?.fuera_del_padron

	return (
		<Seccion id="territorio" titulo="Territorio: semáforo de la cartera"
			descripcion={<>Cómo está hoy ({fecha(d.hoy)}) cada cuenta según su última visita, de cualquier proceso, y los {enDias(d.dias)} que elegiste. {textoAdeudo(d.adeudo)}</>}>
			{t.cuentas === 0 ? <Typography sx={{ color: colores.texto2 }}>No hay cuentas en el padrón de este servicio.</Typography> : (
				<>
					{d.dias < d.margen && <Alert severity="info" sx={{ mb: 2 }}>Con {enDias(d.dias)} toda visita vigente vence en los próximos {enDias(d.margen)}: por eso ninguna cuenta sale en verde.</Alert>}
					<Box role="group" aria-label="Estado de las cuentas" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1 }}>
						{ORDEN_SEMAFORO.map((k) => (
							<ButtonBase key={k} aria-pressed={color === k} onClick={() => onColor(color === k ? '' : k)}
								sx={{ display: 'block', textAlign: 'left', p: 1.5, borderRadius: '4px', border: `1px solid ${color === k ? colores.marino : colores.linea}`, bgcolor: color === k ? colores.seleccion : colores.blanco, '&:hover': { bgcolor: color === k ? colores.seleccion : colores.banda }, minWidth: 0 }}>
								<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: colores.texto2, fontSize: 13 }}><Punto color={k} />{SEMAFORO[k].texto}</Box>
								<Typography component="div" sx={{ fontSize: 24, fontWeight: 300, color: colores.tinta, lineHeight: 1.2, mt: 0.5, ...tnum }}>{numero(t[k])} <Box component="span" sx={{ fontSize: 13, fontWeight: 400, color: colores.texto3 }}>{pct(pctDe(t[k], t.cuentas))}</Box></Typography>
								{dinero && <Typography component="div" sx={{ fontSize: 12, color: colores.texto3, overflowWrap: 'anywhere', ...tnum }}>{pesos(t[`adeudo_${k}`])}</Typography>}
							</ButtonBase>
						))}
					</Box>
					<Box aria-hidden sx={{ display: 'flex', gap: '2px', height: 8, mt: 1 }}>
						{ORDEN_SEMAFORO.filter((k) => t[k]).map((k) => <Box key={k} sx={{ flexGrow: t[k], flexBasis: 0, minWidth: 2, bgcolor: SEMAFORO[k].hex, borderRadius: '4px', opacity: color && color !== k ? 0.3 : 1 }} />)}
					</Box>
					<Box role="status" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1.5, alignItems: 'center', minHeight: 32, mt: 1, fontSize: 13, color: colores.texto2 }}>
						{color ? <><span>{EXPLICA[color](d)}</span>{t[color] > 0 && <Accion onClick={() => abrirLista({ color })} sx={{ mx: 0 }}>Ver y descargar las {numero(t[color])} ›</Accion>}</>
							: <span>Elige un estado para verlo en el mapa y en la tabla. {ORDEN_SEMAFORO.filter((k) => t[k]).map((k) => `${SEMAFORO[k].texto}: ${EXPLICA[k](d).charAt(0).toLowerCase()}${EXPLICA[k](d).slice(1)}`).join(' ')}</span>}
					</Box>
					{t.amarillo > 0 && (!color || color === 'amarillo') && (
						<Box role="group" aria-label="Cuándo vencen" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', mt: 1 }}>
							<Typography component="span" sx={{ fontSize: 13, color: colores.texto2 }}>Por vencer:</Typography>
							{SEMANAS.map((s) => (
								<Pill key={s.clave} disabled={!t.semanas[s.clave].cuentas} onClick={() => abrirLista({ semana: s.clave })}>{s.texto} · {numero(t.semanas[s.clave].cuentas)}</Pill>
							))}
						</Box>
					)}

					<Box sx={{ mt: 3 }}>
						<LimiteMapa alto={400}><MapaColonias colonias={enMapa} color={color} elegida={colonia} onColonia={(c) => abrirLista({ colonia: c, ...(color ? { color } : {}) })} claveEncuadre={claveEncuadre} /></LimiteMapa>
					</Box>

					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', mt: 3, mb: 1.5 }}>
						<TextField size="small" label="Buscar colonia" value={busca} onChange={(e) => setBusca(e.target.value)} sx={{ width: 240 }} />
						{color ? <Typography sx={{ fontSize: 13, color: colores.texto2 }}>Ordenadas por cuentas {SEMAFORO[color].plural}.</Typography> : (
							<TextField select size="small" label="Ordenar por" value={def.clave} onChange={(e) => onVista({ orden: e.target.value, pagina: 1 })} sx={{ minWidth: 260 }}>{ordenes.map((o) => <MenuItem key={o.clave} value={o.clave}>{o.texto}</MenuItem>)}</TextField>
						)}
						{deChicas.length > 0 && !texto && <Pill activo={chicas} onClick={() => onVista({ chicas: !chicas, pagina: 1 })}>Colonias chicas · {numero(deChicas.length)}</Pill>}
					</Box>
					{filas.length === 0 ? <Typography sx={{ color: colores.texto2 }}>{texto ? `Ninguna colonia coincide con “${busca.trim()}”.` : 'Ninguna colonia con este estado.'}</Typography> : (
						<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px', overflowX: 'auto' }}>
							<Table size="small" aria-label="Colonias" sx={{ minWidth: 660, '& td, & th': { fontSize: 13, px: '6px', py: '6px' }, '& td:first-of-type, & th:first-of-type': { pl: '12px' } }}>
								<TableHead>
									<TableRow>
										<TableCell>Colonia</TableCell><TableCell sx={celda}>Cuentas</TableCell>
										{ORDEN_SEMAFORO.map((k) => <TableCell key={k} sx={{ ...celda, whiteSpace: 'normal', fontWeight: color === k ? 600 : undefined }}><Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}><Punto color={k} lado={8} />{k === 'gris' ? 'Nunca' : SEMAFORO[k].texto}</Box></TableCell>)}
										<TableCell sx={celda}><Tooltip title="Cuentas de la colonia visitadas en el periodo elegido arriba"><span>Visitadas</span></Tooltip></TableCell>
										{dinero && <TableCell sx={celda}>Adeudo</TableCell>}
									</TableRow>
								</TableHead>
								<TableBody>
									{visibles.map((c) => (
										<TableRow key={c.colonia} hover selected={c.colonia === colonia}>
											<TableCell sx={{ minWidth: 120, maxWidth: 260 }}><Accion onClick={() => abrirLista({ colonia: c.colonia, ...(color ? { color } : {}) })} sx={{ minHeight: 24 }}>{c.colonia}</Accion></TableCell>
											<TableCell sx={celda}>{numero(c.cuentas)}</TableCell>
											{ORDEN_SEMAFORO.map((k) => <TableCell key={k} sx={{ ...celda, color: c[k] ? colores.tinta : colores.texto3, fontWeight: color === k ? 500 : 400 }}>{numero(c[k])}</TableCell>)}
											<TableCell sx={celda}>{pct(pctDe(c.visitadas, c.cuentas))}</TableCell>
											{dinero && <TableCell sx={celda}>{pesos(color ? c[`adeudo_${color}`] : c.adeudo)}</TableCell>}
										</TableRow>
									))}
								</TableBody>
							</Table>
						</TableContainer>
					)}
					<Paginas pagina={enPagina} porPagina={FILAS} total={filas.length} que="colonias" onPagina={(p) => onVista({ pagina: p })} />
					{dinero && color && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 1 }}>El adeudo de la tabla es solo el de las cuentas {SEMAFORO[color].plural}.</Typography>}
					{deChicas.length > 0 && !chicas && !texto && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 1 }}>Aparte, {plural(deChicas.length, 'colonia', 'colonias')} con menos de {d.colonia_chica} cuentas ({plural(deChicas.reduce((s, c) => s + c.cuentas, 0), 'cuenta', 'cuentas')} en total).</Typography>}
					{dinero && fuera?.cuentas > 0 && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 1, ...tnum }}>Además, {plural(fuera.cuentas, 'cuenta tiene', 'cuentas tienen')} adeudo de ese mes ({pesos(fuera.total)}) pero no {fuera.cuentas === 1 ? 'está' : 'están'} en el padrón: no {fuera.cuentas === 1 ? 'es' : 'son'} de ninguna colonia. Con {fuera.cuentas === 1 ? 'ella' : 'ellas'}, el adeudo del servicio es {pesos(d.adeudo.total)}.</Typography>}
				</>
			)}
		</Seccion>
	)
}
Territorio.propTypes = { d: PropTypes.object.isRequired, color: PropTypes.string, onColor: PropTypes.func.isRequired, colonia: PropTypes.string, abrirLista: PropTypes.func.isRequired, claveEncuadre: PropTypes.string, vista: PropTypes.object.isRequired, onVista: PropTypes.func.isRequired }

export default Territorio
