import PropTypes from "prop-types";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Badge,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Popover,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import RefreshIcon from "@mui/icons-material/Refresh";
import { colores } from "../../tema/nombres";
import { notificationInbox } from "../../api/notifications";
import { setContexto } from "../../features/contexto/contextoSlice";
import TemaSero from "../../tema/TemaSero";
import PestanasCampana from "../avisos/PestanasCampana";
import {
  newAnnouncements,
  notificationKey,
  notificationTitle,
  notificationDescription,
  rememberSnapshot,
  sortNotifications,
  validInbox,
} from "./model";

const token = () => {
  try {
    return localStorage.getItem("token") ?? "";
  } catch {
    return "";
  }
};
const browserAvailable = () =>
  typeof window !== "undefined" &&
  window.isSecureContext &&
  "Notification" in window;
const readMemory = (key) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return {
      announced: Array.isArray(saved?.announced)
        ? saved.announced.filter((s) => typeof s === "string").slice(0, 2000)
        : [],
      read: Array.isArray(saved?.read)
        ? saved.read.filter((s) => typeof s === "string").slice(0, 2000)
        : [],
      initializedTypes: Array.isArray(saved?.initializedTypes)
        ? saved.initializedTypes.filter((s) => ["sos", "support"].includes(s))
        : [],
      browser: saved?.browser === true,
    };
  } catch {
    return { announced: [], read: [], initializedTypes: [], browser: false };
  }
};
const SIN_AVISOS = { activo: false, nuevos: 0 };
const when = (date) => new Date(date).toLocaleString("es-MX");

// S20-c: `avisos` = { activo, nuevos } de "Avisos de SERO", la otra pestaña de la campana (components/avisos).
export default function Notifications({ avisos = SIN_AVISOS }) {
  const userId = useSelector((s) => Number(s.user.user_id));
  const authenticated = useSelector((s) => s.user.isAuthenticated);
  return authenticated && Number.isSafeInteger(userId) && userId > 0 ? (
    <TemaSero>
      <NotificationCenter key={userId} userId={userId} avisos={avisos} />
    </TemaSero>
  ) : null;
}

