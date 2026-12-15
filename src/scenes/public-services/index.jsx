import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Skeleton,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import PublicIcon from "@mui/icons-material/Public";
import RefreshIcon from "@mui/icons-material/Refresh";
import TemaModulosSero from "../../tema/TemaModulosSero";
import useMisPermisos from "../../hooks/useMisPermisos";
import {
  publicServiceCatalog,
  publicServiceIncidents,
  publicServiceDetail,
  publicServicePhoto,
  publicServiceAction,
  savePublicServiceCategory,
} from "../../api/publicServices";
import {
  incidentStates,
  incidentActions,
  availableActions,
  incidentError,
  incidentLocation,
} from "./model";

const when = (value) =>
  value ? new Date(value).toLocaleString("es-MX") : "Sin registro";
const initialFilters = {
  state: "all",
  categoryId: 0,
  priorityId: 0,
  from: "",
  to: "",
};
export default function PublicServices() {
  const access = useMisPermisos();
  const assigned = useSelector((state) => state.user.place_service_process);
  const allowed =
    [1, 4].includes(access.idRol) && access.tiene("servicios_publicos.read");
  const contexts = (Array.isArray(assigned) ? assigned : []).flatMap((p) =>
    (p.servicios ?? [])
      .filter((s) =>
        access.alcance.some(
          (a) =>
            Number(a.id_plaza) === Number(p.id_plaza) &&
            Number(a.id_servicio) === Number(s.id_servicio),
        ),
      )
      .map((s) => ({
        placeId: Number(p.id_plaza),
        serviceId: Number(s.id_servicio),
        placeName: p.nombre_plaza,
        serviceName: s.nombre_servicio,
      })),
  );
  return (
    <TemaModulosSero>
      <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1320, mx: "auto" }}>
        <Typography variant="overline">Operación · Atención ciudadana</Typography>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
          <PublicIcon color="secondary" />
          <Typography variant="h1">Servicios Públicos</Typography>
        </Stack>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Consulta y atiende las incidencias reportadas desde la app.
        </Typography>
        {access.cargando ? (
          <Skeleton height={300} />
        ) : access.error ? (
          <Alert severity="error">No se pudieron comprobar tus permisos.</Alert>
        ) : !allowed ? (
          <Alert severity="warning">
            No tienes permiso para consultar Servicios Públicos.
          </Alert>
        ) : !contexts.length ? (
          <Alert severity="info">
            No tienes plazas y servicios asignados para consultar.
          </Alert>
        ) : (
          <Workspace
            key={`${access.idUsuario}-${JSON.stringify(access.alcance)}-${[...access.permisos].join(",")}`}
            contexts={contexts}
            userId={access.idUsuario}
            superadmin={access.idRol === 1}
            manage={access.tiene("servicios_publicos.update")}
          />
        )}
      </Box>
    </TemaModulosSero>
  );
}
function Workspace({ contexts, userId, superadmin, manage }) {
  const [contextKey, setContextKey] = useState(
    `${contexts[0].placeId}:${contexts[0].serviceId}`,
  );
  const context =
    contexts.find((c) => `${c.placeId}:${c.serviceId}` === contextKey) ??
    contexts[0];
  return (
    <>
      <TextField
        select
        label="Plaza y servicio"
        value={`${context.placeId}:${context.serviceId}`}
        fullWidth
        sx={{ maxWidth: 540, mb: 3 }}
        onChange={(e) => setContextKey(e.target.value)}
      >
        {contexts.map((c) => (
          <MenuItem
            key={`${c.placeId}:${c.serviceId}`}
            value={`${c.placeId}:${c.serviceId}`}
          >
            {c.placeName} · {c.serviceName}
          </MenuItem>
        ))}
      </TextField>
      <IncidentContent
        key={`${context.placeId}:${context.serviceId}`}
        context={context}
        userId={userId}
        superadmin={superadmin}
        manage={manage}
      />
    </>
  );
}
Workspace.propTypes = {
  contexts: PropTypes.array.isRequired,
  userId: PropTypes.number.isRequired,
  superadmin: PropTypes.bool.isRequired,
  manage: PropTypes.bool.isRequired,
};
function IncidentContent({ context, userId, superadmin, manage }) {
  const { placeId, serviceId } = context;
  const [tab, setTab] = useState("queue");
  const [filters, setFilters] = useState(initialFilters);
  const [applied, setApplied] = useState(initialFilters);
  const [catalog, setCatalog] = useState(null);
  const [data, setData] = useState(null);
  const [before, setBefore] = useState(0);
  const [pages, setPages] = useState([]);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [image, setImage] = useState(null);
  const [action, setAction] = useState("comment");
  const [comment, setComment] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryChange, setCategoryChange] = useState(null);
  const operationKey = `sero.public-services.${userId}.${placeId}.${serviceId}`;
  const [operation, setOperation] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(operationKey)) ?? null;
    } catch {
      return null;
    }
  });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const detailRequest = useRef(null);
  const mutation = useRef(null);
  const selected = useRef(null);
  const live = useRef(true);
  const busyRef = useRef(false);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      detailRequest.current?.abort();
      mutation.current?.abort();
    };
  }, []);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setCatalog(null);
    setData(null);
    setError("");
    const params = { placeId, serviceId, ...applied, before };
    if (!params.from) delete params.from;
    if (!params.to) delete params.to;
    Promise.all([
      publicServiceCatalog({ placeId, serviceId }, controller.signal),
      publicServiceIncidents(params, controller.signal),
    ])
      .then(([c, r]) => {
        if (active) {
          setCatalog(c.data);
          setData(r.data);
        }
      })
      .catch((e) => {
        if (active && e.code !== "ERR_CANCELED") setError(incidentError(e));
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [placeId, serviceId, applied, before, reload]);
  const loadDetail = async (id, after = 0) => {
    detailRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;
    selected.current = id;
    setDetailLoading(true);
    setImage(null);
    setActionError("");
    try {
      const { data: result } = await publicServiceDetail(
        id,
        { placeId, serviceId, after },
        controller.signal,
      );
      if (
        live.current &&
        !controller.signal.aborted &&
        selected.current === id
      ) {
        setDetail((prev) =>
          after > 0 && prev?.incident.id === id
            ? { ...result, events: [...prev.events, ...result.events] }
            : result,
        );
        if (!after) {
          setComment("");
          setAction(availableActions(result.incident, userId, superadmin)[0]);
        }
      }
    } catch (e) {
      if (live.current && !controller.signal.aborted)
        setActionError(incidentError(e));
    } finally {
      if (live.current && !controller.signal.aborted) setDetailLoading(false);
    }
  };
  const photo = async () => {
    detailRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;
    const id = detail.incident.id;
    setDetailLoading(true);
    setActionError("");
    try {
      const result = await publicServicePhoto(
        id,
        { placeId, serviceId },
        controller.signal,
      );
      if (live.current && !controller.signal.aborted && selected.current === id)
        setImage(result.data.url);
    } catch (e) {
      if (live.current && !controller.signal.aborted)
        setActionError(incidentError(e));
    } finally {
      if (live.current && !controller.signal.aborted) setDetailLoading(false);
    }
  };
  const execute = async (op) => {
    if (busyRef.current) return;
    try {
      sessionStorage.setItem(operationKey, JSON.stringify(op));
    } catch {
      setActionError(
        "No se pudo conservar la solicitud en este navegador. Libera espacio antes de continuar.",
      );
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setOperation(op);
    setActionError("");
    setNotice("");
    const controller = new AbortController();
    mutation.current = controller;
    try {
      const params = { placeId, serviceId };
      if (op.kind === "category")
        await savePublicServiceCategory(params, op.body, controller.signal);
      else await publicServiceAction(op.id, params, op.body, controller.signal);
      if (!live.current || controller.signal.aborted) return;
      sessionStorage.removeItem(operationKey);
      setOperation(null);
      setCategoryChange(null);
      setCategoryName("");
      setNotice(
        op.kind === "category"
          ? "Catálogo de la plaza actualizado. La app lo recibirá al consultar de nuevo."
          : "Atención guardada.",
      );
      setReload((n) => n + 1);
      if (op.kind === "incident") await loadDetail(op.id);
    } catch (e) {
      if (live.current && !controller.signal.aborted) {
        setActionError(incidentError(e));
        if ([400, 401, 403, 404, 409, 422].includes(e.response?.status)) {
          sessionStorage.removeItem(operationKey);
          setOperation(null);
          setCategoryChange(null);
          setDetail(null);
          selected.current = null;
          setReload((n) => n + 1);
        }
      }
    } finally {
      if (live.current) {
        busyRef.current = false;
        setBusy(false);
      }
    }
  };
  const closeDetail = () => {
    if (busy || operation) return;
    detailRequest.current?.abort();
    selected.current = null;
    setDetail(null);
    setDetailLoading(false);
    setImage(null);
    setActionError("");
  };
  const editingDisabled = busy || !!operation;
  const actions = availableActions(detail?.incident, userId, superadmin);
  const location = incidentLocation(detail?.incident);
  return (
    <>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab value="queue" label="Incidencias" />
        <Tab value="catalog" label="Catálogo de la plaza" />
      </Tabs>
      {notice && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {notice}
        </Alert>
      )}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button onClick={() => setReload((n) => n + 1)}>Reintentar</Button>
          }
        >
          {error}
        </Alert>
      )}
      {actionError && !detail && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {actionError}
        </Alert>
      )}
      {operation && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <Button disabled={busy} onClick={() => execute(operation)}>
              {busy ? "Guardando…" : "Reintentar"}
            </Button>
          }
        >
          La solicitud está pendiente de confirmación. El reintento conserva su
          identificador.
        </Alert>
      )}
      {tab === "queue" ? (
        <>
          <Card variant="outlined" sx={{ mb: 2 }}>
            <CardContent>
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
                useFlexGap
                flexWrap="wrap"
              >
                <TextField
                  select
                  label="Estado"
                  value={filters.state}
                  sx={{ minWidth: 170 }}
                  onChange={(e) =>
                    setFilters({ ...filters, state: e.target.value })
                  }
                >
                  <MenuItem value="all">Todos</MenuItem>
                  {Object.entries(incidentStates).map(([value, label]) => (
                    <MenuItem key={value} value={value}>
                      {label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  label="Categoría"
                  value={filters.categoryId}
                  sx={{ minWidth: 230 }}
                  onChange={(e) =>
                    setFilters({ ...filters, categoryId: e.target.value })
                  }
                >
                  <MenuItem value={0}>Todas</MenuItem>
                  {catalog?.categories.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name}
                      {!c.active ? " (inactiva)" : ""}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  label="Prioridad"
                  value={filters.priorityId}
                  sx={{ minWidth: 160 }}
                  onChange={(e) =>
                    setFilters({ ...filters, priorityId: e.target.value })
                  }
                >
                  <MenuItem value={0}>Todas</MenuItem>
                  {catalog?.priorities.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name}
                    </MenuItem>
                  ))}
                </TextField>
                {["from", "to"].map((field) => (
                  <TextField
                    key={field}
                    type="date"
                    label={
                      field === "from" ? "Recibidas desde" : "Recibidas hasta"
                    }
                    InputLabelProps={{ shrink: true }}
                    value={filters[field]}
                    onChange={(e) =>
                      setFilters({ ...filters, [field]: e.target.value })
                    }
                  />
                ))}
                <Button
                  variant="contained"
                  disabled={
                    !!filters.from && !!filters.to && filters.from > filters.to
                  }
                  onClick={() => {
                    setBefore(0);
                    setPages([]);
                    setApplied({ ...filters });
                  }}
                >
                  Buscar
                </Button>
                <Button
                  startIcon={<RefreshIcon />}
                  onClick={() => setReload((n) => n + 1)}
                >
                  Actualizar
                </Button>
              </Stack>
            </CardContent>
          </Card>
          {!data && !error && <Skeleton height={360} />}
          {data && (
            <>
              <Typography color="text.secondary" sx={{ mb: 1 }}>
                Última consulta: {when(data.generatedAt)} · Las fechas filtran
                la recepción del reporte.
              </Typography>
              {!data.incidents.length ? (
                <Alert severity="info">
                  No hay incidencias con estos filtros.
                </Alert>
              ) : (
                <TableContainer component={Card} variant="outlined">
                  <Table aria-label="Incidencias de Servicios Públicos">
                    <TableHead>
                      <TableRow>
                        {[
                          "Folio",
                          "Categoría y prioridad",
                          "Reportó",
                          "Recepción",
                          "Estado y atención",
                          "",
                        ].map((h) => (
                          <TableCell key={h}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {data.incidents.map((i) => (
                        <TableRow key={i.id} hover>
                          <TableCell
                            sx={{ fontFamily: '"JetBrains Mono", monospace' }}
                          >
                            SP-{i.folio}
                          </TableCell>
                          <TableCell>
                            <Typography>{i.category}</Typography>
                            <Chip
                              size="small"
                              variant="outlined"
                              label={i.priority}
                            />
                          </TableCell>
                          <TableCell>
                            {i.reporterIdName || `Usuario ${i.reporterId}`}
                          </TableCell>
                          <TableCell>{when(i.receivedAt)}</TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={incidentStates[i.state]}
                              color={
                                i.state === "new"
                                  ? "info"
                                  : i.state === "attention"
                                    ? "warning"
                                    : i.state === "resolved"
                                      ? "success"
                                      : "default"
                              }
                            />
                            <Typography variant="body2">
                              {i.assignedToName ||
                                (i.assignedTo
                                  ? `Usuario ${i.assignedTo}`
                                  : "Sin responsable")}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Button
                              disabled={busy || !!operation || detailLoading}
                              onClick={() => {
                                setDetail(null);
                                loadDetail(i.id);
                              }}
                            >
                              Ver detalle
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
              <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                <Button
                  disabled={!pages.length}
                  onClick={() => {
                    setBefore(pages[pages.length - 1]);
                    setPages(pages.slice(0, -1));
                  }}
                >
                  Anterior
                </Button>
                <Button
                  disabled={!data.next}
                  onClick={() => {
                    setPages([...pages, before]);
                    setBefore(data.next);
                  }}
                >
                  Siguiente
                </Button>
              </Stack>
            </>
          )}
        </>
      ) : (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            Las categorías pertenecen a la plaza y se comparten entre sus
            servicios. Desactivar conserva los reportes anteriores. Las
            prioridades son compartidas y aquí sólo se consultan.
          </Alert>
          {manage && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ mb: 2 }}
            >
              <TextField
                label="Nueva categoría"
                value={categoryName}
                disabled={editingDisabled}
                inputProps={{ maxLength: 80 }}
                onChange={(e) => setCategoryName(e.target.value)}
                sx={{ flex: 1 }}
              />
              <Button
                variant="contained"
                disabled={editingDisabled || categoryName.trim().length < 3}
                onClick={() =>
                  setCategoryChange({
                    categoryId: null,
                    name: categoryName.trim(),
                    active: true,
                    version: 0,
                  })
                }
              >
                Agregar a la plaza
              </Button>
            </Stack>
          )}
          {!catalog && !error && <Skeleton height={300} />}
          <Stack spacing={1}>
            {catalog?.categories.map((c) => (
              <Card key={c.id} variant="outlined">
                <CardContent>
                  <Stack
                    direction="row"
                    spacing={2}
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Typography>{c.name}</Typography>
                    <Chip
                      label={c.active ? "Disponible" : "Inactiva"}
                      size="small"
                    />
                    {manage && (
                      <Button
                        disabled={editingDisabled}
                        onClick={() =>
                          setCategoryChange({
                            categoryId: c.id,
                            name: c.name,
                            active: !c.active,
                            version: c.version,
                          })
                        }
                      >
                        {c.active ? "Desactivar" : "Activar"}
                      </Button>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
          {catalog?.categories.length === 0 && (
            <Alert severity="info">
              Esta plaza todavía no tiene categorías.
            </Alert>
          )}
          <Typography variant="h2" sx={{ mt: 3, mb: 2 }}>
            Prioridades
          </Typography>
          <Stack spacing={1}>
            {catalog?.priorities.map((p) => (
              <Typography key={p.id}>
                <strong>
                  {p.name}
                  {!p.active ? " (inactiva)" : ""}:
                </strong>{" "}
                {p.description}
              </Typography>
            ))}
          </Stack>
        </>
      )}
      <Dialog
        open={!!detail || detailLoading}
        onClose={closeDetail}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          {detail
            ? `Incidencia SP-${detail.incident.folio}`
            : "Cargando incidencia…"}
        </DialogTitle>
        <DialogContent>
          {detailLoading && <Skeleton height={90} />}
          {detail && (
            <>
              <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                <Chip label={incidentStates[detail.incident.state]} />
                <Chip variant="outlined" label={detail.incident.priority} />
              </Stack>
              <Typography variant="h2">{detail.incident.category}</Typography>
              <Typography
                sx={{ mt: 2, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
              >
                {detail.incident.observations || "Sin observaciones."}
              </Typography>
              <Typography sx={{ mt: 2 }}>
                Reportó:{" "}
                {detail.incident.reporterIdName || detail.incident.reporterId}
              </Typography>
              <Typography>
                Atiende: {detail.incident.assignedToName || "Sin responsable"}
              </Typography>
              <Typography variant="body2">
                Captura: {when(detail.incident.capturedAt)} · Recepción:{" "}
                {when(detail.incident.receivedAt)}
              </Typography>
              <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                Identificador: {detail.incident.id}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ my: 2 }}>
                {location && (
                  <Button
                    component="a"
                    href={location}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir ubicación
                  </Button>
                )}
                <Button onClick={photo} disabled={detailLoading}>
                  Ver fotografía
                </Button>
              </Stack>
              {location && (
                <Typography variant="body2">
                  {detail.incident.latitude}, {detail.incident.longitude} ·
                  Precisión: {Math.round(detail.incident.accuracy)} m
                </Typography>
              )}
              {image && (
                <Box
                  component="img"
                  src={image}
                  alt={`Evidencia de ${detail.incident.category}`}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    setImage(null);
                    setActionError(
                      "No se pudo abrir la foto. Solicítala de nuevo.",
                    );
                  }}
                  sx={{
                    width: "100%",
                    maxHeight: 440,
                    objectFit: "contain",
                    my: 2,
                  }}
                />
              )}
              <Divider sx={{ my: 2 }} />
              <Typography variant="h3" sx={{ mb: 2 }}>
                Historial de atención
              </Typography>
              {!detail.events.length && (
                <Typography color="text.secondary">
                  Todavía no hay movimientos de atención.
                </Typography>
              )}
              <Stack spacing={2}>
                {detail.events.map((e) => (
                  <Box
                    key={e.sequence}
                    sx={{
                      pl: 2,
                      borderLeft: "2px solid",
                      borderColor: "divider",
                    }}
                  >
                    <Typography>
                      {incidentActions[e.action]} ·{" "}
                      {e.actorIdName || `Usuario ${e.actorId}`}
                    </Typography>
                    <Typography variant="caption">
                      {when(e.createdAt)} · {incidentStates[e.state]}
                    </Typography>
                    <Typography
                      sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                    >
                      {e.comment}
                    </Typography>
                  </Box>
                ))}
              </Stack>
              {detail.next && (
                <Button
                  disabled={detailLoading}
                  onClick={() => loadDetail(detail.incident.id, detail.next)}
                >
                  Cargar más movimientos
                </Button>
              )}
              {manage && (
                <>
                  <Divider sx={{ my: 3 }} />
                  <TextField
                    select
                    label="Acción"
                    fullWidth
                    value={actions.includes(action) ? action : actions[0]}
                    disabled={editingDisabled}
                    onChange={(e) => setAction(e.target.value)}
                  >
                    {actions.map((a) => (
                      <MenuItem key={a} value={a}>
                        {incidentActions[a]}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    label="Comentario o motivo"
                    required
                    fullWidth
                    multiline
                    minRows={3}
                    inputProps={{ maxLength: 2000 }}
                    value={comment}
                    disabled={editingDisabled}
                    onChange={(e) => setComment(e.target.value)}
                    helperText="Describe la atención o explica el motivo (mínimo 5 caracteres)."
                    sx={{ mt: 2 }}
                  />
                </>
              )}
            </>
          )}
          {actionError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {actionError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button disabled={editingDisabled} onClick={closeDetail}>
            Cerrar
          </Button>
          {manage && detail && (
            <Button
              variant="contained"
              disabled={
                busy ||
                detailLoading ||
                (!operation && comment.trim().length < 5)
              }
              onClick={() =>
                execute(
                  operation || {
                    kind: "incident",
                    id: detail.incident.id,
                    body: {
                      requestId: crypto.randomUUID(),
                      version: detail.incident.version,
                      action,
                      comment: comment.trim(),
                    },
                  },
                )
              }
            >
              {busy
                ? "Guardando…"
                : operation
                  ? "Reintentar"
                  : "Guardar atención"}
            </Button>
          )}
        </DialogActions>
      </Dialog>
      <Dialog
        open={!!categoryChange}
        onClose={() => {
          if (!editingDisabled) setCategoryChange(null);
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Confirmar cambio de catálogo</DialogTitle>
        <DialogContent>
          <Typography>
            {categoryChange?.categoryId === null
              ? "Agregar"
              : categoryChange?.active
                ? "Activar"
                : "Desactivar"}{" "}
            «{categoryChange?.name}» en {context.placeName}.
          </Typography>
          <Typography sx={{ mt: 2 }}>
            Aplica a los servicios de esta plaza. Se conservan las incidencias y
            fotografías anteriores.
          </Typography>
          {actionError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {actionError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            disabled={editingDisabled}
            onClick={() => setCategoryChange(null)}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            disabled={busy}
            onClick={() =>
              execute(
                operation || {
                  kind: "category",
                  body: { requestId: crypto.randomUUID(), ...categoryChange },
                },
              )
            }
          >
            {busy ? "Guardando…" : operation ? "Reintentar" : "Confirmar"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
IncidentContent.propTypes = {
  context: PropTypes.object.isRequired,
  userId: PropTypes.number.isRequired,
  superadmin: PropTypes.bool.isRequired,
  manage: PropTypes.bool.isRequired,
};
