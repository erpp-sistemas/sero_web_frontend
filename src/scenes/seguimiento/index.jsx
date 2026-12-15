import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Box, Button, Chip, MenuItem, Skeleton, Stack, Table, TableBody,
  TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import TemaModulosSero from '../../tema/TemaModulosSero'
import SelectorContexto from '../../components/armazon/SelectorContexto'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { seguimientoRequest, recorridoSeguimientoRequest } from '../../api/seguimiento'
import MapaSeguimiento from './MapaSeguimiento'
import { estadoSeguimiento, horaSeguimiento } from './estado'

export default function Seguimiento() {
  const { puede, cargando: loadingAccess, error: accessError, alcance } = useMisPermisos()
  const { plaza } = useContexto()
  const placeId = plaza?.id_plaza
  const allowed = puede('seguimiento', 'read')
  const assignedPlace = alcance.some((a) => Number(a.id_plaza) === Number(placeId))
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [service, setService] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [route, setRoute] = useState({ id: null, points: [], next: null })
  const [routeError, setRouteError] = useState('')
  const [routeBusy, setRouteBusy] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [reload, setReload] = useState(0)
  const [date, setDate] = useState('')
  const routeRef = useRef(route)
  routeRef.current = route

  useEffect(() => {
    setData(null); setError(''); setSelected(null); setService('all'); setSearch('')
    if (!placeId || !assignedPlace || !allowed || loadingAccess) return undefined
    let active = true
    let timer
    let controller
    const fetch = async () => {
      controller = new AbortController()
      try {
        const response = await seguimientoRequest(placeId, date, controller.signal)
        if (active) { setData({ placeId, ...response.data }); setError(''); setNow(Date.now()) }
      } catch (e) {
        if (active && e.code !== 'ERR_CANCELED') {
          setError(e.response?.status === 403 ? 'No tienes acceso al seguimiento de esta plaza.'
            : 'No se pudo actualizar el seguimiento. La información anterior puede estar desactualizada.')
          if ([401, 403].includes(e.response?.status)) setData(null)
        }
      } finally {
        if (active) timer = setTimeout(() => {
          if (document.hidden) timer = setTimeout(fetch, 10000)
          else fetch()
        }, 10000)
      }
    }
    fetch()
    return () => { active = false; clearTimeout(timer); controller?.abort() }
  }, [placeId, assignedPlace, allowed, loadingAccess, reload, date])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    setRoute({ id: null, points: [], next: null }); setRouteError(''); setRouteBusy(false)
    if (!selected || !placeId || !assignedPlace || !allowed) return undefined
    const controller = new AbortController()
    setRouteBusy(true)
    recorridoSeguimientoRequest(placeId, selected, 0, controller.signal).then(({ data: result }) => {
      if (!controller.signal.aborted) setRoute({ id: selected, ...result })
    }).catch((e) => {
      if (e.code !== 'ERR_CANCELED') setRouteError('No se pudo cargar el recorrido.')
    }).finally(() => { if (!controller.signal.aborted) setRouteBusy(false) })
    return () => controller.abort()
  }, [selected, placeId, assignedPlace, allowed])

  useEffect(() => {
    if (!selected || route.id !== selected || route.next || !assignedPlace || !allowed) return undefined
    let active = true
    let controller
    let timer
    const update = async () => {
      if (!document.hidden) {
        controller = new AbortController()
        const points = routeRef.current.points
        const after = points.length ? points[points.length - 1].sequence : 0
        try {
          const { data: result } = await recorridoSeguimientoRequest(placeId, selected, after, controller.signal)
          if (active) {
            setRoute((old) => old.id === selected ? { ...result, id: selected,
              points: [...old.points, ...result.points] } : old)
            setRouteError('')
          }
        } catch (e) {
          if (active && e.code !== 'ERR_CANCELED') setRouteError('El recorrido no se pudo actualizar. Se conservan los puntos ya consultados.')
        }
      }
      if (active) timer = setTimeout(update, 10000)
    }
    timer = setTimeout(update, 10000)
    return () => { active = false; clearTimeout(timer); controller?.abort() }
  }, [selected, route.id, route.next, placeId, assignedPlace, allowed])

  const journeys = useMemo(() => data?.placeId === placeId ? data.journeys : [], [data, placeId])
  const filtered = useMemo(() => journeys.filter((j) =>
    (service === 'all' || String(j.serviceId) === service) &&
    (j.name ?? '').toLocaleLowerCase('es-MX').includes(search.trim().toLocaleLowerCase('es-MX'))),
  [journeys, service, search])
  const services = useMemo(() => [...new Map(journeys.map((j) => [String(j.serviceId), j.serviceName])).entries()], [journeys])
  const loadMore = async () => {
    const id = selected
    setRouteBusy(true); setRouteError('')
    try {
      const { data: result } = await recorridoSeguimientoRequest(placeId, id, route.next)
      setRoute((old) => old.id === id ? { ...result, id, points: [...old.points, ...result.points] } : old)
    } catch { setRouteError('No se pudieron cargar más puntos del recorrido.') }
    finally { setRouteBusy(false) }
  }

  return <TemaModulosSero><Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1320, mx: 'auto' }}>
    <Typography variant="overline">Operación · Seguimiento</Typography>
    <Typography variant="h1" sx={{ mb: 1 }}>Seguimiento de gestores</Typography>
    <Typography color="text.secondary" sx={{ mb: 2 }}>
      Ubicaciones de jornada · {plaza?.nombre_plaza ?? 'Selecciona una plaza'} · Todos los servicios.
      Actualización cada 10 segundos. Los puntos representan la última posición capturada.
    </Typography>
    {!loadingAccess && !accessError && allowed && <>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} useFlexGap sx={{ my: 2, flexWrap: 'wrap' }}>
        <SelectorContexto soloPlaza />
        <TextField size="small" label="Buscar gestor" value={search} onChange={(e) => setSearch(e.target.value)} />
        <TextField size="small" type="date" label="Historial por fecha" value={date}
          InputLabelProps={{ shrink: true }} onChange={(e) => setDate(e.target.value)} />
        <Button onClick={() => setDate('')} disabled={!date}>Ver seguimiento actual</Button>
        <TextField select size="small" label="Servicio" value={service} sx={{ minWidth: 220 }} onChange={(e) => setService(e.target.value)}>
          <MenuItem value="all">Todos los servicios</MenuItem>
          {services.map(([id, name]) => <MenuItem key={id} value={id}>{name || 'Sin nombre de servicio'}</MenuItem>)}
        </TextField>
        <Button onClick={() => setSelected(null)} disabled={!selected}>Quitar recorrido</Button>
      </Stack>
    </>}
    {loadingAccess ? <Skeleton height={200} /> : accessError ? <Alert severity="error">No se pudieron comprobar tus permisos.</Alert>
      : !allowed ? <Alert severity="warning">No tienes permiso para consultar seguimiento.</Alert>
        : !placeId || !assignedPlace ? <Alert severity="info">Selecciona una plaza autorizada junto a la búsqueda del gestor para consultar el seguimiento.</Alert> : <>
          {error && <Alert severity="error" action={<Button onClick={() => setReload((n) => n + 1)}>Reintentar</Button>}>{error}</Alert>}
          {!data && !error && <Skeleton variant="rectangular" height={460} />}
          {data?.placeId === placeId && <>
            {data.truncated && <Alert severity="warning">Se muestran como máximo 500 gestores. Se requiere acotar la consulta para plazas mayores.</Alert>}
            <Typography variant="body2" sx={{ mb: 1 }}>Última consulta: {horaSeguimiento(data.generatedAt)}. En el mapa, verde con borde oscuro indica posición reciente y el punto más grande señala el recorrido elegido. La lista detalla antigüedad, precisión y estado de cada jornada.</Typography>
            <MapaSeguimiento journeys={filtered} points={route.id === selected ? route.points : []} placeKey={placeId} now={now} selected={selected} />
            {routeError && <Alert severity="error">{routeError}</Alert>}
            {selected && <Stack direction="row" spacing={2} alignItems="center" sx={{ my: 1 }}>
              <Typography variant="body2">Recorrido capturado: {route.points.length} puntos. La línea omite posiciones simuladas, de baja precisión y saltos de más de 5 minutos.</Typography>
              {route.next && <Button disabled={routeBusy} onClick={loadMore}>Cargar más puntos</Button>}
              {routeBusy && <Typography variant="body2">Cargando recorrido…</Typography>}
            </Stack>}
            {!filtered.length ? <Alert severity="info" sx={{ mt: 2 }}>{search || service !== 'all' ? 'No hay jornadas que coincidan con los filtros. Prueba con otro gestor o servicio.' : date ? 'No hay jornadas de seguimiento registradas para esta plaza en la fecha seleccionada.' : 'Aún no hay jornadas de seguimiento para esta plaza. Para comenzar, un gestor debe iniciar el seguimiento desde Más en la app móvil y sincronizar con el backend local. Aquí se mostrarán las jornadas abiertas y las finalizadas en las últimas 24 horas.'}</Alert>
              : <Box sx={{ overflowX: 'auto', mt: 2, border: 1, borderColor: 'divider', borderRadius: '4px' }}><Table size="small"><TableHead><TableRow>
                {['Gestor', 'Servicio', 'Estado', 'Última ubicación', 'Precisión', 'Recorrido'].map((t) => <TableCell key={t}>{t}</TableCell>)}
              </TableRow></TableHead><TableBody>{filtered.map((j) => {
                const status = estadoSeguimiento(j, now)
                return <TableRow key={j.journeyId} selected={selected === j.journeyId}>
                  <TableCell>{j.name || 'Gestor sin nombre'}</TableCell><TableCell>{j.serviceName}</TableCell>
                  <TableCell><Chip size="small" label={status.text} sx={{ color: status.color }} /></TableCell>
                  <TableCell>{horaSeguimiento(j.acquiredAt)}</TableCell><TableCell>{j.accuracy == null ? '—' : `${Math.round(j.accuracy)} m`}</TableCell>
                  <TableCell><Button onClick={() => setSelected(j.journeyId)}>Ver recorrido</Button></TableCell>
                </TableRow>
              })}</TableBody></Table></Box>}
          </>}
        </>}
  </Box></TemaModulosSero>
}
