// S19 Inicio › Tu día › Sistema: cómo van los procesos que corren solos, la copia de asistencia, el espacio y las conexiones.
// Lo que está mal va arriba y con palabras; lo demás, plegado. Se empieza de cero cada vez que se enciende el servidor, y se dice.
import { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import { sistemaRequest } from '../../api/inicio'
import { colores, iconos, letra } from '../../tema/nombres'
import { fecha, plural, tnum } from '../tableros/gerente/comun'
import { EsqueletoRenglones, NoSePudo } from './piezas'
import useRenovar from './useRenovar'

const hora = (t) => t?.slice(11, 16)
const haceTexto = (m) => (m < 1 ? 'hace menos de un minuto' : m < 120 ? `hace ${plural(m, 'minuto', 'minutos')}` : `hace ${plural(Math.floor(m / 60), 'hora', 'horas')}`)
const estadoDe = (p, desde) => ({
	bien: [colores.exito, CheckCircleOutlineIcon, `Corrió ${haceTexto(p.hace_min)}`],
	corriendo: [colores.texto3, CheckCircleOutlineIcon, 'Corre por primera vez en este momento'],
	sin_correr: [colores.texto3, CheckCircleOutlineIcon, `Aún no corre desde que encendió, a las ${desde}. Le toca a más tardar a las ${hora(p.siguiente)}`],
	fallo: [colores.error, ErrorOutlineIcon, `Falló ${haceTexto(p.hace_min)}. Se reintenta a las ${hora(p.siguiente)}`],
	tarde: [colores.error, ErrorOutlineIcon, `Debe correr cada ${plural(p.cada_min, 'minuto', 'minutos')} y ${p.hace_min === null ? 'no ha corrido' : `lleva ${haceTexto(p.hace_min).replace('hace ', '')} sin hacerlo`}`],
}[p.estado])
const PARTE = { bien: [colores.exito, CheckCircleOutlineIcon], aviso: [colores.aviso, WarningAmberIcon], mal: [colores.error, ErrorOutlineIcon], sin_revisar: [colores.error, ErrorOutlineIcon] }

const Linea = ({ color, Icono, nombre, texto }) => ( // eslint-disable-line react/prop-types
	<Box component="li" sx={{ display: 'grid', gridTemplateColumns: '20px minmax(0, 1fr)', columnGap: 1.25, py: 0.75 }}>
		<Icono aria-hidden sx={{ fontSize: iconos.normal, color, mt: '2px' }} />
		<Box sx={{ minWidth: 0 }}>
			<Typography component="span" sx={{ display: 'block' }}>{nombre}</Typography>
			<Typography component="span" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{texto}</Typography>
		</Box>
	</Box>
)

const Sistema = () => {
	const { data: d, error, cargando, reintentar } = useRenovar('sistema', sistemaRequest, 'No se pudo revisar el sistema.')
	const [abierto, setAbierto] = useState(false)
	if (cargando) return <EsqueletoRenglones n={3} />
	if (error) return <NoSePudo texto={error} onReintentar={reintentar} />
	const desde = hora(d.encendido_desde)
	const procesos = d.procesos.map((p) => { const [color, Icono, texto] = estadoDe(p, desde); return { clave: `p:${p.nombre}`, nombre: p.nombre, color, Icono, texto, mal: ['fallo', 'tarde'].includes(p.estado) } })
	const partes = d.partes.map((p) => { const [color, Icono] = PARTE[p.estado]; return { clave: `r:${p.nombre}`, nombre: p.nombre, color, Icono, texto: p.texto, mal: p.estado !== 'bien' } })
	const todas = [...partes, ...procesos]
	const mal = todas.filter((x) => x.mal)
	const bien = todas.filter((x) => !x.mal)
	const sinCorrer = d.procesos.filter((p) => p.estado === 'sin_correr').length
	const lineas = (l) => <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>{l.map(({ clave, ...x }) => <Linea key={clave} {...x} />)}</Box>
	return (
		<>
			<Typography sx={{ fontWeight: 500, color: mal.length ? colores.error : colores.tinta }}>{mal.length ? `${plural(mal.length, 'cosa necesita', 'cosas necesitan')} atención` : sinCorrer ? 'Sin fallas' : 'Todo al día'}</Typography>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1, ...tnum }}>
				Encendido desde {d.encendido_desde.slice(0, 10) === d.hoy ? 'hoy' : `el ${fecha(d.encendido_desde)}`} a las {desde}.{sinCorrer ? ` ${plural(sinCorrer, 'proceso aún no corre', 'procesos aún no corren')} por primera vez.` : ''}
			</Typography>
			{mal.length > 0 && lineas(mal)}
			<Button size="small" aria-expanded={abierto} onClick={() => setAbierto(!abierto)} sx={{ mx: -1 }}>{abierto ? 'Ocultar lo que está bien' : `Ver ${plural(bien.length, 'revisión', 'revisiones')} sin problema`}</Button>
			{abierto && lineas(bien)}
		</>
	)
}

export default Sistema
