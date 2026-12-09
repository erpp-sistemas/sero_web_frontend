import packageInfo from "../../../package.json";
import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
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
  MenuItem,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import TemaSero from "../../tema/TemaSero";
import useMisPermisos from "../../hooks/useMisPermisos";
import {
  supportCatalog,
  supportTickets,
  supportDetail,
  createSupportTicket,
  supportAction,
  supportEvidence,
  supportArticles,
  saveSupportArticle,
} from "../../api/support";
import {
  emptyTicket,
  emptyArticle,
  ticketStates,
  ticketActions,
  folioLabel,
  supportError,
  faqMatches,
} from "./model";

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};
const when = (at) => new Date(at).toLocaleString("es-MX");
const imageFile = (file) =>
  new Promise((resolve, reject) => {
    if (
      !file ||
      !["image/jpeg", "image/png"].includes(file.type) ||
      file.size === 0 ||
      file.size > 2 * 1024 * 1024
    ) {
      reject(new Error("image"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      resolve({ mime: file.type, base64: String(reader.result).split(",")[1] });
    reader.onerror = () => reject(new Error("image"));
    reader.readAsDataURL(file);
  });

export default function Support() {
  const access = useMisPermisos();
  return (
    <TemaSero>
      <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1200, mx: "auto" }}>
        {access.cargando ? (
          <Skeleton height={240} />
        ) : access.error ? (
          <Alert severity="error">No se pudieron comprobar tus permisos.</Alert>
        ) : !access.idUsuario ? (
          <Alert severity="warning">
            Inicia sesión para consultar Soporte.
          </Alert>
        ) : (
          <SupportContent
            key={access.idUsuario}
            userId={access.idUsuario}
            manager={access.tiene("soporte.update.global")}
          />
        )}
      </Box>
    </TemaSero>
  );
}

// Identidad como key: un cambio de sesión desmonta borradores, consultas y operaciones de la vista anterior.
function SupportContent({ userId, manager }) {
  const key = `sero.support.${userId}`;
  const [tab, setTab] = useState("faq");
  const [catalog, setCatalog] = useState(() => read(`${key}.catalog`, null));
  const [cached, setCached] = useState(true);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState(() => read(`${key}.draft`, emptyTicket()));
  const [createOp, setCreateOp] = useState(() => read(`${key}.create`, null));
  const [actionOp, setActionOp] = useState(() => read(`${key}.action`, null));
  const [articleOp, setArticleOp] = useState(() =>
    read(`${key}.article`, null),
  );
  const [tickets, setTickets] = useState([]);
  const [articles, setArticles] = useState([]);
  const [next, setNext] = useState(null);
  const [before, setBefore] = useState(0);
  const [state, setState] = useState("all");
  const [channel, setChannel] = useState("all");
  const [detail, setDetail] = useState(null);
  const [comment, setComment] = useState("");
  const [image, setImage] = useState(null);
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [ticketRevision, setTicketRevision] = useState(0);
  const selectedTicket = useRef(null);
  const pending = useRef(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      pending.current?.abort();
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    supportCatalog(controller.signal)
      .then(({ data }) => {
        setCatalog(data);
        setCached(false);
        try {
          save(`${key}.catalog`, data);
        } catch {
          /* La consulta sigue disponible en memoria. */
        }
      })
      .catch((e) => {
        if (e.code !== "ERR_CANCELED") {
          setCached(true);
          setError(supportError(e));
        }
      });
    return () => controller.abort();
  }, [key, revision]);
  useEffect(() => {
    if (!["mine", "queue", "articles"].includes(tab)) return undefined;
    if (["queue", "articles"].includes(tab) && !manager) return undefined;
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setTickets([]);
    setArticles([]);
    setNext(null);
    const request =
      tab === "articles"
        ? supportArticles(before, controller.signal)
        : supportTickets(
            { scope: tab === "queue" ? "all" : "mine", state, channel, before },
            controller.signal,
          );
    request
      .then(({ data }) => {
        if (active) {
          setTickets(data.tickets ?? []);
          setArticles(data.articles ?? []);
          setNext(data.next);
        }
      })
      .catch((e) => {
        if (active && e.code !== "ERR_CANCELED") setError(supportError(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [tab, before, state, channel, manager, revision, ticketRevision]);
  const persistDraft = (value) => {
    try {
      save(`${key}.draft`, value);
      setDraft(value);
      setError("");
    } catch {
      setError(
        "No se pudo conservar el borrador en este navegador. Libera espacio antes de continuar.",
      );
    }
  };
  const openDetail = async (id, after = 0) => {
    selectedTicket.current = id;
    const controller = new AbortController();
    pending.current?.abort();
    pending.current = controller;
    setLoading(true);
    setError("");
    try {
      const { data } = await supportDetail(id, after, controller.signal);
      if (!mounted.current || selectedTicket.current !== id) return;
      if (after === 0) setComment(read(`${key}.reply.${id}`, ""));
      setDetail((previous) =>
        after > 0 && previous?.ticket.id === id
          ? { ...data, messages: [...previous.messages, ...data.messages] }
          : data,
      );
      setImage(null);
    } catch (e) {
      if (e.code !== "ERR_CANCELED" && mounted.current)
        setError(supportError(e));
    } finally {
      if (mounted.current) setLoading(false);
    }
  };
  const create = async () => {
    if (busy) return;
    let operation = createOp;
    try {
      if (!operation) {
        operation = {
          requestId: crypto.randomUUID(),
          categoryId: Number(draft.categoryId),
          subject: draft.subject.trim(),
          description: draft.description.trim(),
          placeId: null,
          serviceId: null,
          metadata: {
            appVersion: "web/" + packageInfo.version,
            device: navigator.userAgent.slice(0, 160),
          },
          ...(draft.evidence ? { evidence: draft.evidence } : {}),
        };
        save(`${key}.create`, operation);
        setCreateOp(operation);
      }
    } catch {
      setError(
        "No se pudo conservar la solicitud. No se envió; revisa el almacenamiento del navegador.",
      );
      return;
    }
    setBusy(true);
    setError("");
    const controller = new AbortController();
    pending.current = controller;
    try {
      const { data } = await createSupportTicket(operation, controller.signal);
      if (!mounted.current) return;
      localStorage.removeItem(`${key}.create`);
      localStorage.removeItem(`${key}.draft`);
      setCreateOp(null);
      setDraft(emptyTicket());
      setTab("mine");
      setBefore(0);
      setNotice(`Tu ticket ${folioLabel(data.ticket.folio)} quedó registrado.`);
      await openDetail(data.ticket.id);
    } catch (e) {
      if (mounted.current && e.code !== "ERR_CANCELED") {
        setError(supportError(e));
        if ([403, 413, 422].includes(e.response?.status)) {
          localStorage.removeItem(`${key}.create`);
          setCreateOp(null);
        }
      }
    } finally {
      if (mounted.current) setBusy(false);
    }
  };
  const act = async (action) => {
    if (busy || !detail) return;
    const operation = actionOp ?? {
      ticketId: detail.ticket.id,
      body: {
        requestId: crypto.randomUUID(),
        version: detail.ticket.version,
        action,
        comment: comment.trim(),
      },
    };
    try {
      save(`${key}.action`, operation);
    } catch {
      setError("No se pudo conservar la respuesta. No se envió.");
      return;
    }
    setActionOp(operation);
    setBusy(true);
    setError("");
    const controller = new AbortController();
    pending.current = controller;
    try {
      await supportAction(
        operation.ticketId,
        operation.body,
        controller.signal,
      );
      if (!mounted.current) return;
      localStorage.removeItem(`${key}.action`);
      localStorage.removeItem(`${key}.reply.${operation.ticketId}`);
      setActionOp(null);
      setComment("");
      setNotice("Respuesta registrada.");
      setTicketRevision((n) => n + 1);
      await openDetail(operation.ticketId);
    } catch (e) {
      if (mounted.current && e.code !== "ERR_CANCELED") {
        setError(supportError(e));
        if ([403, 409, 422].includes(e.response?.status)) {
          localStorage.removeItem(`${key}.action`);
          setActionOp(null);
          save(`${key}.reply.${operation.ticketId}`, operation.body.comment);
          setComment(operation.body.comment);
          if (e.response?.status === 409) {
            await openDetail(operation.ticketId);
            setError(supportError(e));
          }
          if (e.response?.status === 403) setDetail(null);
        }
      }
    } finally {
      if (mounted.current) setBusy(false);
    }
  };
  const saveArticle = async () => {
    if (busy || !editor) return;
    const operation = articleOp ?? {
      ...editor,
      requestId: crypto.randomUUID(),
    };
    try {
      save(`${key}.article`, operation);
    } catch {
      setError("No se pudo conservar la actualización. No se envió.");
      return;
    }
    setArticleOp(operation);
    setBusy(true);
    setError("");
    try {
      await saveSupportArticle(operation);
      if (!mounted.current) return;
      localStorage.removeItem(`${key}.article`);
      setArticleOp(null);
      setEditor(null);
      setNotice("Pregunta frecuente guardada.");
      setRevision((n) => n + 1);
    } catch (e) {
      if (mounted.current) {
        setError(supportError(e));
        if ([403, 409, 422].includes(e.response?.status)) {
          localStorage.removeItem(`${key}.article`);
          setArticleOp(null);
          if (e.response?.status === 409) {
            setEditor(null);
            setRevision((n) => n + 1);
          }
        }
      }
    } finally {
      if (mounted.current) setBusy(false);
    }
  };
  return (
    <>
      <Card
        sx={{
          mb: 3,
          background: "linear-gradient(110deg, #123C69, #236A9C)",
          color: "white",
          borderRadius: 3,
        }}
      >
        <CardContent>
          <Stack direction="row" spacing={2} alignItems="center">
            <SupportAgentIcon sx={{ fontSize: 38 }} />
            <Box>
              <Typography variant="h1" color="inherit">
                Estamos para ayudarte
              </Typography>
              <Typography>
                Resuelve tus dudas o cuéntanos qué problema tienes con Ser0.
              </Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>
      <Tabs
        value={tab}
        variant="scrollable"
        scrollButtons="auto"
        onChange={(_, value) => {
          if (!busy) {
            setTab(value);
            setBefore(0);
            selectedTicket.current = null;
            setDetail(null);
            setError("");
          }
        }}
        sx={{ mb: 3 }}
      >
        <Tab value="faq" label="Preguntas frecuentes" />
        <Tab value="new" label="Levantar ticket" />
        <Tab value="mine" label="Mis tickets" />
        {manager && <Tab value="queue" label="Bandeja de atención" />}
        {manager && <Tab value="articles" label="Administrar preguntas" />}
      </Tabs>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {notice && (
        <Alert severity="success" onClose={() => setNotice("")} sx={{ mb: 2 }}>
          {notice}
        </Alert>
      )}
      {actionOp && !detail && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <Button
              disabled={busy}
              onClick={() => openDetail(actionOp.ticketId)}
            >
              Abrir ticket
            </Button>
          }
        >
          Hay una respuesta sin confirmar. Abre ese ticket para reintentar.
        </Alert>
      )}
      {tab === "faq" && (
        <>
          {cached && catalog && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Copia guardada. Última consulta: {when(catalog.fetchedAt)}.
            </Alert>
          )}
          {!catalog && !error ? (
            <Skeleton height={220} />
          ) : (
            <>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ mb: 2 }}
              >
                <TextField
                  fullWidth
                  label="Busca una duda o tema"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <Button onClick={() => setRevision((n) => n + 1)}>
                  Actualizar
                </Button>
              </Stack>
              {catalog?.articles
                .filter((a) => faqMatches(a, search))
                .map((a) => (
                  <Accordion key={a.id}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Box>
                        <Typography fontWeight={600}>{a.title}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {a.topic}
                        </Typography>
                      </Box>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Typography sx={{ whiteSpace: "pre-wrap" }}>
                        {a.body}
                      </Typography>
                    </AccordionDetails>
                  </Accordion>
                ))}
              {catalog &&
                !catalog.articles.some((a) => faqMatches(a, search)) && (
                  <Alert severity="info">
                    No encontramos una pregunta con ese texto. Puedes levantar
                    un ticket.
                  </Alert>
                )}
            </>
          )}
        </>
      )}
      {tab === "new" && (
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h2">Cuéntanos qué ocurrió</Typography>
              <Typography color="text.secondary">
                Comparte los pasos y el mensaje mostrado. Evita contraseñas y
                datos personales innecesarios.
              </Typography>
              {createOp && (
                <Alert severity="warning">
                  Solicitud guardada sin confirmación. Reintenta para recuperar
                  el mismo folio; sus datos permanecen bloqueados.
                </Alert>
              )}
              <TextField
                select
                label="Categoría"
                value={draft.categoryId}
                disabled={busy || !!createOp}
                onChange={(e) =>
                  persistDraft({ ...draft, categoryId: e.target.value })
                }
              >
                {(catalog?.categories ?? []).map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Asunto"
                value={draft.subject}
                inputProps={{ maxLength: 160 }}
                disabled={busy || !!createOp}
                onChange={(e) =>
                  persistDraft({ ...draft, subject: e.target.value })
                }
              />
              <TextField
                multiline
                minRows={4}
                label="Descripción del problema"
                value={draft.description}
                inputProps={{ maxLength: 4000 }}
                disabled={busy || !!createOp}
                onChange={(e) =>
                  persistDraft({ ...draft, description: e.target.value })
                }
              />
              <Button
                component="label"
                variant="outlined"
                disabled={busy || !!createOp}
              >
                Adjuntar imagen opcional (JPG/PNG, hasta 2 MB)
                <input
                  hidden
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    try {
                      persistDraft({
                        ...draft,
                        evidence: await imageFile(file),
                      });
                    } catch {
                      setError(
                        "Selecciona una imagen JPG o PNG de hasta 2 MB.",
                      );
                    }
                  }}
                />
              </Button>
              {draft.evidence && (
                <>
                  <Box
                    component="img"
                    alt="Evidencia seleccionada"
                    src={`data:${draft.evidence.mime};base64,${draft.evidence.base64}`}
                    sx={{
                      maxWidth: "100%",
                      maxHeight: 220,
                      objectFit: "contain",
                    }}
                  />
                  <Button
                    disabled={busy || !!createOp}
                    onClick={() => persistDraft({ ...draft, evidence: null })}
                  >
                    Quitar imagen
                  </Button>
                </>
              )}
              <Alert severity="info">
                Se enviará tu usuario, el origen web, la versión{" "}
                {packageInfo.version} y la identificación del navegador. No se
                adjuntan respuestas de formularios.
              </Alert>
              <Button
                variant="contained"
                disabled={
                  busy ||
                  (!createOp &&
                    (!draft.categoryId ||
                      draft.subject.trim().length < 5 ||
                      draft.description.trim().length < 10))
                }
                onClick={create}
              >
                {busy
                  ? "Registrando ticket…"
                  : createOp
                    ? "Reintentar registro"
                    : "Enviar ticket"}
              </Button>
            </Stack>
          </CardContent>
        </Card>
      )}
      {["mine", "queue"].includes(tab) && (
        <>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ mb: 2 }}
          >
            <TextField
              select
              label="Estado"
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setBefore(0);
              }}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="all">Todos</MenuItem>
              {Object.entries(ticketStates).map(([id, label]) => (
                <MenuItem key={id} value={id}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Origen"
              value={channel}
              onChange={(e) => {
                setChannel(e.target.value);
                setBefore(0);
              }}
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="all">Todos</MenuItem>
              <MenuItem value="mobile">App móvil</MenuItem>
              <MenuItem value="web">Web</MenuItem>
            </TextField>
            <Button
              onClick={() => setRevision((n) => n + 1)}
              disabled={loading}
            >
              Actualizar
            </Button>
          </Stack>
          {loading ? (
            <Skeleton height={200} />
          ) : (
            <Stack spacing={2}>
              {tickets.map((t) => (
                <Card key={t.id}>
                  <CardContent>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ flexWrap: "wrap", mb: 1 }}
                    >
                      <Chip
                        label={ticketStates[t.state]}
                        color={t.state === "resolved" ? "success" : "default"}
                      />
                      <Chip
                        label={t.channel === "mobile" ? "App móvil" : "Web"}
                        variant="outlined"
                      />
                    </Stack>
                    <Typography variant="h3">
                      {folioLabel(t.folio)} · {t.subject}
                    </Typography>
                    <Typography color="text.secondary">
                      {t.ownerName} · {t.category} · {when(t.updatedAt)}
                    </Typography>
                    <Button onClick={() => openDetail(t.id)} disabled={busy}>
                      Ver conversación
                    </Button>
                  </CardContent>
                </Card>
              ))}
              {tickets.length === 0 && !error && (
                <Alert severity="info">
                  No hay tickets para estos filtros.
                </Alert>
              )}
            </Stack>
          )}
          <Stack direction="row" spacing={2} sx={{ my: 2 }}>
            <Button disabled={!before || loading} onClick={() => setBefore(0)}>
              Primera página
            </Button>
            <Button disabled={!next || loading} onClick={() => setBefore(next)}>
              Siguientes
            </Button>
          </Stack>
        </>
      )}
      {tab === "articles" && manager && (
        <>
          <Button
            variant="contained"
            disabled={busy}
            onClick={() =>
              setEditor(
                articleOp
                  ? { ...articleOp, requestId: undefined }
                  : emptyArticle(),
              )
            }
          >
            {articleOp ? "Retomar actualización pendiente" : "Nueva pregunta"}
          </Button>
          {loading ? (
            <Skeleton height={180} />
          ) : (
            <Stack spacing={2} sx={{ mt: 2 }}>
              {articles.map((a) => (
                <Card key={a.id}>
                  <CardContent>
                    <Typography variant="h3">{a.title}</Typography>
                    <Typography>
                      {a.topic} · {a.audience} ·{" "}
                      {a.active ? "Activa" : "Inactiva"}
                    </Typography>
                    <Button
                      disabled={busy || !!articleOp}
                      onClick={() =>
                        setEditor({
                          id: a.id,
                          version: a.version,
                          title: a.title,
                          body: a.body,
                          topic: a.topic,
                          audience: a.audience,
                          action: a.action,
                          active: !!a.active,
                        })
                      }
                    >
                      Editar
                    </Button>
                  </CardContent>
                </Card>
              ))}
              {!articles.length && !error && (
                <Alert severity="info">No hay preguntas registradas.</Alert>
              )}
            </Stack>
          )}
          <Button disabled={!before} onClick={() => setBefore(0)}>
            Primera página
          </Button>
          <Button disabled={!next} onClick={() => setBefore(next)}>
            Siguientes
          </Button>
        </>
      )}
      <Dialog
        open={!!detail}
        onClose={() => {
          if (!busy) {
            selectedTicket.current = null;
            setDetail(null);
            setImage(null);
          }
        }}
        fullWidth
        maxWidth="md"
      >
        {detail && (
          <>
            <DialogTitle>
              {folioLabel(detail.ticket.folio)} · {detail.ticket.subject}
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                {error && <Alert severity="error">{error}</Alert>}
                <Typography>
                  {detail.ticket.ownerName} ·{" "}
                  {ticketStates[detail.ticket.state]} ·{" "}
                  {detail.ticket.channel === "mobile" ? "App móvil" : "Web"}
                </Typography>
                <Typography color="text.secondary">
                  {detail.ticket.category} · {when(detail.ticket.createdAt)}
                  {detail.ticket.placeId
                    ? ` · Plaza ${detail.ticket.placeId} / Servicio ${detail.ticket.serviceId}`
                    : ""}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Diagnóstico compartido: {detail.ticket.metadata}
                </Typography>
                <Typography sx={{ whiteSpace: "pre-wrap" }}>
                  {detail.ticket.description}
                </Typography>
                {detail.ticket.evidenceKey && (
                  <Button
                    disabled={busy}
                    onClick={async () => {
                      try {
                        const { data } = await supportEvidence(
                          detail.ticket.id,
                        );
                        if (
                          mounted.current &&
                          selectedTicket.current === detail.ticket.id
                        )
                          setImage(data.url);
                      } catch (e) {
                        if (mounted.current) setError(supportError(e));
                      }
                    }}
                  >
                    Ver imagen adjunta
                  </Button>
                )}
                {image && (
                  <Box
                    component="img"
                    src={image}
                    alt="Imagen adjunta al ticket"
                    sx={{
                      maxWidth: "100%",
                      maxHeight: 440,
                      objectFit: "contain",
                    }}
                  />
                )}
                {detail.messages.map((m) => (
                  <Box
                    key={m.sequence}
                    sx={{
                      p: 2,
                      bgcolor: m.actorId === userId ? "#EEF5FC" : "#F3F5F7",
                      borderRadius: 2,
                    }}
                  >
                    <Typography fontWeight={600}>
                      {m.name} · {ticketActions[m.action]}
                    </Typography>
                    <Typography variant="caption">
                      {when(m.createdAt)}
                    </Typography>
                    <Typography sx={{ whiteSpace: "pre-wrap" }}>
                      {m.comment}
                    </Typography>
                  </Box>
                ))}
                {detail.next && (
                  <Button
                    disabled={loading || busy}
                    onClick={() => openDetail(detail.ticket.id, detail.next)}
                  >
                    Cargar más respuestas
                  </Button>
                )}
                {actionOp && actionOp.ticketId !== detail.ticket.id && (
                  <Alert severity="warning">
                    Hay una respuesta pendiente en otro ticket. Confírmala antes
                    de enviar otra.
                  </Alert>
                )}
                <TextField
                  multiline
                  minRows={3}
                  label="Comentario o respuesta"
                  value={
                    actionOp?.ticketId === detail.ticket.id
                      ? actionOp.body.comment
                      : comment
                  }
                  onChange={(e) => {
                    try {
                      save(`${key}.reply.${detail.ticket.id}`, e.target.value);
                      setComment(e.target.value);
                    } catch {
                      setError(
                        "No se pudo conservar el comentario. Revisa el almacenamiento del navegador.",
                      );
                    }
                  }}
                  inputProps={{ maxLength: 4000 }}
                  disabled={busy || !!actionOp}
                />
                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                  {actionOp?.ticketId === detail.ticket.id ? (
                    <Button
                      variant="contained"
                      disabled={busy}
                      onClick={() => act(actionOp.body.action)}
                    >
                      Reintentar respuesta
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="contained"
                        disabled={busy || !!actionOp || !comment.trim()}
                        onClick={() =>
                          act(
                            detail.ticket.state === "resolved"
                              ? "reopen"
                              : "reply",
                          )
                        }
                      >
                        {detail.ticket.state === "resolved"
                          ? "Reabrir ticket"
                          : "Enviar respuesta"}
                      </Button>
                      {manager && detail.ticket.state === "open" && (
                        <Button
                          disabled={busy || !!actionOp || !comment.trim()}
                          onClick={() => act("attention")}
                        >
                          Poner en atención
                        </Button>
                      )}
                      {manager && detail.ticket.state !== "resolved" && (
                        <Button
                          disabled={busy || !!actionOp || !comment.trim()}
                          onClick={() => act("resolve")}
                        >
                          Resolver
                        </Button>
                      )}
                    </>
                  )}
                </Stack>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button
                disabled={busy || loading}
                onClick={() => openDetail(detail.ticket.id)}
              >
                Actualizar
              </Button>
              <Button
                disabled={busy}
                onClick={() => {
                  selectedTicket.current = null;
                  setDetail(null);
                  setImage(null);
                }}
              >
                Cerrar
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
      <Dialog
        open={!!editor}
        onClose={() => {
          if (!busy && !articleOp) setEditor(null);
        }}
        fullWidth
        maxWidth="md"
      >
        {editor && (
          <>
            <DialogTitle>
              {editor.id ? "Editar pregunta" : "Nueva pregunta"}
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                {error && <Alert severity="error">{error}</Alert>}
                {["title", "topic", "body"].map((field) => (
                  <TextField
                    key={field}
                    label={
                      { title: "Pregunta", topic: "Tema", body: "Respuesta" }[
                        field
                      ]
                    }
                    value={editor[field]}
                    multiline={field === "body"}
                    minRows={field === "body" ? 4 : undefined}
                    inputProps={{
                      maxLength:
                        field === "body" ? 6000 : field === "title" ? 200 : 80,
                    }}
                    disabled={busy || !!articleOp}
                    onChange={(e) =>
                      setEditor({ ...editor, [field]: e.target.value })
                    }
                  />
                ))}
                <TextField
                  select
                  label="Visible para"
                  value={editor.audience}
                  disabled={busy || !!articleOp}
                  onChange={(e) =>
                    setEditor({ ...editor, audience: e.target.value })
                  }
                >
                  <MenuItem value="all">Todos</MenuItem>
                  <MenuItem value="mobile">App móvil</MenuItem>
                  <MenuItem value="web">Web</MenuItem>
                </TextField>
                <TextField
                  select
                  label="Acceso directo móvil"
                  value={editor.action}
                  disabled={busy || !!articleOp}
                  onChange={(e) =>
                    setEditor({ ...editor, action: e.target.value })
                  }
                >
                  {Object.entries({
                    none: "Sin acceso",
                    accounts: "Cuentas",
                    pending: "Pendientes",
                    photos: "Fotografías",
                    settings: "Ajustes",
                    "public-services": "Servicios Públicos",
                  }).map(([id, label]) => (
                    <MenuItem key={id} value={id}>
                      {label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  label="Estado"
                  value={editor.active ? "yes" : "no"}
                  disabled={busy || !!articleOp}
                  onChange={(e) =>
                    setEditor({ ...editor, active: e.target.value === "yes" })
                  }
                >
                  <MenuItem value="yes">Activa</MenuItem>
                  <MenuItem value="no">Inactiva</MenuItem>
                </TextField>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button
                disabled={busy}
                onClick={() => {
                  if (!articleOp) setEditor(null);
                }}
              >
                Cerrar
              </Button>
              <Button
                variant="contained"
                disabled={
                  busy ||
                  editor.title.trim().length < 5 ||
                  editor.topic.trim().length < 2 ||
                  editor.body.trim().length < 10
                }
                onClick={saveArticle}
              >
                {busy
                  ? "Guardando…"
                  : articleOp
                    ? "Reintentar"
                    : "Guardar pregunta"}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </>
  );
}

SupportContent.propTypes = {
  userId: PropTypes.number.isRequired,
  manager: PropTypes.bool.isRequired,
};
