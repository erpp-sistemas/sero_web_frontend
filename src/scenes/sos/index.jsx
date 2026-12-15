import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent,
  DialogTitle, MenuItem, Skeleton, Stack, TextField, Typography } from '@mui/material'
import { useSearchParams } from 'react-router-dom'
import TemaModulosSero from '../../tema/TemaModulosSero'
import SelectorContexto from '../../components/armazon/SelectorContexto'
import useContexto from '../../hooks/useContexto'
import useMisPermisos from '../../hooks/useMisPermisos'
import { alertasSosRequest, atenderSosRequest } from '../../api/sos'
import { horaSeguimiento } from '../seguimiento/estado'
import { estadosSos, avisosSos, razonesSos, ubicacionSos } from './estado'
import MapaSos from './MapaSos'

export default function Sos() {
  const access = useMisPermisos()
  const [searchParams] = useSearchParams()
  const requestedAlert = searchParams.get('alert') ?? ''
  const requestedVisit = searchParams.get('notice') ?? ''
  const focusedNotification = useRef('')
  const { plaza } = useContexto()
  const placeId = plaza?.id_plaza
  const allowed = access.tiene('sos.read') && [1, 4].includes(access.idRol)
  const assigned = access.alcance.some((a) => Number(a.id_plaza) === Number(placeId))
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [comment, setComment] = useState('')
  const [resolution, setResolution] = useState('assisted')
  const [operation, setOperation] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [reload, setReload] = useState(0)
  const request = useRef(null)
  const generation = useRef(0)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    generation.current += 1
    request.current?.abort()
    setData(null); setError(''); setSelected(null); setDialog(null); setOperation(null); setBusy(false); setActionError('')
    if (!allowed || !assigned || access.cargando) return undefined
    let active = true, timer, controller
    const fetch = async () => {
      controller = new AbortController()
      try {
        const response = await alertasSosRequest(placeId, controller.signal)
        if (active) { setData({ ...response.data, placeId }); setError(''); setNow(Date.now()) }
      } catch (e) {
        if (active && e.code !== 'ERR_CANCELED') {
          setError(e.response?.status === 403 ? 'No tienes acceso a SOS de esta plaza.'
            : e.response?.data?.code === 'SOS_DISABLED' ? 'SOS aún no está habilitado en el servidor.'
              : 'No se pudieron actualizar las alertas. La información puede estar desactualizada.')
          if ([401, 403].includes(e.response?.status)) setData(null)
        }
      } finally { if (active) timer = setTimeout(fetch, 5000) }
    }
    fetch()
    return () => { active = false; clearTimeout(timer); controller?.abort(); request.current?.abort() }
  }, [placeId, allowed, assigned, access.cargando, reload])
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000)
    return () => { clearInterval(timer); request.current?.abort() }
  }, [])
  const execute = useCallback(async (op) => {
    if (busy || !allowed || !assigned || !access.tiene('sos.update')) return
    const current = generation.current
    const controller = new AbortController(); request.current = controller
    setBusy(true); setOperation(op); setActionError('')
    try {
      await atenderSosRequest(placeId, op.id, op.body, controller.signal)
      if (generation.current === current) { setDialog(null); setOperation(null); setReload((n) => n + 1) }
    } catch (e) {
      if (generation.current === current && e.code !== 'ERR_CANCELED') {
        if (e.response?.status === 409) {
          setOperation(null); setDialog(null); setActionError('La alerta cambió. Revisa su estado actualizado antes de continuar.'); setReload((n) => n + 1)
        } else setActionError(e.response?.status === 403 ? 'No puedes realizar esta acción o la alerta está a cargo de otra persona.' : 'No se pudo confirmar la acción. Reintentar conserva el mismo identificador.')
      }
    } finally { if (generation.current === current) setBusy(false) }
  }, [busy, allowed, assigned, access, placeId])
  const alerts = data?.placeId === placeId ? data.alerts : []
  useEffect(() => {
    const focusKey = `${placeId}:${requestedAlert}:${requestedVisit}`
    if (focusKey !== focusedNotification.current && data?.placeId === placeId && data.alerts.some((a) => a.alertId === requestedAlert)) {
      focusedNotification.current = focusKey
      setSelected(requestedAlert)
      document.getElementById(`sos-alert-${requestedAlert}`)?.scrollIntoView({ block: 'nearest' })
    }
  }, [data, placeId, requestedAlert, requestedVisit])
  const current = alerts.find((a) => a.alertId === selected)
  const manage = access.tiene('sos.update')
  return <TemaModulosSero><Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1320, mx: 'auto' }}>
    <Typography variant="overline">Seguridad · SOS</Typography>
    <Typography variant="h1" sx={{ mb: 1 }}>Alertas SOS</Typography>
    <Typography color="text.secondary" sx={{ mb: 2 }}>Todas las alertas de la plaza, en cualquier servicio. Consulta automática cada 5 segundos.</Typography>
    {access.cargando ? <Skeleton height={160} /> : access.error ? <Alert severity="error">No se pudieron comprobar tus permisos.</Alert>
      : !allowed ? <Alert severity="warning">No tienes permiso para consultar SOS.</Alert> : <>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}><SelectorContexto soloPlaza /><Button onClick={() => setReload((n) => n + 1)}>Actualizar</Button></Stack>
        {!assigned ? <Alert severity="info">Selecciona una plaza autorizada.</Alert> : <>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {actionError && <Alert severity="error" sx={{ mb: 2 }} action={operation && !busy ? <Button onClick={() => execute(operation)}>Reintentar acción</Button> : undefined}>{actionError}</Alert>}
          {!data && !error && <Skeleton height={360} />}
          {data?.placeId === placeId && <>
            <Alert severity={alerts.some((a) => a.state === 'new') ? 'error' : 'info'} sx={{ mb: 2 }}>
              {alerts.filter((a) => a.state === 'new').length} nuevas · {alerts.filter((a) => a.state === 'attention').length} en atención. Última consulta: {horaSeguimiento(data.generatedAt)}.
            </Alert>
            {data.truncated && <Alert severity="warning">Se muestran las 200 alertas más recientes de esta plaza. Hay más registros fuera de esta vista.</Alert>}
            <MapaSos key={`${placeId}-${selected || 'none'}`} alert={current} />
            {current && <Typography sx={{ my: 1 }}>{ubicacionSos(current, now)} · Capturada: {horaSeguimiento(current.acquiredAt)} · Precisión: {current.accuracy == null ? 'Sin registro' : `${Math.round(current.accuracy)} m`}</Typography>}
            {!alerts.length && <Alert severity="info" sx={{ mt: 2 }}>No hay alertas abiertas ni cerradas en las últimas 24 horas para esta plaza.</Alert>}
            <Stack spacing={2} sx={{ mt: 2 }}>{alerts.map((a) => <Card key={a.alertId} id={`sos-alert-${a.alertId}`} variant="outlined" sx={{ borderColor: a.state === 'new' ? '#B42318' : selected === a.alertId ? '#254061' : undefined, ...(selected === a.alertId && { bgcolor: 'primary.light', borderLeft: '2px solid #254061' }) }}>
              <CardContent><Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
                <Typography variant="h3">{a.name || 'Gestor'}</Typography><Chip label={estadosSos[a.state]} color={a.state === 'new' ? 'error' : a.state === 'attention' ? 'warning' : 'default'} />
                <Typography>{a.serviceName}</Typography>
              </Stack>
              <Typography sx={{ mt: 1 }}>Generada: {horaSeguimiento(a.triggeredAt)} · Recibida: {horaSeguimiento(a.receivedAt)}</Typography>
              {Date.parse(a.receivedAt) - Date.parse(a.triggeredAt) > 300000 && <Alert severity="warning">Esta alerta llegó con más de 5 minutos de demora.</Alert>}
              <Typography>{ubicacionSos(a, now)} · {a.assignedTo ? `Atiende: ${a.assignedName || a.assignedTo}` : 'Sin responsable de atención'}</Typography>
              <Typography variant="body2" sx={{ fontFamily: '"JetBrains Mono", monospace', overflowWrap: 'anywhere' }}>Folio: {a.alertId}</Typography>
              <Typography sx={{ mt: 1 }}>{razonesSos[a.notificationReason]}</Typography>
              {a.recipients.map((r) => <Typography key={r.userId} variant="body2">{r.name || 'Gestor'} ({r.distance} m): {avisosSos[r.state] || 'Estado sin confirmar'}{r.updatedAt ? ` · Actualizado: ${horaSeguimiento(r.updatedAt)}` : ''}</Typography>)}
              {a.recipients.length > 0 && <Typography variant="body2">Entrega y lectura dependen de la confirmación de WhatsApp. No confirman atención del SOS.</Typography>}
              {a.recipients.some((r) => r.state === 'queued') && <Typography variant="body2">Pendiente no acredita envío. La mensajería requiere habilitación del servidor.</Typography>}
              {a.state === 'closed' && <Typography sx={{ mt: 1 }}>Cierre: {a.resolution === 'false_alarm' ? 'Falsa alarma' : 'Atendida'} · {a.comment}</Typography>}
              <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 2, flexWrap: 'wrap' }}>
                <Button onClick={() => setSelected(a.alertId)}>Ver ubicación</Button>
                {manage && a.state === 'new' && <Button variant="text" disabled={busy || !!operation} onClick={() => execute({ id: a.alertId, body: { actionId: crypto.randomUUID(), version: a.version, type: 'take' } })}>Tomar atención</Button>}
                {manage && a.state === 'attention' && (access.idRol === 1 || Number(a.assignedTo) === Number(access.idUsuario)) && <Button disabled={busy || !!operation} onClick={() => { setDialog(a); setComment(''); setResolution('assisted') }}>Cerrar alerta</Button>}
              </Stack></CardContent>
            </Card>)}</Stack>
          </>}
        </>}
      </>}
    <Dialog open={!!dialog} onClose={() => { if (!busy && !operation) setDialog(null) }} fullWidth maxWidth="sm">
      <DialogTitle>Cerrar alerta SOS</DialogTitle><DialogContent>
        <TextField select label="Resultado" fullWidth value={resolution} disabled={busy || !!operation} onChange={(e) => setResolution(e.target.value)} sx={{ mt: 1 }}>
          <MenuItem value="assisted">Atendida</MenuItem><MenuItem value="false_alarm">Falsa alarma</MenuItem>
        </TextField>
        <TextField label="Comentario de cierre" required fullWidth multiline minRows={3} value={comment} disabled={busy || !!operation} inputProps={{ maxLength: 1000 }} onChange={(e) => setComment(e.target.value)} helperText="Describe la atención o el motivo de la falsa alarma (mínimo 5 caracteres)." sx={{ mt: 2 }} />
        {actionError && <Alert severity="error" sx={{ mt: 2 }}>{actionError}</Alert>}
      </DialogContent><DialogActions>
        <Button disabled={busy || !!operation} onClick={() => setDialog(null)}>Volver</Button>
        <Button color="error" disabled={busy || comment.trim().length < 5} onClick={() => execute(operation || { id: dialog.alertId, body: { actionId: crypto.randomUUID(), version: dialog.version, type: 'close', resolution, comment: comment.trim() } })}>{operation ? 'Reintentar cierre' : 'Cerrar alerta'}</Button>
      </DialogActions>
    </Dialog>
  </Box></TemaModulosSero>
}
