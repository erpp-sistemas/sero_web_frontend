// S16 Información de la cuenta (beta): la ficha de una cuenta. Plan: docs/sprints/S16-informacion-cuenta-beta-plan.md.
// Corregir la posición, ver por qué cuenta un pago y administrar las fotos se hace aquí mismo, en un panel, con las piezas de cada
// módulo (su API, sus permisos y su deshacer). El nombre del propietario no llega con la ficha; se pide al tocar "Mostrar" y queda en
// bitácora. Cada sección carga y falla por su cuenta. La pestaña, el panel abierto y los días viven en la dirección.
import { useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Link as RouterLink, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Link, Skeleton, Tab, Tabs, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import ManageSearchIcon from '@mui/icons-material/ManageSearch'
import TemaSero from '../../tema/TemaSero'
import { colores, estiloPagina, fuentes, letra } from '../../tema/nombres'
import { Cifra, Tarjeta } from '../../components/piezas'
import { rutaDeCuenta } from '../../components/armazon/buscador'
import SelectorDias from '../../components/pagos/SelectorDias'
import useContexto from '../../hooks/useContexto'
import useDeLaPlaza from '../../hooks/useDeLaPlaza'
import useDiasPagos, { enDias } from '../../hooks/useDiasPagos'
import { fichaRequest, pdfRequest, propietarioRequest, seccionRequest } from '../../api/cuentaFicha'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { pesos } from '../../utils/dinero'
import { ChipEstado, EstadoPantalla } from '../usuarios/componentes/comunes'
import { Punto } from '../tableros/gerente/piezas'
import { ESTADO_POSICION, fecha, nombreMes, useSeccion } from './comun'
import { frasePagos } from './frases'
import MapaCuenta from './Posicion'
import PanelPago from './PanelPago'
import PanelPosicion from '../../components/cuenta/PanelPosicion'
import PanelFotos from '../../components/cuenta/PanelFotos'
import VisorFotos from '../operacion/componentes/VisorFotos'
import { Adeudo, Estado, Historial, Pagos, Resumen, Visitas } from './Secciones'

const PESTANAS = ['resumen', 'visitas', 'adeudo', 'pagos', 'posicion', 'historial']

// El semáforo de una sola cuenta (los textos del Tablero de Gerente hablan de muchas).
const EXPLICA = {
	negro: 'No tiene ninguna visita en los procesos de este servicio.',
	gris: 'Si paga ahora, el pago ya no cuenta para esa visita.',
	blanco: 'Visitada hoy: hoy empieza su validez.',
}

const Cargando = () => (
	<Box aria-busy="true" aria-label="Cargando la cuenta">
		<Skeleton width={220} sx={{ fontSize: letra.cifraMedia }} />
		<Skeleton width="60%" />
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2, my: 2 }}>
			{[0, 1, 2].map((n) => <Skeleton key={n} variant="rounded" height={118} />)}
		</Box>
		<Skeleton variant="rounded" height={260} />
	</Box>
)

// Nombre del propietario: oculto hasta "Mostrar" (queda en bitácora). `onVisto` avisa al PDF que ya se puede incluir.
const Propietario = ({ contexto, ficha, permiso, visto, onVisto }) => {
	const [estado, setEstado] = useState({ cargando: false, error: '' })
	const mostrar = () => {
		setEstado({ cargando: true, error: '' })
		propietarioRequest(contexto, ficha.cuenta)
			.then(({ data }) => { setEstado({ cargando: false, error: '' }); onVisto({ nombre: data.propietario }) })
			.catch((e) => setEstado({ cargando: false, error: mensajeDeError(e, 'No se pudo mostrar el nombre.') }))
	}
	let contenido
	if (!ficha.con_propietario) contenido = <Box component="span" sx={{ color: colores.texto2 }}>Sin nombre en el padrón</Box>
	else if (!permiso) contenido = <Box component="span" sx={{ color: colores.texto2 }}>Oculto (no tienes permiso para ver datos personales)</Box>
	else if (visto) contenido = <Box component="span" sx={{ color: colores.tinta, overflowWrap: 'anywhere' }}>{visto.nombre ?? 'Sin nombre en el padrón'}</Box>
	else {
		contenido = (
			<>
				<Box component="span" aria-hidden sx={{ color: colores.texto3, letterSpacing: 2 }}>••••••••</Box>
				<Button variant="text" size="small" onClick={mostrar} disabled={estado.cargando} aria-label="Mostrar el nombre del propietario" sx={{ minHeight: 32 }}>{estado.cargando ? 'Mostrando…' : 'Mostrar'}</Button>
				<Box component="span" sx={{ fontSize: letra.nota, color: colores.texto3 }}>Queda registrado quién lo vio.</Box>
			</>
		)
	}
	return (
		<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1, minHeight: 32 }}>
			<Box component="span" sx={{ color: colores.texto2 }}>Propietario:</Box>
			{contenido}
			{estado.error && <Box component="span" role="alert" sx={{ color: colores.error, fontSize: letra.apoyo }}>{estado.error}</Box>}
		</Box>
	)
}
Propietario.propTypes = { contexto: PropTypes.object.isRequired, ficha: PropTypes.object.isRequired, permiso: PropTypes.bool, visto: PropTypes.object, onVisto: PropTypes.func.isRequired }