function NotificationCenter({ userId, avisos }) {
  const key = `sero.notifications.v1.${userId}`;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const assigned = useSelector((s) => s.user.place_service_process);
  const [memory, setMemory] = useState(() => readMemory(key));
  const memoryRef = useRef(memory);
  const [data, setData] = useState(null);
  const dataRef = useRef(null);
  const dataSession = useRef(null);
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [anchor, setAnchor] = useState(null);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [revision, setRevision] = useState(0);
  const [permission, setPermission] = useState(() =>
    browserAvailable() ? Notification.permission : "unsupported",
  );
  const [permissionBusy, setPermissionBusy] = useState(false);
  const [permissionError, setPermissionError] = useState("");
  const browserNotice = useRef(null);
  const sessionActive = useRef(true);
  useEffect(() => {
    sessionActive.current = true;
    return () => {
      sessionActive.current = false;
    };
  }, []);
  const buttonRef = useRef(null);
  const persist = useCallback(
    (value) => {
      memoryRef.current = value;
      setMemory(value);
      try {
        localStorage.setItem(key, JSON.stringify(value));
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
    },
    [key],
  );
  useEffect(() => {
    let alive = true,
      timer,
      controller,
      running = false,
      stopped = false,
      generation = 0;
    const closeBrowserNotice = () => {
      browserNotice.current?.close();
      browserNotice.current = null;
    };
    const clearSession = () => {
      generation += 1;
      dataSession.current = null;
      dataRef.current = null;
      setData(null);
      setNotice(null);
      setAnchor(null);
      closeBrowserNotice();
    };
    const deliver = async (items, ready, expectedToken, expectedGeneration) => {
      const announce = async () => {
        if (
          !alive ||
          stopped ||
          expectedGeneration !== generation ||
          token() !== expectedToken
        )
          return;
        const stored = readMemory(key);
        const current = {
          ...memoryRef.current,
          read: [...new Set([...memoryRef.current.read, ...stored.read])],
          initializedTypes: [
            ...new Set([
              ...memoryRef.current.initializedTypes,
              ...stored.initializedTypes,
            ]),
          ],
          announced: [
            ...new Set([...memoryRef.current.announced, ...stored.announced]),
          ],
        };
        const fresh = newAnnouncements(items, current);
        // Sólo UUID/lecturas/preferencias, sin texto, GPS ni datos de tickets en almacenamiento.
        persist(rememberSnapshot(current, items, ready));
        if (!fresh.length) return;
        const sos = fresh.filter((n) => n.type === "sos").length;
        setNotice({
          item: fresh.find((n) => n.type === "sos") ?? fresh[0],
          sos,
          text: sos
            ? `${sos} ${sos === 1 ? "SOS requiere" : "SOS requieren"} tu revisión.`
            : `${fresh.length} ${fresh.length === 1 ? "nuevo ticket de soporte" : "nuevos tickets de soporte"}.`,
        });
        if (
          current.browser &&
          document.visibilityState === "hidden" &&
          browserAvailable() &&
          Notification.permission === "granted"
        ) {
          try {
            closeBrowserNotice();
            const popup = new Notification(
              sos ? "Ser0 · Aviso SOS" : "Ser0 · Soporte",
              {
                body: "Hay nuevos avisos en Ser0. Abre la web para revisarlos.",
                tag: `ser0-web-${userId}`,
                requireInteraction: sos > 0,
              },
            );
            browserNotice.current = popup;
            popup.onclick = () => {
              if (
                !alive ||
                stopped ||
                expectedGeneration !== generation ||
                token() !== expectedToken ||
                !dataRef.current?.capabilities[fresh[0].type]
              )
                return;
              window.focus();
              setAnchor(buttonRef.current);
              setNotice(null);
              popup.close();
            };
          } catch {
            /* Si el sistema rechaza el aviso, la campana y el aviso interno siguen disponibles. */
          }
        }
      };
      // Serializar avisos del mismo usuario entre pestañas cuando Web Locks está disponible.
      if (navigator.locks?.request)
        await navigator.locks.request(key, announce);
      else await announce();
    };
    const refresh = async () => {
      if (!alive || stopped || running) return;
      running = true;
      setLoading(true);
      clearTimeout(timer);
      controller = new AbortController();
      const startedToken = token();
      const startedGeneration = generation;
      try {
        const response = await notificationInbox(controller.signal);
        if (!alive || controller.signal.aborted) return;
        if (
          startedGeneration !== generation ||
          startedToken !== token() ||
          !validInbox(response.data, userId)
        ) {
          stopped = true;
          clearSession();
          setError("La sesión cambió. Actualiza la página.");
          return;
        }
        const result = response.data;
        const previous = dataRef.current;
        if (
          previous &&
          ["sos", "support"].some(
            (type) =>
              previous.capabilities[type] &&
              (!result.capabilities[type] || result.unavailable.includes(type)),
          )
        )
          closeBrowserNotice();
        dataRef.current = result;
        dataSession.current = startedToken;
        setData(result);
        setError("");
        setNotice((current) =>
          current &&
          result.capabilities[current.item.type] &&
          !result.unavailable.includes(current.item.type)
            ? current
            : null,
        );
        const items = sortNotifications(
          result.items.filter((n) => result.capabilities[n.type]),
        );
        const ready = ["sos", "support"].filter(
          (type) =>
            result.capabilities[type] && !result.unavailable.includes(type),
        );
        await deliver(items, ready, startedToken, startedGeneration);
      } catch (e) {
        if (!alive || controller.signal.aborted) return;
        if ([401, 403].includes(e.response?.status)) {
          stopped = true;
          clearSession();
          setError("Inicia sesión de nuevo para consultar los avisos.");
        } else {
          // No mostrar información anterior mientras la autorización no puede comprobarse.
          dataRef.current = null;
          setData(null);
          setNotice(null);
          closeBrowserNotice();
          setError(
            "No se pudieron actualizar los avisos. Reintenta o consulta los módulos.",
          );
        }
      } finally {
        running = false;
        if (alive) {
          setLoading(false);
          if (!stopped)
            timer = setTimeout(
              refresh,
              dataRef.current &&
                Object.values(dataRef.current.capabilities).some(Boolean)
                ? 10000
                : 30000,
            );
        }
      }
    };
    const onFocus = () => {
      setPermission(
        browserAvailable() ? Notification.permission : "unsupported",
      );
      closeBrowserNotice();
      refresh();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") onFocus();
    };
    const onStorage = (event) => {
      if (event.key === key) {
        const current = readMemory(key);
        memoryRef.current = current;
        setMemory(current);
      }
      if (event.key === "token" || event.key === null) {
        controller?.abort();
        clearSession();
        refresh();
      }
    };
    refresh();
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      alive = false;
      clearTimeout(timer);
      controller?.abort();
      closeBrowserNotice();
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [key, userId, revision, persist]);
  const items = sortNotifications(data?.items ?? []);
  const unread = items.filter((n) => !memory.read.includes(notificationKey(n)));
  const allowed = data?.capabilities.sos || data?.capabilities.support;
  const markRead = (notifications) => {
    const current = readMemory(key);
    persist({
      ...memoryRef.current,
      read: [
        ...new Set([
          ...notifications.map(notificationKey),
          ...current.read,
          ...memoryRef.current.read,
        ]),
      ].slice(0, 2000),
    });
  };
  const open = (item) => {
    if (token() !== dataSession.current) {
      setData(null);
      setNotice(null);
      setError("La sesión cambió. Actualiza la página.");
      return;
    }
    if (!data?.capabilities[item.type]) return;
    if (item.type === "sos") {
      const place = (Array.isArray(assigned) ? assigned : []).find(
        (p) => Number(p.id_plaza) === item.placeId,
      );
      if (!place) {
        setError("Actualiza tus asignaciones para abrir esta plaza.");
        return;
      }
      const service = place.servicios?.[0];
      dispatch(
        setContexto({
          id_plaza: place.id_plaza,
          id_servicio: service?.id_servicio ?? null,
          id_proceso: service?.procesos?.[0]?.id_proceso ?? null,
        }),
      );
    }
    markRead([item]);
    setAnchor(null);
    setNotice(null);
    navigate(
      item.type === "sos"
        ? `/sos?alert=${encodeURIComponent(item.id)}&notice=${Date.now()}`
        : `/soporte?view=queue&ticket=${encodeURIComponent(item.id)}&notice=${Date.now()}`,
    );
  };
  const toggleBrowser = async () => {
    if (!browserAvailable()) return;
    if (memoryRef.current.browser) {
      persist({ ...memoryRef.current, browser: false });
      browserNotice.current?.close();
      return;
    }
    setPermissionBusy(true);
    setPermissionError("");
    try {
      const status =
        Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
      if (!sessionActive.current) return;
      setPermission(status);
      if (status === "granted")
        persist({ ...memoryRef.current, browser: true });
    } catch {
      if (sessionActive.current)
        setPermissionError("No se pudo solicitar permiso al navegador.");
    } finally {
      if (sessionActive.current) setPermissionBusy(false);
    }
  };
  if (!allowed && !error && !avisos.activo) return null;
  const total = unread.length + avisos.nuevos;
  return (
    <>
      <Tooltip
        title={
          total ? `${total} ${total === 1 ? "aviso" : "avisos"} sin leer` : "Notificaciones"
        }
      >
        <IconButton
          ref={buttonRef}
          aria-label={`Notificaciones${total ? `: ${total} sin leer` : ""}`}
          onClick={(e) => {
            setAnchor(e.currentTarget);
            setNotice(null);
          }}
          sx={{ color: "#254061" }}
        >
          <Badge
            badgeContent={total}
            color={unread.some((n) => n.type === "sos") ? "error" : "primary"}
            max={99}
            variant={error && !total ? "dot" : "standard"}
          >
            <NotificationsNoneIcon />
          </Badge>
        </IconButton>
      </Tooltip>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{
          sx: {
            width: 410,
            maxWidth: "calc(100vw - 24px)",
            mt: 1,
            maxHeight: "calc(100vh - 90px)",
            borderRadius: 2,
          },
        }}
      >
        <PestanasCampana
          avisos={avisos}
          otra={!!(allowed || error)}
          haySos={items.some((n) => n.type === "sos")}
          sinLeer={unread.length}
          onCerrar={() => setAnchor(null)}
        >
        <Box sx={{ p: 2 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
          >
            <Typography variant="h3">Notificaciones</Typography>
            <IconButton
              aria-label="Actualizar notificaciones"
              disabled={loading}
              onClick={() => setRevision((n) => n + 1)}
            >
              {loading ? (
                <CircularProgress size={20} />
              ) : (
                <RefreshIcon fontSize="small" />
              )}
            </IconButton>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            SOS abiertos y novedades de las últimas 24 horas.
          </Typography>
          {data && (
            <Typography variant="caption">
              Última consulta: {when(data.generatedAt)}
            </Typography>
          )}
          <Button
            size="small"
            startIcon={<DoneAllIcon />}
            disabled={!unread.length}
            onClick={() => markRead(items)}
            sx={{ mt: 1 }}
          >
            Marcar todos como leídos
          </Button>
          <Typography variant="caption" display="block">
            Leer un aviso no atiende ni resuelve el caso.
          </Typography>
        </Box>
        <Divider />
        {error && (
          <Alert severity="warning" sx={{ m: 1.5 }}>
            {error}
          </Alert>
        )}
        {storageError && (
          <Alert severity="warning" sx={{ m: 1.5 }}>
            No se pudo guardar la lectura. Los avisos pueden repetirse al
            recargar.
          </Alert>
        )}
        {!!data?.unavailable.length && (
          <Alert severity="warning" sx={{ m: 1.5 }}>
            No se pudo consultar{" "}
            {data.unavailable
              .map((type) => (type === "sos" ? "SOS" : "Soporte"))
              .join(" y ")}
            . Reintenta para comprobar sus novedades.
          </Alert>
        )}
        {!!data?.truncated.length && (
          <Alert severity="info" sx={{ m: 1.5 }}>
            Se muestran hasta 100 avisos por módulo. Consulta su bandeja para
            revisar los anteriores.
          </Alert>
        )}
        {!items.length && !error && (
          <Typography color="text.secondary" sx={{ p: 3 }}>
            No hay avisos disponibles.
          </Typography>
        )}
        <List disablePadding sx={{ maxHeight: 360, overflowY: "auto" }}>
          {items.map((item) => {
            const read = memory.read.includes(notificationKey(item));
            return (
              <ListItemButton
                key={notificationKey(item)}
                onClick={() => open(item)}
                alignItems="flex-start"
                sx={{
                  px: 2,
                  py: 1.5,
                  gap: 1.5,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                  bgcolor: read ? undefined : colores.accionSuave,
                }}
              >
                {item.type === "sos" ? (
                  <WarningAmberIcon color="error" sx={{ mt: 0.25 }} />
                ) : (
                  <ConfirmationNumberOutlinedIcon
                    color="primary"
                    sx={{ mt: 0.25 }}
                  />
                )}
                <ListItemText
                  primary={
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography fontWeight={read ? 400 : 600} variant="body2">
                        {notificationTitle(item)}
                      </Typography>
                      {!read && (
                        <Chip
                          size="small"
                          label="Sin leer"
                          variant="outlined"
                          sx={{ height: 21 }}
                        />
                      )}
                    </Stack>
                  }
                  secondary={
                    <>
                      {notificationDescription(item)}
                      <br />
                      {when(item.createdAt)}
                    </>
                  }
                />
              </ListItemButton>
            );
          })}
        </List>
        <Box sx={{ p: 2 }}>
          <Button
            size="small"
            variant="outlined"
            fullWidth
            disabled={
              permissionBusy ||
              permission === "unsupported" ||
              (permission === "denied" && !memory.browser)
            }
            onClick={toggleBrowser}
          >
            {memory.browser
              ? "Desactivar avisos de SOS y soporte"
              : "Activar avisos de SOS y soporte"}
          </Button>
          <Typography variant="caption" display="block" sx={{ mt: 1 }}>
            {permission === "denied"
              ? "El navegador bloqueó los avisos. Puedes cambiarlo en los permisos del sitio."
              : permission === "unsupported"
                ? "Este navegador no permite avisos del sistema aquí. La campana sigue disponible."
                : "Solo de SOS y soporte, y solo mientras la web esté abierta. Pueden demorarse si el navegador suspende la pestaña."}
            {avisos.activo && " Los de SERO se activan aparte, en Mi cuenta › Avisos."}
          </Typography>
          {permissionError && (
            <Alert severity="warning" sx={{ mt: 1 }}>
              {permissionError}
            </Alert>
          )}
        </Box>
        </PestanasCampana>
      </Popover>
      <Snackbar
        open={!anchor && !!notice}
        autoHideDuration={notice?.sos ? 12000 : 7000}
        onClose={(_, reason) => {
          if (reason !== "clickaway") setNotice(null);
        }}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        sx={{ top: { xs: 72, sm: 72 }, maxWidth: "calc(100vw - 24px)" }}
      >
        <Alert
          severity={notice?.sos ? "error" : "info"}
          variant="filled"
          onClose={() => setNotice(null)}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => notice && open(notice.item)}
            >
              Revisar
            </Button>
          }
          sx={{ maxWidth: 420 }}
        >
          {notice?.text}
        </Alert>
      </Snackbar>
    </>
  );
}
Notifications.propTypes = { avisos: PropTypes.object };
NotificationCenter.propTypes = {
  userId: PropTypes.number.isRequired,
  avisos: PropTypes.object.isRequired,
};
