// S18 Fichas (beta), paso 1: qué les falta. Cada ficha trae su acción; la que queda completa sale de la lista y se puede deshacer.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Link as Enlace } from 'react-router-dom'
import { Alert, Box, Button, Link, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import { sinDomicilioRequest } from '../../api/fichasBeta'
import { Pill, Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import { colores } from '../../tema/nombres'
import { celda } from '../tableros/gerente/comun'
import { Accion, Paginas } from '../tableros/gerente/piezas'
import useArreglo, { PERMISO } from './Arreglo'
import { fecha, fichas, numero, pesos, tnum, useDescarga } from './comun'
import { EN_BLANCO, accionDe, queLeFalta } from './pasos'

const POR_PAGINA = 50
const FILTROS = [['', 'Todas', () => true], ['evidencia', 'Foto de evidencia', (f) => f.falta.includes('evidencia')], ['fachada', 'Foto de fachada', (f) => f.falta.includes('fachada')], ['ubicacion', 'Ubicación', (f) => f.falta.includes('ubicacion')]]
const porMonto = (a, b) => b.total - a.total || a.cuenta.localeCompare(b.cuenta)

export const Cuenta = ({ cuenta, puede }) => (puede('cuenta_beta', 'read') ? <Link component={Enlace} to={`/cuenta/${encodeURIComponent(cuenta)}`}>{cuenta}</Link> : cuenta)
Cuenta.propTypes = { cuenta: PropTypes.string.isRequired, puede: PropTypes.func.isRequired }

const Lista = ({ nombre, queFalta, filas, puede, accion, abriendo }) => {
	const [pedida, setPedida] = useState(1)
	const pagina = Math.min(pedida, Math.max(1, Math.ceil(filas.length / POR_PAGINA)))
	return (
		<>
			<TableContainer sx={tablaEnTarjeta}>
				<Table size="small" aria-label={nombre} sx={{ ...compacta, minWidth: 820 }}>
					<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Cuenta</TableCell><TableCell>{queFalta}</TableCell><TableCell>Gestor</TableCell><TableCell>Visita</TableCell><TableCell sx={celda}>Monto pagado</TableCell><TableCell>Qué hacer</TableCell></TableRow></TableHead>
					<TableBody>
						{filas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map((f) => {
							const a = accion(f)
							return (
								<TableRow key={f.cuenta} hover sx={filaSolida}>
									<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap', ...tnum }}><Cuenta cuenta={f.cuenta} puede={puede} /></TableCell>
									<TableCell>{a.que}</TableCell>
									<TableCell>{f.gestor}</TableCell>
									<TableCell sx={{ whiteSpace: 'nowrap', ...tnum }}>{fecha(f.fecha_gestion)}</TableCell>
									<TableCell sx={celda}>{pesos(f.total)}</TableCell>
									<TableCell sx={{ whiteSpace: 'nowrap' }}>{a.texto ? <Accion disabled={Boolean(abriendo)} onClick={a.hacer} aria-label={`${a.texto}, cuenta ${f.cuenta}`}>{abriendo === f.cuenta ? 'Abriendo…' : a.texto}</Accion> : <Box component="span" sx={{ color: colores.texto3 }}>{a.nota}</Box>}</TableCell>
								</TableRow>
							)
						})}
					</TableBody>
				</Table>
			</TableContainer>
			<Paginas pagina={pagina} porPagina={POR_PAGINA} total={filas.length} que="fichas" onPagina={setPedida} />
		</>
	)
}
Lista.propTypes = { nombre: PropTypes.string.isRequired, queFalta: PropTypes.string.isRequired, filas: PropTypes.array.isRequired, puede: PropTypes.func.isRequired, accion: PropTypes.func.isRequired, abriendo: PropTypes.string }

const PasoCompletar = ({ ctx, d, filtros, url, poner, puede, leyendo, onRevision, onCambio }) => {
	const verRevision = puede('pagos_validos_beta', 'read')
	const faltan = d.cuentas.filter((f) => f.falta.length).sort(porMonto)
	const enBlanco = d.cuentas.filter((f) => f.avisos.length).sort(porMonto)
	const sinDomicilio = enBlanco.filter((f) => f.avisos.includes('sin_domicilio')).length
	const excel = useDescarga()
	const fijar = () => { if (url.paso !== 'completar') poner({ paso: 'completar' }) } // al completar la última, no se cambia de paso sin avisar
	const arreglo = useArreglo({ filtros, onCambio, onRevision: (f) => onRevision(f, [f]) })
	const abrir = (f, que, tipo) => { fijar(); arreglo.abrir(f, que, tipo) }
	const puedeCon = (que) => verRevision && puede(...PERMISO[que])
	const sinPermiso = faltan.some((f) => !puedeCon(accionDe(f.falta)?.que ?? 'foto'))
	const filtro = FILTROS.find(([k]) => k === (url.ver ?? '')) ?? FILTROS[0]
	const conteos = FILTROS.map(([k, t, si]) => [k, t, faltan.filter(si).length]).filter(([k, , n]) => !k || n)
	const vistas = faltan.filter(filtro[2])
	const lista = vistas.length ? vistas : faltan
	const { hecho } = arreglo
	const suya = hecho?.cuenta ? d.cuentas.find((f) => f.cuenta === hecho.cuenta) : null
	const comoQuedo = !hecho?.cuenta ? hecho?.texto : leyendo ? `${hecho.texto} Revisando cómo quedó la ficha…` : suya && !suya.falta.length ? `La ficha de la cuenta ${hecho.cuenta} ya está lista.` : suya ? `${hecho.texto} A la ficha de la cuenta ${hecho.cuenta} todavía le falta: ${queLeFalta(suya.falta).toLowerCase()}.` : hecho.texto
	return (
		<>
			{hecho && (hecho.error
				? <Alert severity="warning" onClose={arreglo.olvidar} sx={{ mb: 2 }}>{hecho.error}</Alert>
				: <Alert severity="success" role="status" onClose={arreglo.olvidar} sx={{ mb: 2 }}>{comoQuedo}{hecho.deshacer && !leyendo && <>{' '}<Accion onClick={hecho.deshacer} sx={{ minHeight: 24 }}>Deshacer</Accion></>}</Alert>)}
			{!faltan.length ? (
				<Tarjeta id="paso-completar" data-ayuda="fichas-faltan" titulo="A ninguna ficha le falta nada.">
					<Button variant="contained" onClick={() => poner({ paso: 'revisar', ver: null }, { nuevo: true })}>Seguir a Revisar</Button>
				</Tarjeta>
			) : (
				<Tarjeta id="paso-completar" data-ayuda="fichas-faltan" titulo={faltan.length === 1 ? '¿Qué le falta a esta ficha?' : `¿Qué les falta a estas ${fichas(faltan.length)}?`}>
					{conteos.length > 2 && <Box role="group" aria-label="Qué les falta" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>{conteos.map(([k, t, n]) => <Pill key={k} texto={t} conteo={numero(n)} activo={filtro[0] === k} onClick={() => poner({ ver: k })} />)}</Box>}
					<Lista key={filtro[0]} nombre="Fichas a las que les falta algo" queFalta="Qué falta" filas={lista} puede={puede} abriendo={arreglo.abriendo} accion={(f) => {
						const a = accionDe(f.falta)
						return { que: queLeFalta(f.falta), ...(a && puedeCon(a.que) ? { texto: a.texto, hacer: () => abrir(f, a.que, a.tipo) } : { nota: 'Sin permiso' }) }
					}} />
					{sinPermiso && <Typography sx={{ color: colores.texto2, mt: 1.5 }}>Pide a un administrador los permisos para ver Pagos válidos (beta) y para corregir las fotos y la ubicación de las visitas.</Typography>}
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
						{lista.some((f) => puedeCon(accionDe(f.falta)?.que ?? 'foto')) && <Button variant="contained" onClick={() => { fijar(); onRevision(lista[0], lista) }}>{lista.length === 1 ? 'Completarla' : 'Completar la primera'}</Button>}
						<Button onClick={() => poner({ paso: 'revisar', ver: null }, { nuevo: true })}>{faltan.length === 1 ? 'Seguir sin completarla' : 'Seguir sin completarlas'}</Button>
					</Box>
				</Tarjeta>
			)}
			{enBlanco.length > 0 && (
				<Tarjeta id="paso-blanco" titulo="¿Cuáles saldrían con algo en blanco?" sx={{ mt: 2 }}>
					{enBlanco.some((f) => f.avisos.includes('sin_posicion')) && <Typography sx={{ color: colores.texto2 }}>Sin la posición del predio, la ficha sale sin mapa.</Typography>}
					{sinDomicilio > 0 && <Typography sx={{ color: colores.texto2 }}>El domicilio viene del padrón del municipio. Descarga la lista para pedirlo.</Typography>}
					<Box sx={{ mt: 1.5 }}>
						<Lista nombre="Fichas que saldrían con algo en blanco" queFalta="Qué queda en blanco" filas={enBlanco} puede={puede} abriendo={arreglo.abriendo} accion={(f) => {
							const que = f.avisos.map((a, i) => (i ? EN_BLANCO[a].toLowerCase() : EN_BLANCO[a])).join(' y ')
							if (!f.avisos.includes('sin_posicion')) return { que, nota: 'Pedirlo al municipio' }
							return { que, ...(puedeCon('posicion') ? { texto: 'Poner la posición', hacer: () => abrir(f, 'posicion') } : { nota: 'Sin permiso' }) }
						}} />
					</Box>
					{sinDomicilio > 0 && puede('fichas_beta', 'export') && <Button variant="outlined" sx={{ mt: 1.5 }} disabled={excel.bajando} onClick={() => excel.bajar(() => sinDomicilioRequest(ctx, d.mes), `Cuentas sin domicilio ${d.mes}.xlsx`)}>{excel.bajando ? 'Descargando…' : 'Descargar la lista para pedirlo'}</Button>}
					{excel.error && <Alert severity="error" sx={{ mt: 1.5 }}>{excel.error}</Alert>}
				</Tarjeta>
			)}
			{arreglo.dialogo}
		</>
	)
}
PasoCompletar.propTypes = { ctx: PropTypes.object.isRequired, d: PropTypes.object.isRequired, filtros: PropTypes.object.isRequired, url: PropTypes.object.isRequired, poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired, leyendo: PropTypes.bool.isRequired, onRevision: PropTypes.func.isRequired, onCambio: PropTypes.func.isRequired }

export default PasoCompletar
