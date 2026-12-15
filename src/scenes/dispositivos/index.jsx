import { useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Skeleton, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import TemaModulosSero from '../../tema/TemaModulosSero'
import SelectorContexto from '../../components/armazon/SelectorContexto'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { dispositivosRequest, decisionDispositivoRequest } from '../../api/dispositivos'

const states = { pending: 'Pendiente', active: 'Autorizado', rejected: 'Rechazado', revoked: 'Revocado' }
const actions = { approve: 'Autorizar', reject: 'Rechazar', revoke: 'Revocar' }
const date = (value) => value ? new Date(value).toLocaleString('es-MX') : 'Sin información'

export default function Dispositivos() {
  const { tiene, idRol, alcance, cargando, error: accessError } = useMisPermisos()
  const { plaza } = useContexto()
  const placeId = plaza?.id_plaza
  const allowed = tiene('dispositivos.update') && [1, 4].includes(idRol)
  const assigned = alcance.some((a) => Number(a.id_plaza) === Number(placeId))
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [reload, setReload] = useState(0)
  const [selection, setSelection] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const currentPlace = useRef(placeId)
  currentPlace.current = placeId

  useEffect(() => {
    setData(null); setError(''); setSelection(null); setReason('')
    if (!allowed || !assigned || cargando || !placeId) return undefined
    const controller = new AbortController()
    dispositivosRequest(placeId, controller.signal).then(({ data: result }) => {
      if (!controller.signal.aborted) setData(result)
    }).catch((e) => {
      if (!controller.signal.aborted) setError(e.response?.data?.message || 'No se pudieron consultar los equipos.')
    })
    return () => controller.abort()
  }, [placeId, allowed, assigned, cargando, reload])

  useEffect(() => { setSuccess('') }, [placeId])

  const save = async () => {
    const scope = placeId
    const action = selection.action
    setBusy(true); setError(''); setSuccess('')
    try {
      await decisionDispositivoRequest(scope, selection.id, {
        action: selection.action, reason: reason.trim(), expectedActive: selection.activeId || null, expectedState: selection.state,
      })
      if (currentPlace.current === scope) {
        setSelection(null); setReload((n) => n + 1)
        setSuccess(action === 'approve'
          ? 'Equipo autorizado. El usuario puede volver a intentar el acceso en su app.'
          : 'Decisión registrada. Este equipo queda sin autorización para acceder.')
      }
    } catch (e) {
      if (currentPlace.current === scope) {
        setError(e.response?.data?.message || 'No se pudo guardar la autorización.')
        setSelection(null)
      }
    } finally { setBusy(false) }
  }

  return <TemaModulosSero><Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1320, mx: 'auto' }}>
    <Stack spacing={2}>
      <Typography variant="overline">Administración · Acceso móvil</Typography>
      <Typography variant="h1">Dispositivos autorizados</Typography>
      <Typography color="text.secondary">Autoriza el primer equipo y los cambios de teléfono. Cada usuario puede tener un solo equipo activo.</Typography>
      <SelectorContexto />
      {cargando ? <Skeleton height={160} /> : accessError ? <Alert severity="error">No se pudieron verificar tus permisos.</Alert>
        : !allowed ? <Alert severity="warning">Necesitas el permiso de administración de dispositivos y el rol Coordinador o Superadmin.</Alert>
          : !placeId || !assigned ? <Alert severity="info">Selecciona una plaza asignada a tu usuario.</Alert>
            : <>
              <Alert severity="info">Antes de reemplazar un teléfono, revisa sus borradores y fotografías pendientes. Autorizar otro equipo no transfiere esos datos y revoca el acceso del anterior al servidor.</Alert>
              <Box><Button onClick={() => setReload((n) => n + 1)} disabled={busy}>Actualizar</Button></Box>
              {error && <Alert severity="error">{error}</Alert>}
              {success && <Alert severity="success">{success}</Alert>}
              {!data && !error && <Skeleton height={200} />}
              {data?.devices.length === 0 && <Alert severity="info">No hay solicitudes de equipos para esta plaza. El gestor debe intentar entrar desde su app.</Alert>}
              {!!data?.devices.length && <Box sx={{ overflowX: 'auto', border: 1, borderColor: 'divider', borderRadius: '4px' }}><Table size="small">
                <TableHead><TableRow>{['Usuario', 'Equipo', 'Estado', 'Solicitud', 'Última comunicación', 'Acciones'].map((v) => <TableCell key={v}>{v}</TableCell>)}</TableRow></TableHead>
                <TableBody>{data.devices.map((d) => <TableRow key={d.id}>
                  <TableCell>{d.name}<Typography variant="caption" display="block">Usuario {d.userId}</Typography></TableCell>
                  <TableCell>{d.model}<Typography variant="caption" display="block" sx={{ fontFamily: '"JetBrains Mono", monospace' }}>{d.id}</Typography></TableCell>
                  <TableCell><Chip size="small" label={states[d.state]} color={d.state === 'active' ? 'success' : 'default'} /></TableCell>
                  <TableCell>{date(d.createdAt)}</TableCell><TableCell>{date(d.lastSeenAt)}</TableCell>
                  <TableCell><Stack direction="row" spacing={1}>{(d.state === 'pending' ? ['approve', 'reject'] : d.state === 'active' ? ['revoke'] : ['approve']).map((action) =>
                    <Button color={action === 'approve' ? 'primary' : 'error'} key={action} disabled={busy} onClick={() => { setSelection({ ...d, action }); setReason('') }}>{actions[action]}</Button>)}</Stack></TableCell>
                </TableRow>)}</TableBody>
              </Table></Box>}
              {!!data?.audit.length && <><Typography variant="h2">Actividad reciente</Typography>
                <Typography variant="body2">Hasta 100 movimientos de la plaza. La lista muestra hasta 500 equipos, priorizando solicitudes pendientes.</Typography>
                {data.audit.map((a) => <Box key={a.id} sx={{ borderBottom: 1, borderColor: 'divider', pb: 1 }}>
                  <Typography variant="body2">{date(a.createdAt)} · {a.action === 'request' ? 'Solicitud' : a.action === 'replace' ? 'Reemplazo' : actions[a.action] || a.action} · {a.actorId ? `Responsable #${a.actorId}` : 'App móvil'}</Typography>
                  <Typography variant="body2">{a.reason}</Typography><Typography variant="caption" sx={{ fontFamily: '"JetBrains Mono", monospace' }}>Equipo {a.deviceId}</Typography>
                </Box>)}</>}
            </>}
    </Stack>
    <Dialog open={!!selection} onClose={() => { if (!busy) setSelection(null) }} fullWidth maxWidth="sm">
      <DialogTitle>{actions[selection?.action]} equipo</DialogTitle>
      <DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
        <Typography>{selection?.name} · {selection?.model}</Typography>
        {selection?.action === 'approve' && selection?.activeId && <Alert severity="warning">Este usuario ya tiene un equipo autorizado. Al confirmar, el equipo anterior perderá acceso al servidor. Sus pendientes y cualquier jornada abierta no se transfieren al equipo nuevo.</Alert>}
        {selection?.action === 'revoke' && <Alert severity="warning">El usuario dejará de tener acceso desde este equipo. Los datos locales se conservarán.</Alert>}
        <TextField autoFocus multiline minRows={3} label="Motivo de la decisión" value={reason} disabled={busy}
          inputProps={{ maxLength: 500 }} helperText="De 8 a 500 caracteres. No incluyas contraseñas ni información sensible."
          onChange={(e) => setReason(e.target.value)} />
      </Stack></DialogContent>
      <DialogActions><Button disabled={busy} onClick={() => setSelection(null)}>Cancelar</Button>
        <Button variant="contained" disabled={busy || reason.trim().length < 8} onClick={save}>{busy ? 'Guardando…' : 'Confirmar'}</Button></DialogActions>
    </Dialog>
  </Box></TemaModulosSero>
}
