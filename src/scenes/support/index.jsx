import localforage from "localforage";
import packageInfo from "../../../package.json";
import PropTypes from "prop-types";
import { useSearchParams } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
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
  Divider,
  InputAdornment,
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
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";
import EditNoteIcon from "@mui/icons-material/EditNote";
import RefreshIcon from "@mui/icons-material/Refresh";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import TemaModulosSero from "../../tema/TemaModulosSero";
import useMisPermisos from "../../hooks/useMisPermisos";
import {
  supportCatalog,
  supportTickets,
  supportDetail,
  createSupportTicket,
  supportAction,
  supportEvidence,
  supportMessageEvidence,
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
  const [searchParams] = useSearchParams();
  const ticketId = searchParams.get("ticket") ?? "";
  const ticketVisit = searchParams.get("notice") ?? "";
  return (
    <TemaModulosSero>
      <Box
        sx={{
          p: { xs: 2, md: 3 },
          maxWidth: 1320,
          mx: "auto",
          color: "text.primary",
        }}
      >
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
            ticketId={ticketId}
            ticketVisit={ticketVisit}
            manager={access.tiene("soporte.update.global")}
          />
        )}
      </Box>
    </TemaModulosSero>
  );
}

// Identidad como key: un cambio de sesión desmonta borradores, consultas y operaciones de la vista anterior.
function SupportContent({ userId, manager, ticketId, ticketVisit }) {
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
  const [replyEvidence, setReplyEvidence] = useState(null);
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
  const openDetail = useCallback(
    async (id, after = 0) => {
      selectedTicket.current = id;
      const controller = new AbortController();
      pending.current?.abort();
      pending.current = controller;
      setLoading(true);
      setError("");
      try {
        const { data } = await supportDetail(id, after, controller.signal);
        if (!mounted.current || selectedTicket.current !== id) return;
        if (after === 0) {
          const evidence = await localforage.getItem(`${key}.replyImage.${id}`);
          if (!mounted.current || selectedTicket.current !== id) return;
          setComment(read(`${key}.reply.${id}`, ""));
          setReplyEvidence(evidence);
        }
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
    },
    [key],
  );
  useEffect(() => {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        ticketId,
      )
    )
      return;
    setTab(manager ? "queue" : "mine");
    setBefore(0);
    setTicketRevision((n) => n + 1);
    openDetail(ticketId);
  }, [ticketId, ticketVisit, manager, openDetail]);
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
        ...(replyEvidence ? { evidence: replyEvidence } : {}),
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
      await localforage.removeItem(`${key}.replyImage.${operation.ticketId}`);
      localStorage.removeItem(`${key}.action`);
      localStorage.removeItem(`${key}.reply.${operation.ticketId}`);
      setActionOp(null);
      setComment("");
      setReplyEvidence(null);
      setNotice("Respuesta registrada.");
      setTicketRevision((n) => n + 1);
      await openDetail(operation.ticketId);
    } catch (e) {
      if (mounted.current && e.code !== "ERR_CANCELED") {
        setError(supportError(e));
        if ([403, 409, 413, 422].includes(e.response?.status)) {
          await localforage.setItem(
            `${key}.replyImage.${operation.ticketId}`,
            operation.body.evidence ?? null,
          );
          localStorage.removeItem(`${key}.action`);
          setActionOp(null);
          save(`${key}.reply.${operation.ticketId}`, operation.body.comment);
          setComment(operation.body.comment);
          setReplyEvidence(operation.body.evidence ?? null);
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
  const attachReply = async (file) => {
    if (busy || actionOp || !detail) return;
    const id = detail.ticket.id;
    setBusy(true);
    try {
      const evidence = file ? await imageFile(file) : null;
      await localforage.setItem(`${key}.replyImage.${id}`, evidence);
      if (mounted.current && selectedTicket.current === id) {
        setReplyEvidence(evidence);
        setError("");
      }
    } catch {
      if (mounted.current)
        setError(
          "No se pudo guardar la imagen. Usa JPG/PNG hasta 2 MB y revisa el almacenamiento.",
        );
    } finally {
      if (mounted.current) setBusy(false);
    }
  };
  const showEvidence = async (messageId = null) => {
    const id = detail.ticket.id;
    setBusy(true);
    const controller = new AbortController();
    pending.current = controller;
    try {
      const { data } = await (messageId
        ? supportMessageEvidence(id, messageId, controller.signal)
        : supportEvidence(id, controller.signal));
      if (mounted.current && selectedTicket.current === id) setImage(data.url);
    } catch (e) {
      if (mounted.current) setError(supportError(e));
    } finally {
      if (mounted.current) setBusy(false);
    }
  };
  const selectedEvidence =
    actionOp && actionOp.ticketId === detail?.ticket.id
      ? actionOp.body.evidence
      : replyEvidence;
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
  const changeTab = (value) => {
    if (busy) return;
    setTab(value);
    setBefore(0);
    selectedTicket.current = null;
    setDetail(null);
    setError("");
  };
  const matchingArticles =
    catalog?.articles.filter((a) => faqMatches(a, search)) ?? [];
  return (
    <>
      <Card
        variant="outlined"
        sx={{ mb: 3, borderRadius: "4px", overflow: "hidden" }}
      >
        <CardContent
          sx={{ p: { xs: 2, md: 3 }, "&:last-child": { pb: { xs: 2, md: 3 } } }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={3}
            justifyContent="space-between"
            alignItems={{ md: "center" }}
          >
            <Stack
              direction="row"
              spacing={2}
              alignItems="center"
            >
              <Box
                sx={{
                  p: 1.5,
                  bgcolor: "primary.light",
                  borderRadius: "4px",
                  display: "flex",
                  color: "primary.main",
                }}
              >
                <SupportAgentIcon sx={{ fontSize: 32 }} />
              </Box>
              <Box>
                <Typography
                  variant="overline"
                  color="primary.main"
                >
                  Ayuda Ser0
                </Typography>
                <Typography
                  variant="h1"
                  sx={{ mt: 0.5, mb: 1 }}
                >
                  Centro de soporte
                </Typography>
                <Typography color="text.secondary">
                  Encuentra una respuesta o da seguimiento a tu solicitud.
                </Typography>
              </Box>
            </Stack>
            <Button
              variant={tab === "new" || tab === "articles" ? "outlined" : "contained"}
              startIcon={<AddIcon />}
              disabled={busy}
              onClick={() => changeTab("new")}
              sx={{
                alignSelf: { xs: "flex-start", md: "center" },
                whiteSpace: "nowrap",
              }}
            >
              Nuevo ticket
            </Button>
          </Stack>
        </CardContent>
        <Box
          sx={{
            px: { xs: 1, md: 2 },
            borderTop: "1px solid",
            borderColor: "divider",
            bgcolor: "#F8FAFD",
          }}
        >
          <Tabs
            value={tab}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            aria-label="Secciones del centro de soporte"
            onChange={(_, value) => changeTab(value)}
            sx={{
              minHeight: 62,
              "& .MuiTab-root": { minHeight: 62, px: 2, textTransform: "none" },
            }}
          >
            <Tab
              value="faq"
              icon={<HelpOutlineIcon sx={{ fontSize: 19 }} />}
              iconPosition="start"
              label="Preguntas frecuentes"
            />
            <Tab
              value="new"
              icon={<AddIcon sx={{ fontSize: 19 }} />}
              iconPosition="start"
              label="Nuevo ticket"
            />
            <Tab
              value="mine"
              icon={<ForumOutlinedIcon sx={{ fontSize: 19 }} />}
              iconPosition="start"
              label="Mis tickets"
            />
            {manager && (
              <Tab
                value="queue"
                icon={<InboxOutlinedIcon sx={{ fontSize: 19 }} />}
                iconPosition="start"
                label="Bandeja de atención"
              />
            )}
            {manager && (
              <Tab
                value="articles"
                icon={<EditNoteIcon sx={{ fontSize: 19 }} />}
                iconPosition="start"
                label="Administrar preguntas"
              />
            )}
          </Tabs>
        </Box>
      </Card>
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
        >
          {error}
        </Alert>
      )}
      {notice && (
        <Alert
          severity="success"
          onClose={() => setNotice("")}
          sx={{ mb: 2 }}
        >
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
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              lg: "minmax(0, 1fr) 280px",
            },
            gap: 3,
            alignItems: "start",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h2"
              sx={{ mb: 1 }}
            >
              ¿En qué podemos ayudarte?
            </Typography>
            <Typography
              color="text.secondary"
              sx={{ mb: 3 }}
            >
              Busca por tema o describe brevemente tu duda.
            </Typography>
            {cached && catalog && (
              <Alert
                severity="info"
                sx={{ mb: 2 }}
              >
                Copia guardada. Última consulta: {when(catalog.fetchedAt)}.
              </Alert>
            )}
            {!catalog && !error ? (
              <Skeleton height={220} />
            ) : (
              <>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1.5}
                  sx={{ mb: 2 }}
                >
                  <TextField
                    fullWidth
                    label="Buscar en preguntas frecuentes"
                    placeholder="Por ejemplo: acceso, fotografías o cuentas"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon color="primary" />
                        </InputAdornment>
                      ),
                    }}
                  />
                  <Button
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={() => setRevision((n) => n + 1)}
                    sx={{ alignSelf: { sm: "center" } }}
                  >
                    Actualizar
                  </Button>
                </Stack>
                {catalog && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    {matchingArticles.length}{" "}
                    {matchingArticles.length === 1
                      ? "respuesta disponible"
                      : "respuestas disponibles"}
                    {search.trim() ? " para tu búsqueda" : ""}
                  </Typography>
                )}
                <Stack spacing={1.5}>
                  {matchingArticles.map((a) => (
                    <Accordion
                      key={a.id}
                      disableGutters
                      sx={{
                        borderRadius: "4px !important",
                        "&:before": { display: "none" },
                        "&.Mui-expanded": { m: 0 },
                        overflow: "hidden",
                      }}
                    >
                      <AccordionSummary
                        expandIcon={<ExpandMoreIcon color="primary" />}
                        sx={{
                          px: { xs: 2, md: 2.5 },
                          py: 1,
                          "&.Mui-expanded": { bgcolor: "primary.light" },
                        }}
                      >
                        <Box sx={{ minWidth: 0, pr: 1 }}>
                          <Typography
                            variant="caption"
                            color="primary.main"
                          >
                            {a.topic}
                          </Typography>
                          <Typography
                            fontWeight={500}
                            sx={{ mt: 0.5, overflowWrap: "anywhere" }}
                          >
                            {a.title}
                          </Typography>
                        </Box>
                      </AccordionSummary>
                      <AccordionDetails
                        sx={{
                          p: { xs: 2, md: 2.5 },
                          borderTop: "1px solid",
                          borderColor: "divider",
                        }}
                      >
                        <Typography
                          sx={{
                            whiteSpace: "pre-wrap",
                            overflowWrap: "anywhere",
                            lineHeight: 1.7,
                          }}
                        >
                          {a.body}
                        </Typography>
                      </AccordionDetails>
                    </Accordion>
                  ))}
                </Stack>
                {catalog && matchingArticles.length === 0 && (
                  <Card
                    variant="outlined"
                    sx={{ p: 3, textAlign: "center", bgcolor: "#F8FAFD" }}
                  >
                    <SearchIcon
                      color="primary"
                      sx={{ fontSize: 30, mb: 1 }}
                    />
                    <Typography variant="h3">
                      No encontramos una respuesta
                    </Typography>
                    <Typography
                      color="text.secondary"
                      sx={{ mt: 1 }}
                    >
                      Prueba con otra palabra o cuéntanos tu caso en un ticket.
                    </Typography>
                    <Button
                      startIcon={<AddIcon />}
                      disabled={busy}
                      onClick={() => changeTab("new")}
                      sx={{ mt: 2 }}
                    >
                      Crear un ticket
                    </Button>
                  </Card>
                )}
              </>
            )}
          </Box>
          <Card
            variant="outlined"
            sx={{ borderRadius: "4px", bgcolor: "#F8FAFD" }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <ForumOutlinedIcon
                color="primary"
                sx={{ mb: 1 }}
              />
              <Typography variant="h3">¿Necesitas más ayuda?</Typography>
              <Typography
                color="text.secondary"
                sx={{ mt: 1, mb: 2 }}
              >
                Describe el problema y consulta las respuestas del equipo en el
                mismo ticket.
              </Typography>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<AddIcon />}
                disabled={busy}
                onClick={() => changeTab("new")}
              >
                Crear un ticket
              </Button>
              <Button
                fullWidth
                endIcon={<ArrowForwardIcon />}
                disabled={busy}
                onClick={() => changeTab("mine")}
                sx={{ mt: 1 }}
              >
                Ver mis tickets
              </Button>
              <Divider sx={{ my: 2.5 }} />
              <Typography
                variant="body2"
                fontWeight={500}
              >
                Conserva tu folio
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 1 }}
              >
                Te permite consultar el estado y continuar la conversación sin
                abrir otra solicitud.
              </Typography>
            </CardContent>
          </Card>
        </Box>
      )}
      {tab === "new" && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              lg: "minmax(0, 1fr) 280px",
            },
            gap: 3,
            alignItems: "start",
          }}
        >
          <Card
            variant="outlined"
            sx={{ borderRadius: "4px", minWidth: 0 }}
          >
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <Stack spacing={2}>
                <Typography
                  variant="overline"
                  color="primary.main"
                >
                  Nueva solicitud
                </Typography>
                <Typography variant="h2">Cuéntanos qué ocurrió</Typography>
                <Typography color="text.secondary">
                  Comparte los pasos y el mensaje mostrado. Evita contraseñas y
                  datos personales innecesarios.
                </Typography>
                {createOp && (
                  <Alert severity="warning">
                    Solicitud guardada sin confirmación. Reintenta para
                    recuperar el mismo folio; sus datos permanecen bloqueados.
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
                    <MenuItem
                      key={c.id}
                      value={c.id}
                    >
                      {c.name}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Asunto"
                  placeholder="Resume el problema en una frase"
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
                  placeholder="¿Qué intentabas hacer? ¿Qué pasó y qué mensaje apareció?"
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
                  startIcon={<AttachFileIcon />}
                  sx={{
                    alignSelf: "flex-start",
                    height: "auto",
                    minHeight: 44,
                    py: 1,
                    textAlign: "left",
                  }}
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
                  sx={{
                    alignSelf: { xs: "stretch", sm: "flex-end" },
                    minWidth: 180,
                  }}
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
          <Card
            variant="outlined"
            sx={{ borderRadius: "4px", bgcolor: "#F8FAFD" }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <HelpOutlineIcon
                color="primary"
                sx={{ mb: 1 }}
              />
              <Typography variant="h3">Para ayudarte mejor</Typography>
              <Stack
                spacing={2}
                sx={{ mt: 2 }}
              >
                {[
                  [
                    "1. Explica el contexto",
                    "Indica la pantalla y qué estabas intentando hacer.",
                  ],
                  [
                    "2. Describe lo que ocurrió",
                    "Incluye los pasos y el mensaje que apareció.",
                  ],
                  [
                    "3. Agrega una imagen",
                    "Si ayuda a explicar el problema, adjunta una captura JPG o PNG de hasta 2 MB.",
                  ],
                ].map(([title, body]) => (
                  <Box key={title}>
                    <Typography
                      variant="body2"
                      fontWeight={500}
                    >
                      {title}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mt: 0.5 }}
                    >
                      {body}
                    </Typography>
                  </Box>
                ))}
              </Stack>
              <Divider sx={{ my: 2.5 }} />
              <Typography
                variant="body2"
                color="text.secondary"
              >
                Tu borrador se guarda en este navegador. Puedes volver a él
                antes de enviarlo.
              </Typography>
            </CardContent>
          </Card>
        </Box>
      )}
      {["mine", "queue"].includes(tab) && (
        <>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            justifyContent="space-between"
            sx={{ mb: 3 }}
          >
            <Box>
              <Typography variant="h2">
                {tab === "queue" ? "Bandeja de atención" : "Mis tickets"}
              </Typography>
              <Typography
                color="text.secondary"
                sx={{ mt: 1 }}
              >
                {tab === "queue"
                  ? "Consulta y atiende las solicitudes de los usuarios de Ser0."
                  : "Consulta el estado de tus solicitudes y continúa la conversación."}
              </Typography>
            </Box>
            {!loading && (
              <Chip
                variant="outlined"
                label={`${tickets.length} en esta página`}
                sx={{ alignSelf: "flex-start" }}
              />
            )}
          </Stack>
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
                <MenuItem
                  key={id}
                  value={id}
                >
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
                <Card
                  key={t.id}
                  variant="outlined"
                  sx={{
                    borderRadius: "4px",
                    transition: "border-color 150ms",
                    "&:hover": { borderColor: "primary.main" },
                  }}
                >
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
                    <Typography
                      variant="caption"
                      color="primary.main"
                      sx={{ fontFamily: '"JetBrains Mono", monospace' }}
                    >
                      {folioLabel(t.folio)}
                    </Typography>
                    <Typography
                      variant="h3"
                      sx={{ mt: 0.5, mb: 1, overflowWrap: "anywhere" }}
                    >
                      {t.subject}
                    </Typography>
                    <Typography color="text.secondary">
                      {t.ownerName} · {t.category} · {when(t.updatedAt)}
                    </Typography>
                    <Button
                      variant="text"
                      endIcon={<ArrowForwardIcon />}
                      sx={{ mt: 2 }}
                      onClick={() => openDetail(t.id)}
                      disabled={busy}
                    >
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
          <Stack
            direction="row"
            spacing={2}
            sx={{ my: 2 }}
          >
            <Button
              disabled={!before || loading}
              onClick={() => setBefore(0)}
            >
              Primera página
            </Button>
            <Button
              disabled={!next || loading}
              onClick={() => setBefore(next)}
            >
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
            <Stack
              spacing={2}
              sx={{ mt: 2 }}
            >
              {articles.map((a) => (
                <Card key={a.id}>
                  <CardContent>
                    <Typography variant="h3">{a.title}</Typography>
                    <Typography
                      color="text.secondary"
                      sx={{ mt: 1 }}
                    >
                      {a.topic} ·{" "}
                      {{ all: "Todos", mobile: "App móvil", web: "Web" }[
                        a.audience
                      ] ?? a.audience}{" "}
                      · {a.active ? "Activa" : "Inactiva"}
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
          <Button
            disabled={!before}
            onClick={() => setBefore(0)}
          >
            Primera página
          </Button>
          <Button
            disabled={!next}
            onClick={() => setBefore(next)}
          >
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
                <Accordion
                  disableGutters
                  sx={{ "&:before": { display: "none" } }}
                >
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      Información de la solicitud
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ overflowWrap: "anywhere" }}
                    >
                      {detail.ticket.metadata}
                    </Typography>
                  </AccordionDetails>
                </Accordion>
                <Typography sx={{ whiteSpace: "pre-wrap" }}>
                  {detail.ticket.description}
                </Typography>
                {detail.ticket.evidenceKey && (
                  <Button
                    disabled={busy}
                    onClick={() => showEvidence()}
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
                      bgcolor: m.actorId === userId ? "#EAF0F8" : "#F8FAFD",
                      borderRadius: "4px",
                    }}
                  >
                    <Typography fontWeight={500}>
                      {m.name} · {ticketActions[m.action]}
                    </Typography>
                    <Typography variant="caption">
                      {when(m.createdAt)}
                    </Typography>
                    <Typography sx={{ whiteSpace: "pre-wrap" }}>
                      {m.comment}
                    </Typography>
                    {m.evidenceKey && (
                      <Button
                        disabled={busy}
                        onClick={() => showEvidence(m.requestId)}
                      >
                        Ver imagen del comentario
                      </Button>
                    )}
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
                <Button
                  component="label"
                  disabled={busy || !!actionOp}
                  startIcon={<AttachFileIcon />}
                >
                  Adjuntar foto al comentario
                  <input
                    hidden
                    type="file"
                    accept="image/jpeg,image/png"
                    disabled={busy || !!actionOp}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) attachReply(file);
                    }}
                  />
                </Button>
                <Typography variant="caption">
                  Una foto opcional JPG/PNG de hasta 2 MB. Se envía junto con el
                  comentario.
                </Typography>
                {selectedEvidence && (
                  <>
                    <Box
                      component="img"
                      src={`data:${selectedEvidence.mime};base64,${selectedEvidence.base64}`}
                      alt="Foto seleccionada para el comentario"
                      sx={{
                        maxWidth: "100%",
                        maxHeight: 200,
                        objectFit: "contain",
                      }}
                    />
                    <Button
                      disabled={busy || !!actionOp}
                      onClick={() => attachReply(null)}
                    >
                      Quitar foto
                    </Button>
                  </>
                )}
                <Stack
                  direction="row"
                  spacing={1}
                  useFlexGap
                  sx={{ flexWrap: "wrap" }}
                >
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
                    <MenuItem
                      key={id}
                      value={id}
                    >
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
  ticketId: PropTypes.string.isRequired,
  ticketVisit: PropTypes.string.isRequired,
  userId: PropTypes.number.isRequired,
  manager: PropTypes.bool.isRequired,
};