const guardar = (blob, nombre) => {
	const url = URL.createObjectURL(blob)
	const a = document.createElement('a')
	a.href = url
	a.download = nombre
	a.click()
	setTimeout(() => URL.revokeObjectURL(url), 10000)
}

const Contenido = ({ cuenta, contexto, preferencia, dias, elegirDias, procesos }) => {
	const [busqueda, setBusqueda] = useSearchParams()
	const ver = PESTANAS.includes(busqueda.get('ver')) ? busqueda.get('ver') : 'resumen'
	const irA = (v) => setBusqueda((previa) => {
		const p = new URLSearchParams(previa)
		if (v === 'resumen') p.delete('ver')
		else p.set('ver', v)
		return p
	}, { replace: true })
	// El panel abierto: ?panel=posicion | pago (&id=) | fotos (&id=). Así se conserva al ir a otra pantalla y volver.
	const panel = busqueda.get('panel') ?? ''
	const idPanel = Number(busqueda.get('id')) || null
	const abrirPanel = (cual, id) => setBusqueda((previa) => {
		const p = new URLSearchParams(previa)
		if (cual) p.set('panel', cual)
		else p.delete('panel')
		if (id) p.set('id', String(id))
		else p.delete('id')
		return p
	}, { replace: true })
	const cerrarPanel = () => abrirPanel('')
	const [visor, setVisor] = useState(null) // { fotos, indice }
	const verFoto = (visita, indice) => setVisor({ indice, fotos: visita.fotos.map((x) => ({ ...x, tipo: x.nombre })) })

	const base = `${contexto.idPlaza}|${contexto.idServicio}|${cuenta}`
	const ficha = useSeccion(dias ? `${base}|ficha|${dias}` : null, () => fichaRequest(contexto, cuenta, dias))
	const anterior = useRef(null) // al cambiar los días no se vacía la pantalla
	if (ficha.datos) anterior.current = ficha.datos
	const d = ficha.datos ?? (ficha.error ? null : anterior.current)
	const permisos = d?.permisos ?? {}
	const hay = Boolean(d)

	const visitas = useSeccion(hay ? `${base}|visitas` : null, () => seccionRequest(contexto, cuenta, 'visitas'))
	const pagos = useSeccion(hay && dias ? `${base}|pagos|${dias}` : null, () => seccionRequest(contexto, cuenta, 'pagos', { dias }))
	const historial = useSeccion(hay ? `${base}|historial` : null, () => seccionRequest(contexto, cuenta, 'historial'))
	const adeudo = useSeccion(hay && permisos.dinero ? `${base}|adeudo` : null, () => seccionRequest(contexto, cuenta, 'adeudo'))
	// Lo que escribió el gestor: solo se pide con su permiso (sin él, el servidor contesta 403).
	const observaciones = useSeccion(hay && permisos.observaciones ? `${base}|observaciones` : null, () => seccionRequest(contexto, cuenta, 'observaciones'))
	const posicion = useSeccion(hay && ver === 'posicion' ? `${base}|posicion` : null, () => seccionRequest(contexto, cuenta, 'posicion'))

	const [propietario, setPropietario] = useState(null)
	const [pdf, setPdf] = useState({ bajando: false, error: '' })
	const descargar = () => {
		setPdf({ bajando: true, error: '' })
		pdfRequest(contexto, d.cuenta, dias, Boolean(propietario?.nombre))
			.then(({ data, headers }) => {
				guardar(data, /filename="([^"]+)"/.exec(headers['content-disposition'] ?? '')?.[1] ?? `cuenta-${d.cuenta}.pdf`)
				setPdf({ bajando: false, error: '' })
			})
			.catch(() => setPdf({ bajando: false, error: 'No se pudo crear el PDF. Intenta de nuevo.' }))
	}

	if (!d) {
		if (!ficha.error) return preferencia.error ? <Alert severity="error" action={<Button onClick={preferencia.reintentar}>Reintentar</Button>}>{preferencia.error}</Alert> : <Cargando />
		const otra = <Button variant="outlined" component={RouterLink} to="/cuenta">Buscar otra cuenta</Button>
		if (ficha.estado === 404) return <EstadoPantalla icono={ManageSearchIcon} titulo="No existe esa cuenta" descripcion={`La cuenta ${cuenta} no está en este servicio. Revisa el servicio elegido en la barra lateral.`} accion={otra} />
		if (ficha.estado === 403) return <EstadoPantalla icono={LockOutlinedIcon} titulo="Sin permiso" descripcion={ficha.error} />
		if (ficha.codigo === 'plaza_no_disponible') return <EstadoPantalla icono={ManageSearchIcon} titulo="Aún no disponible en esta plaza" descripcion={ficha.error} />
		return <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar la cuenta" descripcion={ficha.error} accion={<Button variant="outlined" onClick={ficha.reintentar}>Reintentar</Button>} />
	}

	const estadoPosicion = d.posicion ? ESTADO_POSICION[d.posicion.estado] : null
	const vigente = adeudo.datos?.vigente ?? null
	const ultimaConPago = pagos.datos?.pagos[0]?.fecha?.slice(0, 7)
	const enlaces = {
		pagos: permisos.pagos ? rutaDeCuenta('pagos', {
			cuenta: d.cuenta, idPlaza: contexto.idPlaza, idServicio: contexto.idServicio, procesos, abierta: null,
			periodo: ultimaConPago ? { desde: `${ultimaConPago}-01`, hasta: `${ultimaConPago}-${new Date(Date.UTC(Number(ultimaConPago.slice(0, 4)), Number(ultimaConPago.slice(5, 7)), 0)).getUTCDate()}` } : null,
		}) : undefined,
	}

	const pago = panel === 'pago' ? pagos.datos?.pagos.find((p) => p.id === idPanel) ?? null : null
	// La lista junta las visitas del mismo día y gestor: si la del pago no está por su número, es la de ese día.
	const visitaDe = (p) => visitas.datos?.visitas.find((v) => v.id === p.id_gestion) ?? visitas.datos?.visitas.find((v) => v.dia === p.fecha_visita?.slice(0, 10)) ?? null

	const visitaFotos = panel === 'fotos' ? visitas.datos?.visitas.find((v) => v.id === idPanel) ?? null : null

	const tarjetaAdeudo = () => {
		if (!permisos.dinero) return <Cifra valor="—" etiqueta="Adeudo" detalle="No tienes permiso para verlo" />
		if (adeudo.error) return <Cifra valor="—" etiqueta="Adeudo" detalle="No se pudo cargar" extra={<Link component="button" type="button" onClick={adeudo.reintentar} sx={{ fontSize: letra.apoyo }}>Reintentar</Link>} />
		if (!adeudo.datos) return <Skeleton variant="rounded" height={118} />
		if (!vigente) return <Cifra valor="—" etiqueta="Adeudo" detalle="El municipio no ha mandado cortes" />
		const atrasado = vigente.mes !== vigente.pedido ? `Todavía no hay corte de ${nombreMes(vigente.pedido)}` : null
		return (
			<Cifra
				valor={vigente.total === null ? 'Sin adeudo' : pesos(vigente.total)}
				etiqueta={vigente.total === null ? `En el corte de ${nombreMes(vigente.mes)}` : `Adeudo de ${nombreMes(vigente.mes)}`}
				detalle={vigente.corte ? `Corte del ${fecha(vigente.corte)}` : null}
				extra={atrasado}
			/>
		)
	}
	const tarjetaPagos = () => {
		if (pagos.error) return <Cifra valor="—" etiqueta="Pagos" detalle="No se pudo cargar" extra={<Link component="button" type="button" onClick={pagos.reintentar} sx={{ fontSize: letra.apoyo }}>Reintentar</Link>} />
		const x = pagos.datos
		if (!x) return <Skeleton variant="rounded" height={118} />
		if (!x.total) return <Cifra valor="Sin pagos" etiqueta="Pagos de los últimos 12 meses" detalle="No hay pagos cargados" />
		const cuentaDe = frasePagos(x)
		return permisos.dinero
			? <Cifra valor={pesos(x.monto_valido)} etiqueta="En pagos válidos, últimos 12 meses" detalle={cuentaDe} />
			: <Cifra valor={String(x.validos)} etiqueta="Pagos válidos, últimos 12 meses" detalle={cuentaDe} />
	}
	const u = d.ultima_visita

	return (
		<>
			<Box data-ayuda="cuenta-resumen">
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, mb: 2 }}>
				<Box sx={{ minWidth: 0, flex: '1 1 320px' }}>
					<Typography variant="h1" component="h1" sx={{ color: colores.tinta, fontFamily: fuentes.mono, overflowWrap: 'anywhere' }}>{d.cuenta}</Typography>
					<Typography sx={{ color: colores.texto2, mt: 0.5 }}>{d.direccion ?? 'Sin dirección en el padrón'}</Typography>
					<Propietario contexto={contexto} ficha={d} permiso={permisos.personales} visto={propietario} onVisto={setPropietario} />
				</Box>
				{permisos.pdf && <Button data-ayuda="cuenta-pdf" variant="contained" onClick={descargar} disabled={pdf.bajando || !ficha.datos}>{pdf.bajando ? 'Preparando…' : 'Descargar PDF'}</Button>}
			</Box>
			{pdf.error && <Alert severity="error" sx={{ mb: 2 }}>{pdf.error}</Alert>}

			<Box component="dl" sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2, m: 0, mb: 2, fontSize: letra.apoyo, '& dt': { color: colores.texto2, mb: 0.25 }, '& dd': { m: 0, color: colores.tinta } }}>
				<div>
					<dt>Semáforo (con {enDias(d.dias)} de validez)</dt>
					<Box component="dd" sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
						<Punto color={d.semaforo.color} />
						<span>{d.semaforo.color === 'negro' ? 'Nadie la ha visitado' : d.semaforo.texto}</span>
					</Box>
					<Box component="dd" sx={{ '&&': { color: colores.texto3 }, fontSize: letra.nota }}>{EXPLICA[d.semaforo.color] ?? 'Si paga antes de que venza, el pago cuenta.'}</Box>
				</div>
				<div>
					<dt>Asignación</dt>
					<dd>{d.asignacion ? `Asignada a ${d.asignacion.gestor} desde el ${fecha(d.asignacion.desde)}` : 'Nadie la tiene asignada'}</dd>
					{d.asignacion?.tarea && <Box component="dd" sx={{ '&&': { color: colores.texto3 }, fontSize: letra.nota }}>{d.asignacion.tarea}</Box>}
				</div>
				<div>
					<dt>Posición del predio</dt>
					<dd>{estadoPosicion ? <ChipEstado tipo={estadoPosicion.tipo}>{estadoPosicion.texto}</ChipEstado> : 'Sin domicilio en el padrón'}</dd>
					{estadoPosicion && <Box component="dd" sx={{ '&&': { color: colores.texto3 }, fontSize: letra.nota }}>{estadoPosicion.explica}</Box>}
					{permisos.posicion && estadoPosicion && <dd><Button variant="text" size="small" onClick={() => abrirPanel('posicion')} sx={{ minHeight: 32, ml: -1 }}>Corregir posición</Button></dd>}
				</div>
			</Box>

			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2, mb: 2 }}>
				{tarjetaAdeudo()}
				<Cifra
					valor={u ? fecha(u.dia) : 'Sin visitas'}
					etiqueta={u ? `Última visita, de ${d.total_visitas} en total` : 'Última visita'}
					detalle={u ? `La hizo ${u.gestor}. Resultado: ${u.estatus_predio ?? 'sin capturar'}` : null}
					extra={u ? (u.completa ? 'Visita completa' : `Falta: ${u.falta}`) : null}
				/>
				{tarjetaPagos()}
			</Box>
			</Box>

			<Tabs value={ver} onChange={(_, v) => irA(v)} aria-label="Secciones de la cuenta" data-ayuda="cuenta-secciones" variant="scrollable" allowScrollButtonsMobile
				sx={{ borderBottom: `1px solid ${colores.linea}`, mb: 2, '& .MuiTab-root': { textTransform: 'none', minHeight: 44, minWidth: 0, px: 1.5 } }}>
				<Tab value="resumen" label="Resumen" />
				<Tab value="visitas" label={visitas.datos ? `Visitas y fotos (${visitas.datos.total})` : 'Visitas y fotos'} />
				<Tab value="adeudo" label="Adeudo" />
				<Tab value="pagos" label={pagos.datos ? `Pagos (${pagos.datos.total})` : 'Pagos'} />
				<Tab value="posicion" label="Posición" />
				<Tab value="historial" label="Historial" />
			</Tabs>

			{ver === 'resumen' && <Resumen ficha={d} visitas={visitas} pagos={pagos} historial={historial} observaciones={observaciones} />}
			{ver === 'visitas' && <Visitas seccion={visitas} observaciones={observaciones} onVerFoto={verFoto} onFotos={permisos.fotos ? (v) => abrirPanel('fotos', v.id) : undefined} />}
			{ver === 'adeudo' && <Adeudo seccion={adeudo} verDinero={permisos.dinero} />}
			{ver === 'pagos' && (
				<Pagos seccion={pagos} verDinero={permisos.dinero} enlacePagos={enlaces.pagos} onPago={(p) => abrirPanel('pago', p.id)}
					selector={<SelectorDias preferencia={preferencia} valor={dias} onCambio={elegirDias} conBoton />} />
			)}
			{ver === 'posicion' && (
				<Tarjeta id="posicion" titulo="Posición" descripcion="El punto del predio y dónde se registraron sus visitas más recientes."
					acciones={permisos.posicion && <Button variant="outlined" onClick={() => abrirPanel('posicion')}>Corregir posición</Button>}>
					<Estado seccion={posicion}>{(datos) => <MapaCuenta datos={datos} />}</Estado>
				</Tarjeta>
			)}
			{ver === 'historial' && <Historial seccion={historial} />}

			{panel === 'posicion' && permisos.posicion && (
				<PanelPosicion cuenta={d.cuenta} idPlaza={contexto.idPlaza} idServicio={contexto.idServicio} onCerrar={cerrarPanel}
					onCambio={() => { ficha.recargar(); posicion.recargar(); historial.recargar() }} />
			)}
			{panel === 'fotos' && permisos.fotos && visitaFotos && (
				<PanelFotos key={visitaFotos.id} cuenta={d.cuenta} dia={visitaFotos.dia} idPlaza={contexto.idPlaza} idServicio={contexto.idServicio} idProceso={visitaFotos.id_proceso} onCerrar={cerrarPanel}
					onCambio={() => { ficha.recargar(); visitas.recargar(); pagos.recargar(); historial.recargar() }} />
			)}
			{panel === 'pago' && pago && (
				<PanelPago pago={pago} visita={visitaDe(pago)} dias={pagos.datos.dias} verDinero={permisos.dinero} enlacePagos={enlaces.pagos} onVerFoto={verFoto} onCerrar={cerrarPanel} />
			)}
			<VisorFotos abierto={Boolean(visor)} fotos={visor?.fotos ?? []} indice={visor?.indice ?? 0} cuenta={d.cuenta} onCambiar={(indice) => setVisor((x) => ({ ...x, indice }))} onCerrar={() => setVisor(null)} />
		</>
	)
}
Contenido.propTypes = { cuenta: PropTypes.string.isRequired, contexto: PropTypes.object.isRequired, preferencia: PropTypes.object.isRequired, dias: PropTypes.number, elegirDias: PropTypes.func.isRequired, procesos: PropTypes.array.isRequired }

