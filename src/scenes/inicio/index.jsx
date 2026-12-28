// S19 Inicio (beta) (/inicio): lo que espera de ti, tu día y a dónde volver (plan docs/sprints/S19-inicio-plan.md, etapas a, b y c).
// Al principio solo lo ve quien tiene inicio_beta.read (Superadmin); los demás siguen con /home, que no cambia.
import { useCallback, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, Navigate } from 'react-router-dom'
import { Alert, Box, Button } from '@mui/material'
import useAvisoAbierto from '../../components/avisos/useAvisoAbierto' // S20-c
import useContexto from '../../hooks/useContexto'
import useMisPermisos from '../../hooks/useMisPermisos'
import { INICIO_ANTERIOR } from '../../hooks/rutaInicio'
import TemaSero from '../../tema/TemaSero'
import { estiloPagina } from '../../tema/nombres'
import { EncabezadoPagina } from '../usuarios/componentes/comunes'
import { mayuscula } from '../tableros/gerente/comun'
import Accesos from './Accesos'
import Pendientes from './Pendientes'
import TuDia from './TuDia'

const enMexico = (opciones) => new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', ...opciones }).format(new Date())
const saludo = () => {
	const h = Number(enMexico({ hour: '2-digit', hourCycle: 'h23' }))
	return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}
// "Regularización predial" → "Predial", como en los tableros.
const servicioCorto = (s) => { const x = String(s ?? '').trim().replace(/^regularización\s+(de\s+)?/i, ''); return x.charAt(0).toUpperCase() + x.slice(1) }
const propio = (t) => t.toLowerCase().replace(/(^|\s)\p{L}/gu, (x) => x.toUpperCase())

const Inicio = () => {
	const nombre = useSelector((state) => state.user.name)
	const { cargando: cargandoPermisos, error, tiene } = useMisPermisos()
	const { listo, nota } = useAvisoAbierto() // al llegar desde un aviso, primero se elige su plaza
	const cargando = cargandoPermisos || !listo
	const { plaza, servicio, proceso } = useContexto()
	const ctx = useMemo(() => (plaza && servicio ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso?.id_proceso ?? null } : null), [plaza, servicio, proceso])
	const base = ctx ? `${ctx.idPlaza}|${ctx.idServicio}|${ctx.idProceso}` : 'sin'
	const lugar = [plaza?.nombre_plaza, servicioCorto(servicio?.nombre_servicio)].filter(Boolean).join(' · ') // claridad: nombres
	const [vistos, setVistos] = useState({ base: null, claves: null }) // las claves de los pendientes en pantalla; null mientras cargan
	const alVer = useCallback((b, claves) => setVistos({ base: b, claves }), [])
	if (error || (!cargando && !tiene('inicio_beta.read'))) return <Navigate to={INICIO_ANTERIOR} replace />
	const primero = propio(String(nombre ?? '').trim().split(/\s+/)[0] ?? '')
	const dia = tiene('operacion.read') || tiene('tablero_gerente.read') || tiene('tablero_direccion.read') || tiene('sistema_salud.read')
	return (
		<TemaSero>
			<Box sx={{ ...estiloPagina, minHeight: 0, pb: { xs: 3, md: 1 } }}>
				<EncabezadoPagina eyebrow="Inicio · beta" titulo={`${saludo()}${primero ? `, ${primero}` : ''}`}
					descripcion={`${mayuscula(enMexico({ weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''))}${lugar ? `. ${lugar}` : ''}`}
					acciones={<Button component={Link} to={INICIO_ANTERIOR}>Ver el inicio anterior</Button>} />
				{nota && <Alert severity="info" sx={{ mb: 2 }}>{nota}</Alert>}
				<Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: 'minmax(0, 1fr)', '@media (min-width: 1280px)': { gridTemplateColumns: !cargando && !dia ? 'minmax(0, 1fr)' : 'minmax(0, 2fr) minmax(0, 1fr)' } }}>
					{!cargando && <Pendientes key={base} ctx={ctx} lugar={lugar} base={base} onClaves={alVer} />}
					{/* Una sola columna hasta 1280 px, en el orden: pendientes, tu día y accesos. */}
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'minmax(0, 1fr)' }}>
						{!cargando && <TuDia ctx={ctx} base={base} tiene={tiene} pendientes={vistos.base === base ? vistos.claves : null} />}
						<Accesos />
					</Box>
				</Box>
			</Box>
		</TemaSero>
	)
}

export default Inicio
