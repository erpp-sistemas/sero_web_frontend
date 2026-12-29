// S15-d: lo que se lleva elegido (colonias, áreas y cuentas sueltas), de qué colores es y cuántas se asignarían.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, Skeleton, Typography } from '@mui/material'
import { Pill } from '../../components/piezas'
import { colores, letra } from '../../tema/nombres'
import { ORDEN_SEMAFORO, SEMAFORO, nombreMes, tnum } from '../tableros/gerente/comun'
import { Punto } from '../tableros/gerente/piezas'
import { cuentas, numero, plural } from './comun'
import { conColonia, cuantasSon, deEse, sinArea, vacio } from './grupo'

const A_LA_VISTA = 5

const Elegidas = ({ lectura, seleccion, mesAdeudo, enMapa }) => {
	const [todas, setTodas] = useState(false)
	const { grupo, colores: prendidos, conGestor, cambiar, limpiar } = seleccion
	const poner = (g) => cambiar({ grupo: g })
	const r = lectura.data
	if (vacio(grupo)) return <Typography sx={{ color: colores.texto2 }}>Todavía no eliges nada. {enMapa ? 'Dibuja un área, o toca una colonia o una cuenta.' : 'Marca una o varias colonias, o cambia a “Mapa” para dibujar un área.'}</Typography>
	const piezas = [
		...grupo.colonias.map((c) => ({ clave: `c${c}`, texto: c, quitar: () => poner(conColonia(grupo, c)) })),
		...grupo.areas.map((_, i) => ({ clave: `a${i}`, texto: `Área ${i + 1}`, quitar: () => poner(sinArea(grupo, i)) })),
		...(grupo.cuentas.length ? [{ clave: 'sueltas', texto: plural(grupo.cuentas.length, 'cuenta suelta', 'cuentas sueltas'), quitar: () => poner({ ...grupo, cuentas: [] }) }] : []),
	]
	const conGestorHay = r ? prendidos.reduce((s, k) => s + r.colores[k].con_gestor, 0) : 0
	return (
		<Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1 }}>
				{piezas.slice(0, todas ? undefined : A_LA_VISTA).map((p) => <Chip key={p.clave} size="small" label={p.texto} onDelete={p.quitar} title={p.texto} sx={{ maxWidth: '100%', height: 28 }} />)}
			</Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5, ml: -0.75 }}>
				{piezas.length > A_LA_VISTA && <Button size="small" onClick={() => setTodas((v) => !v)}>{todas ? 'Ver menos' : `Ver ${numero(piezas.length - A_LA_VISTA)} más`}</Button>}
				<Button size="small" onClick={limpiar}>Empezar de nuevo</Button>
			</Box>
			{lectura.error && <Alert severity="error" action={<Button color="inherit" size="small" onClick={lectura.recargar}>Reintentar</Button>}>{lectura.error.mensaje}</Alert>}
			{!r ? !lectura.error && <Box aria-busy="true" aria-label="Contando las cuentas">{[0, 1, 2].map((i) => <Skeleton key={i} height={32} />)}</Box> : (
				<Box aria-busy={!lectura.actual} sx={{ opacity: lectura.actual ? 1 : 0.45, transition: 'opacity 150ms' }}>
					<Typography role="status" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, ...tnum }}>Se asignarían {numero(cuantasSon(r, seleccion))} de {cuentas(r.total)}</Typography>
					<Typography component="p" sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1.5, mb: 0.75 }}>¿Cuáles tomar? Toca para poner o quitar.</Typography>
					<Box role="group" aria-label="Cuáles tomar" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
						{ORDEN_SEMAFORO.filter((k) => r.colores[k].libres + r.colores[k].con_gestor > 0).map((k) => (
							<Pill key={k} activo={prendidos.includes(k)} texto={<><Punto color={k} />{SEMAFORO[k].texto}</>} conteo={numero(deEse(r.colores[k], conGestor))} title={SEMAFORO[k].explica(r.dias, 0, 0)}
								onClick={() => cambiar((e) => ({ colores: e.colores.includes(k) ? e.colores.filter((x) => x !== k) : [...e.colores, k] }))} />
						))}
					</Box>
					{conGestorHay > 0 && (
						<FormControlLabel sx={{ mt: 1, ml: '-6px', mr: 0, alignItems: 'flex-start', '& .MuiFormControlLabel-label': { fontSize: letra.apoyo, color: colores.tinta, pt: '5px' } }} control={<Checkbox size="small" sx={{ p: 0.5, mr: 0.5 }} checked={conGestor} onChange={(e) => cambiar({ conGestor: e.target.checked })} />}
							label={`Tomar también ${conGestorHay === 1 ? 'la que ya tiene gestor' : `las ${numero(conGestorHay)} que ya tienen gestor`}: ${conGestorHay === 1 ? 'cambiaría' : 'cambiarían'} de manos.`} />
					)}
					<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 1, fontSize: letra.nota, color: colores.texto3, display: 'grid', gap: 0.5, ...tnum }}>
						{r.sueltas > 0 && <li>{plural(r.sueltas, 'cuenta suelta se toma', 'cuentas sueltas se toman')} siempre, porque {r.sueltas === 1 ? 'la elegiste' : 'las elegiste'} una por una.</li>}
						{r.sin_adeudo > 0 && <li>{plural(r.sin_adeudo, 'cuenta no se puede', 'cuentas no se pueden')} asignar: {r.sin_adeudo === 1 ? 'no tiene' : 'no tienen'} adeudo{mesAdeudo ? ` de ${nombreMes(mesAdeudo, true)}` : ''}.</li>}
						{grupo.sin.length > 0 && <li>{plural(grupo.sin.length, 'cuenta la quitaste', 'cuentas las quitaste')} en el mapa.</li>}
						{r.sin_posicion > 0 && <li>{plural(r.sin_posicion, 'cuenta no sale', 'cuentas no salen')} en el mapa porque no {r.sin_posicion === 1 ? 'tiene' : 'tienen'} posición, pero sí {r.sin_posicion === 1 ? 'cuenta' : 'cuentan'}.</li>}
					</Box>
				</Box>
			)}
		</Box>
	)
}
Elegidas.propTypes = { lectura: PropTypes.object.isRequired, seleccion: PropTypes.object.isRequired, mesAdeudo: PropTypes.string, enMapa: PropTypes.bool }

export default Elegidas