// La ficha de su plaza. Va aparte: al cerrarse por un cambio de plaza, nada suyo (los días) puede volver a escribir su dirección.
const Abierta = ({ cuenta, contexto, procesos }) => {
	const preferencia = useDiasPagos(contexto)
	return (
		// La llave reinicia la ficha (y el nombre mostrado) al cambiar de cuenta, plaza o servicio.
		<Contenido
			key={`${contexto.idPlaza}|${contexto.idServicio}|${cuenta}`}
			cuenta={cuenta} contexto={contexto} preferencia={preferencia} dias={preferencia.dias} elegirDias={preferencia.elegir}
			procesos={procesos}
		/>
	)
}
Abierta.propTypes = { cuenta: PropTypes.string.isRequired, contexto: PropTypes.object.isRequired, procesos: PropTypes.array.isRequired }

const Ficha = () => {
	const { cuenta } = useParams()
	const { plaza, servicio } = useContexto()
	const contexto = { idPlaza: plaza?.id_plaza, idServicio: servicio?.id_servicio }
	const listo = Boolean(contexto.idPlaza && contexto.idServicio)
	// La cuenta abierta es de una plaza: al cambiar, se cierra. El mismo número puede ser de otra persona en la nueva.
	const deOtra = useDeLaPlaza(listo ? contexto : null, { siempre: true })
	if (deOtra) return <Navigate to="/cuenta" replace state={{ cerrada: true }} />
	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				{listo ? <Abierta cuenta={cuenta} contexto={contexto} procesos={(servicio.procesos ?? []).map((p) => p.id_proceso)} />
					: <EstadoPantalla icono={ManageSearchIcon} titulo="Elige plaza y servicio" descripcion="Usa el selector de la barra lateral." />}
			</Box>
		</TemaSero>
	)
}

export default Ficha
