// S20 Mi cuenta › Mi actividad: lo que hizo en SERO los últimos 90 días, con enlace a dónde está. El tipo vive en la dirección (?tipo=).
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Link, Typography } from '@mui/material'
import HistoryIcon from '@mui/icons-material/History'
import { miActividadRequest } from '../../api/miCuenta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { Pill, Tarjeta } from '../../components/piezas'
import { colores, letra, pesoLetra } from '../../tema/nombres'
import { EstadoPantalla } from '../usuarios/componentes/comunes'
import { Apoyo, Fallo, Lista, Renglones } from './comun'
import { horaDe, nombreDia, porDia } from './fechas'

const TIPOS = [['', 'Todo'], ['fotos', 'Fotos'], ['ubicaciones', 'Ubicación de visitas'], ['posiciones', 'Posición de predios'], ['asignaciones', 'Asignaciones'], ['descargas', 'Descargas'], ['administracion', 'Administración']]
const NADA = { filas: [], siguiente: null, sinLeer: [], listo: false }

const Actividad = () => {
	const [busqueda, setBusqueda] = useSearchParams()
	const pedido = busqueda.get('tipo') ?? ''
	const tipo = TIPOS.some(([t]) => t === pedido) ? pedido : ''
	const [lista, setLista] = useState(NADA)
	const [cargando, setCargando] = useState(true)
	const [error, setError] = useState('')
	const turno = useRef(0)

	const pedir = useCallback((antes) => {
		const mio = ++turno.current
		setCargando(true)
		setError('')
		if (!antes) setLista(NADA)
		miActividadRequest({ ...(tipo ? { tipo } : {}), ...(antes ? { antes } : {}) })
			.then(({ data }) => {
				if (turno.current !== mio) return
				setLista((l) => ({ filas: antes ? [...l.filas, ...data.filas] : data.filas, siguiente: data.siguiente, sinLeer: data.sin_leer, listo: true, dias: data.dias }))
			})
			.catch((e) => { if (turno.current === mio) setError(mensajeDeError(e, 'No se pudo cargar tu actividad.')) })
			.finally(() => { if (turno.current === mio) setCargando(false) })
	}, [tipo])
	useEffect(() => {
		pedir()
		return () => { turno.current += 1 }
	}, [pedir])

	const elegir = (t) => setBusqueda((previa) => {
		const p = new URLSearchParams(previa)
		if (t) p.set('tipo', t)
		else p.delete('tipo')
		return p
	}, { replace: true })

	return (
		<Tarjeta id="mc-actividad" titulo="Mi actividad" descripcion="Lo que hiciste en SERO en los últimos 90 días. Solo tú la ves aquí.">
			<Box role="group" aria-label="Tipo de actividad" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
				{TIPOS.map(([t, texto]) => <Pill key={t} texto={texto} activo={t === tipo} onClick={() => elegir(t)} />)}
			</Box>
			{lista.sinLeer.length > 0 && <Alert severity="warning" sx={{ mb: 2 }}>No se pudo leer: {lista.sinLeer.join(', ')}. Lo demás sí está completo.</Alert>}
			{porDia(lista.filas).map((g) => (
				<Box key={g.dia} component="section" aria-label={nombreDia(g.dia)} sx={{ mb: 3 }}>
					<Typography component="h3" sx={{ fontSize: letra.apoyo, fontWeight: pesoLetra.titulo, color: colores.texto2, mb: 1 }}>{nombreDia(g.dia)}</Typography>
					<Lista>
						{g.filas.map((f, i) => (
							<Box component="li" key={`${f.cuando}-${i}`} sx={{ display: 'grid', gridTemplateColumns: '48px minmax(0, 1fr)', gap: 1.5 }}>
								<Apoyo sx={{ color: colores.texto3, fontFeatureSettings: '"tnum"', pt: '1px' }}>{horaDe(f.cuando)}</Apoyo>
								<Box sx={{ minWidth: 0 }}>
									<Typography sx={{ overflowWrap: 'anywhere' }}>
										{f.ruta ? <Link component={RouterLink} to={f.ruta} underline="always" sx={{ color: colores.tinta, textDecorationColor: colores.borde, '&:hover': { color: colores.accion } }}>{f.texto}</Link> : f.texto}
									</Typography>
									{(f.cuenta || f.detalle || f.plaza) && <Apoyo sx={{ overflowWrap: 'anywhere' }}>{[f.cuenta && `Cuenta ${f.cuenta}`, f.detalle, f.plaza].filter(Boolean).join(' · ')}</Apoyo>}
								</Box>
							</Box>
						))}
					</Lista>
				</Box>
			))}
			{cargando && <Renglones n={lista.filas.length ? 2 : 6} />}
			{error && <Fallo texto={error} onReintentar={() => pedir(lista.siguiente ?? undefined)} />}
			{!cargando && !error && lista.listo && !lista.filas.length && (
				<EstadoPantalla dentro icono={HistoryIcon} titulo={tipo ? 'Nada de este tipo en 90 días' : 'Todavía no hay actividad'} descripcion={tipo ? 'Prueba con otro tipo o con “Todo”.' : 'Aquí aparecerá lo que subas, corrijas, asignes o descargues.'} />
			)}
			{!cargando && !error && lista.siguiente && <Button variant="outlined" onClick={() => pedir(lista.siguiente)}>Ver más</Button>}
		</Tarjeta>
	)
}
export default Actividad
