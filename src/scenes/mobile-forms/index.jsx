import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import {
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddRounded from "@mui/icons-material/AddRounded";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRounded from "@mui/icons-material/ArrowDownwardRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import SaveOutlined from "@mui/icons-material/SaveOutlined";
import PublishRounded from "@mui/icons-material/PublishRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import FormatListBulletedRounded from "@mui/icons-material/FormatListBulletedRounded";
import PhotoCameraOutlined from "@mui/icons-material/PhotoCameraOutlined";
import WhatsApp from "@mui/icons-material/WhatsApp";
import "./mobileForms.css";
import { seroTheme } from "../../tema/seroTheme";
import AvisoCambiosSinGuardar from "../usuarios/componentes/AvisoCambiosSinGuardar";
import useMisPermisos from "../../hooks/useMisPermisos";
import {
  listMobileProcesses,
  getMobileForm,
  saveMobileForm,
} from "../../api/mobileForms";

const requiredPermission = "formularios.publish.global";
// El azul del logo se aplica sólo al editor, incluidos los diálogos y avisos.
const mobileFormsTheme = createTheme(seroTheme, {
  palette: {
    primary: { ...seroTheme.palette.secondary },
    success: { ...seroTheme.palette.secondary },
  },
});
const fieldTypes = [
  "text",
  "number",
  "email",
  "tel",
  "date",
  "time",
  "datetime-local",
];
const messageVariables = (form, action) => [
  ...form.fields.map((f) => f.name),
  ...(action.requires.includes("appointment")
    ? ["folio_cita", "fecha_cita", "zona_cita"]
    : []),
  ...(action.requires.includes("procedures") ? ["tramites"] : []),
];
const newField = (fields) => ({
  id: Math.max(0, ...fields.map((f) => f.id)) + 1,
  name: `campo_${Math.max(0, ...fields.map((f) => f.id)) + 1}`,
  label: "Nuevo campo",
  control: "input",
  inputType: "text",
  required: false,
  options: [],
  multiple: false,
  parentIds: [0],
  conditions: {},
  order: fields.length,
});

function FieldEditor({ field, onChange, onRemove, onMove, fields, index }) {
  const [advanced, setAdvanced] = useState(false);
  const [rules, setRules] = useState(
    JSON.stringify(
      { parentIds: field.parentIds, conditions: field.conditions },
      null,
      2,
    ),
  );
  const [ruleError, setRuleError] = useState(false);
  return (
    <Accordion
      defaultExpanded={index === 0}
      disableGutters
      className="mobile-field-card"
    >
      <AccordionSummary
        expandIcon={<ExpandMoreRounded />}
        aria-controls={`field-${field.id}-content`}
        id={`field-${field.id}-heading`}
      >
        <Box className="mobile-field-summary">
          <Box className="mobile-field-number">
            {String(index + 1).padStart(2, "0")}
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography className="mobile-field-title">
              {field.label || "Campo sin etiqueta"}
            </Typography>
            <Typography
              variant="caption"
              component="div"
              sx={{ overflowWrap: "anywhere" }}
            >
              {field.control === "select"
                ? "Lista de opciones"
                : field.control === "text-area"
                  ? "Texto largo"
                  : "Entrada de datos"}{" "}
              · {field.name}
            </Typography>
          </Box>
          {field.required && (
            <Chip
              size="small"
              label="Obligatorio"
              className="mobile-required-chip"
            />
          )}
        </Box>
      </AccordionSummary>
      <AccordionDetails>
        <Stack spacing={2.5}>
          <Box className="mobile-field-toolbar">
            <Typography variant="body2" color="text.secondary">
              Configuración del campo
            </Typography>
            <Stack direction="row" spacing={0.5}>
              <Tooltip title="Subir campo">
                <span>
                  <IconButton
                    size="small"
                    disabled={index === 0}
                    onClick={() => onMove(-1)}
                    aria-label={`Subir ${field.label}`}
                  >
                    <ArrowUpwardRounded fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Bajar campo">
                <span>
                  <IconButton
                    size="small"
                    disabled={index === fields.length - 1}
                    onClick={() => onMove(1)}
                    aria-label={`Bajar ${field.label}`}
                  >
                    <ArrowDownwardRounded fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Button
                size="small"
                color="error"
                startIcon={<DeleteOutlineRounded />}
                onClick={onRemove}
              >
                Quitar campo
              </Button>
            </Stack>
          </Box>
          <Box className="mobile-form-grid">
            <TextField
              label="Etiqueta"
              value={field.label}
              onChange={(e) => onChange({ ...field, label: e.target.value })}
              fullWidth
            />
            <TextField
              label="Clave del campo"
              value={field.name}
              onChange={(e) => onChange({ ...field, name: e.target.value })}
              helperText="Las acciones y condiciones usan esta clave. Al renombrar, revisa sus referencias."
              fullWidth
            />
            <TextField
              select
              label="Control"
              value={field.control}
              onChange={(e) => onChange({ ...field, control: e.target.value })}
              fullWidth
            >
              <MenuItem value="input">Entrada</MenuItem>
              <MenuItem value="select">Lista de opciones</MenuItem>
              <MenuItem value="text-area">Texto largo</MenuItem>
            </TextField>
            <TextField
              select
              label="Tipo de dato"
              value={field.inputType}
              onChange={(e) =>
                onChange({ ...field, inputType: e.target.value })
              }
              fullWidth
            >
              {fieldTypes.map((t) => (
                <MenuItem key={t} value={t}>
                  {
                    {
                      text: "Texto",
                      number: "Número",
                      email: "Correo",
                      tel: "Teléfono",
                      date: "Fecha",
                      time: "Hora",
                      "datetime-local": "Fecha y hora",
                    }[t]
                  }
                </MenuItem>
              ))}
            </TextField>
          </Box>
          <FormControlLabel
            control={
              <Checkbox
                checked={field.required}
                onChange={(e) =>
                  onChange({ ...field, required: e.target.checked })
                }
              />
            }
            label="Obligatorio"
          />
          {field.control === "select" && (
            <>
              <TextField
                label="Opciones, una por línea"
                multiline
                minRows={2}
                value={field.options.join("\n")}
                onChange={(e) =>
                  onChange({ ...field, options: e.target.value.split("\n") })
                }
              />
              <FormControlLabel
                label="Permitir varias opciones"
                control={
                  <Checkbox
                    checked={field.multiple}
                    onChange={(e) =>
                      onChange({ ...field, multiple: e.target.checked })
                    }
                  />
                }
              />
            </>
          )}
          <TextField
            select
            label="Mostrar este campo"
            value={
              field.parentIds.length === 1 ? field.parentIds[0] : "advanced"
            }
            onChange={(e) => {
              onChange({ ...field, parentIds: [Number(e.target.value)] });
              setRules(
                JSON.stringify(
                  {
                    parentIds: [Number(e.target.value)],
                    conditions: field.conditions,
                  },
                  null,
                  2,
                ),
              );
            }}
          >
            <MenuItem value={0}>Siempre</MenuItem>
            {fields
              .filter((f) => f.id !== field.id && f.control === "select")
              .map((f) => (
                <MenuItem key={f.id} value={f.id}>
                  Según respuesta de: {f.label} (ID {f.id})
                </MenuItem>
              ))}
            {field.parentIds.length !== 1 && (
              <MenuItem value="advanced" disabled>
                Varias dependencias configuradas
              </MenuItem>
            )}
          </TextField>
          <Typography variant="body2" color="text.secondary">
            Para un campo dependiente, indica en el campo padre qué respuestas
            lo muestran.
          </Typography>
          {field.control === "select" &&
            field.options.filter(Boolean).map((value) => (
              <TextField
                key={value}
                select
                label={`Si se responde «${value}», mostrar`}
                SelectProps={{ multiple: true }}
                value={field.conditions[value] || []}
                onChange={(e) =>
                  onChange({
                    ...field,
                    conditions: {
                      ...field.conditions,
                      [value]: e.target.value,
                    },
                  })
                }
              >
                {fields
                  .filter((f) => f.parentIds.includes(field.id))
                  .map((f) => (
                    <MenuItem key={f.id} value={f.name}>
                      {f.label}
                    </MenuItem>
                  ))}
              </TextField>
            ))}
          <Button
            onClick={() => {
              setRules(
                JSON.stringify(
                  { parentIds: field.parentIds, conditions: field.conditions },
                  null,
                  2,
                ),
              );
              setAdvanced(!advanced);
            }}
          >
            Reglas avanzadas
          </Button>
          {advanced && (
            <Stack spacing={1}>
              <TextField
                label="Dependencias y condiciones (JSON)"
                multiline
                minRows={4}
                value={rules}
                error={ruleError}
                onChange={(e) => setRules(e.target.value)}
              />
              <Button
                onClick={() => {
                  try {
                    const parsed = JSON.parse(rules);
                    if (
                      !Array.isArray(parsed.parentIds) ||
                      !parsed.conditions ||
                      typeof parsed.conditions !== "object"
                    )
                      throw Error();
                    onChange({
                      ...field,
                      parentIds: parsed.parentIds,
                      conditions: parsed.conditions,
                    });
                    setRuleError(false);
                  } catch {
                    setRuleError(true);
                  }
                }}
              >
                Aplicar reglas avanzadas
              </Button>
            </Stack>
          )}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
FieldEditor.propTypes = {
  index: PropTypes.number.isRequired,
  field: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onMove: PropTypes.func.isRequired,
  fields: PropTypes.array.isRequired,
};

function ActionEditor({ action, form, onChange, onRemove }) {
  return (
    <Paper variant="outlined" className="mobile-action-card">
      <Stack spacing={2}>
        <Box className="mobile-field-toolbar">
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="overline" color="success.main">
              AVISO DE WHATSAPP
            </Typography>
            <Typography
              variant="h6"
              sx={{ fontSize: 18, fontWeight: 500, overflowWrap: "anywhere" }}
            >
              {action.label || "Nuevo aviso"}
            </Typography>
          </Box>
          <Button
            color="error"
            startIcon={<DeleteOutlineRounded />}
            onClick={onRemove}
          >
            Quitar acción
          </Button>
        </Box>
        <TextField
          label="Clave de la acción"
          value={action.id}
          onChange={(e) => onChange({ ...action, id: e.target.value })}
        />
        <TextField
          label="Texto del botón"
          value={action.label}
          onChange={(e) => onChange({ ...action, label: e.target.value })}
        />
        <Box className="mobile-form-grid">
          <TextField
            select
            fullWidth
            label="Mostrar debajo de"
            value={action.anchor}
            onChange={(e) => onChange({ ...action, anchor: e.target.value })}
          >
            {form.fields.map((f) => (
              <MenuItem key={f.name} value={f.name}>
                {f.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            fullWidth
            label="Teléfono destinatario"
            helperText={
              form.fields.some(
                (f) => f.control === "input" && f.inputType === "tel",
              )
                ? "Se usará el número capturado en este campo."
                : "Configura primero un campo de tipo Teléfono en la sección Campos."
            }
            value={action.recipient}
            onChange={(e) => onChange({ ...action, recipient: e.target.value })}
          >
            {form.fields
              .filter((f) => f.control === "input" && f.inputType === "tel")
              .map((f) => (
                <MenuItem key={f.name} value={f.name}>
                  {f.label}
                </MenuItem>
              ))}
          </TextField>
          <TextField
            label="Código de país"
            value={action.countryCode}
            onChange={(e) =>
              onChange({ ...action, countryCode: e.target.value })
            }
          />
        </Box>
        <TextField
          select
          label="Cuándo enviar"
          value={action.trigger}
          onChange={(e) => onChange({ ...action, trigger: e.target.value })}
        >
          <MenuItem value="manual">
            Cuando el gestor revise y confirme el mensaje
          </MenuItem>
          <MenuItem value="finalization">
            Después de finalizar, con autorización previa del gestor
          </MenuItem>
        </TextField>
        <Typography variant="subtitle2">
          Datos adicionales necesarios
        </Typography>
        {["appointment", "procedures"].map((kind) => (
          <FormControlLabel
            key={kind}
            label={
              kind === "appointment"
                ? "Folio de cita vigente"
                : "Trámites seleccionados"
            }
            control={
              <Checkbox
                checked={action.requires.includes(kind)}
                onChange={(e) =>
                  onChange({
                    ...action,
                    requires: e.target.checked
                      ? [...action.requires, kind]
                      : action.requires.filter((v) => v !== kind),
                  })
                }
              />
            }
          />
        ))}
        <Typography variant="subtitle2">Condiciones para habilitar</Typography>
        {action.conditions.map((condition, index) => (
          <Stack
            key={index}
            direction={{ xs: "column", md: "row" }}
            spacing={1}
          >
            <TextField
              select
              label="Campo"
              fullWidth
              value={condition.field}
              onChange={(e) =>
                onChange({
                  ...action,
                  conditions: action.conditions.map((c, i) =>
                    i === index ? { field: e.target.value, values: [] } : c,
                  ),
                })
              }
            >
              {form.fields.map((f) => (
                <MenuItem key={f.name} value={f.name}>
                  {f.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Respuestas que habilitan, una por línea"
              fullWidth
              multiline
              value={condition.values.join("\n")}
              onChange={(e) =>
                onChange({
                  ...action,
                  conditions: action.conditions.map((c, i) =>
                    i === index
                      ? { ...c, values: e.target.value.split("\n") }
                      : c,
                  ),
                })
              }
            />
            <Button
              onClick={() =>
                onChange({
                  ...action,
                  conditions: action.conditions.filter((_, i) => i !== index),
                })
              }
            >
              Quitar condición
            </Button>
          </Stack>
        ))}
        <Button
          onClick={() =>
            onChange({
              ...action,
              conditions: [
                ...action.conditions,
                { field: form.fields[0]?.name || "", values: [] },
              ],
            })
          }
        >
          Añadir condición
        </Button>
        <TextField
          label="Mensaje"
          multiline
          minRows={5}
          value={action.message}
          onChange={(e) => onChange({ ...action, message: e.target.value })}
          helperText="El gestor revisará el texto resuelto y el destinatario antes de autorizar."
        />
        <TextField
          select
          label="Insertar variable al final del mensaje"
          value=""
          onChange={(e) =>
            onChange({
              ...action,
              message: action.message + `{{${e.target.value}}}`,
            })
          }
        >
          {messageVariables(form, action).map((v) => (
            <MenuItem key={v} value={v}>
              {v}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
    </Paper>
  );
}
ActionEditor.propTypes = {
  action: PropTypes.object.isRequired,
  form: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
};

export default function MobileForms() {
  const access = useMisPermisos();
  const [processes, setProcesses] = useState([]);
  const [section, setSection] = useState(0);
  const [processId, setProcessId] = useState("");
  const [definition, setDefinition] = useState(null);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savedNoticeOpen, setSavedNoticeOpen] = useState(false);
  const [publishedResult, setPublishedResult] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [publish, setPublish] = useState(false);
  const generation = useRef(0);
  const allowed = access.tiene(requiredPermission);
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    setLoading(true);
    listMobileProcesses()
      .then(({ data }) => {
        if (active) setProcesses(data.processes);
      })
      .catch(() => {
        if (active) setError("No pudimos consultar los procesos.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [allowed]);
  useEffect(
    () => () => {
      generation.current += 1;
    },
    [],
  );

  function change(next) {
    setDefinition(next);
    setDirty(true);
    setNotice("");
    setSavedNoticeOpen(false);
  }
  async function load(id) {
    if (
      dirty &&
      !window.confirm(
        "Hay cambios sin guardar. ¿Quieres descartarlos y cambiar de proceso?",
      )
    )
      return;
    const read = ++generation.current;
    setProcessId(id);
    setLoading(true);
    setDefinition(null);
    setError("");
    setNotice("");
    setSavedNoticeOpen(false);
    setDirty(false);
    try {
      const { data } = await getMobileForm(id);
      if (read === generation.current) {
        setDefinition(data.definition);
        setVersion(data.version);
      }
    } catch {
      if (read === generation.current)
        setError(
          "No pudimos abrir el formulario. Reintenta seleccionar el proceso.",
        );
    } finally {
      if (read === generation.current) setLoading(false);
    }
  }
  async function save(shouldPublish) {
    setSaving(true);
    setError("");
    setNotice("");
    setSavedNoticeOpen(false);
    setPublish(false);
    try {
      const { data } = await saveMobileForm(
        processId,
        definition,
        version,
        shouldPublish,
      );
      setVersion(data.version);
      setDirty(false);
      setNotice(
        shouldPublish
          ? `Formulario publicado correctamente · Versión ${data.version}.`
          : "Borrador guardado correctamente. Los cambios aún no están publicados.",
      );
      if (shouldPublish) {
        setPublishedResult({ name: definition.name, version: data.version });
      } else {
        setSavedNoticeOpen(true);
      }
    } catch (e) {
      setError(
        e.response?.data?.message ||
          "No pudimos guardar. Tus cambios siguen en pantalla.",
      );
    } finally {
      setSaving(false);
    }
  }
  function addAction(kind) {
    const phone = definition.fields.find(
      (f) => f.control === "input" && f.inputType === "tel",
    );
    const next = {
      id: `aviso_${definition.actions.length + 1}`,
      label: "Enviar información por WhatsApp",
      anchor: phone?.name || definition.fields[0]?.name || "",
      recipient: phone?.name || "",
      countryCode: "52",
      trigger: "manual",
      conditions: [],
      requires: [],
      message: "",
    };
    if (kind === "appointment")
      Object.assign(next, {
        id: `cita_${Date.now()}`,
        label: "Enviar cita por WhatsApp",
        anchor: "dia_cita",
        conditions: [
          {
            field: "cita",
            values: ["Si", "Sí"].filter((v) =>
              definition.fields
                .find((f) => f.name === "cita")
                ?.options.includes(v),
            ),
          },
        ],
        requires: ["appointment"],
        message:
          "Tu cita tiene el folio {{folio_cita}} para {{fecha_cita}} ({{zona_cita}}).",
      });
    if (kind === "procedures")
      Object.assign(next, {
        id: `tramites_${Date.now()}`,
        label: "Enviar trámites por WhatsApp",
        anchor: "tramite_municipal",
        conditions: [
          {
            field: "tramite_municipal",
            values: ["Si", "Sí"].filter((v) =>
              definition.fields
                .find((f) => f.name === "tramite_municipal")
                ?.options.includes(v),
            ),
          },
        ],
        requires: ["procedures"],
        message: "Información de los trámites seleccionados:\n{{tramites}}",
      });
    change({ ...definition, actions: [...definition.actions, next] });
  }
  return (
    <ThemeProvider theme={mobileFormsTheme}>
      <Box className="mobile-forms-page">
        <Stack spacing={3}>
          <AvisoCambiosSinGuardar activo={dirty} />
          <Box className="mobile-forms-heading">
            <Box className="mobile-forms-heading-icon">
              <DescriptionOutlined />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="overline">
                CONFIGURACIÓN · APP MÓVIL
              </Typography>
              <Typography component="h1" className="mobile-forms-title">
                Formularios móviles
              </Typography>
              <Typography color="text.secondary">
                Organiza la captura, las fotografías y los avisos de cada
                proceso.
              </Typography>
            </Box>
          </Box>
          {access.cargando ? (
            <Skeleton height={80} />
          ) : access.error ? (
            <Alert
              severity="error"
              action={<Button onClick={access.recargar}>Reintentar</Button>}
            >
              No pudimos comprobar tus permisos.
            </Alert>
          ) : !allowed ? (
            <Alert severity="warning">
              No tienes permiso para administrar formularios globales.
            </Alert>
          ) : (
            <>
              {error && <Alert severity="error">{error}</Alert>}
              {notice && <Alert severity="success">{notice}</Alert>}
              <Paper variant="outlined" className="mobile-process-panel">
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
                    Elige el proceso que vas a configurar
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Guarda un borrador para seguir trabajando. Publica cuando
                    esté listo.
                  </Typography>
                </Box>
                <TextField
                  select
                  fullWidth
                  label="Proceso"
                  value={processId}
                  disabled={saving}
                  onChange={(e) => load(e.target.value)}
                >
                  {processes.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Paper>
              {!processes.length && !loading && (
                <Alert severity="info">No hay procesos disponibles.</Alert>
              )}
              {!definition && !loading && processes.length > 0 && (
                <Paper variant="outlined" className="mobile-forms-empty">
                  <DescriptionOutlined
                    sx={{ fontSize: 38, color: "secondary.main" }}
                  />
                  <Typography variant="h6">
                    Cada proceso, su formulario
                  </Typography>
                  <Typography color="text.secondary">
                    Selecciona un proceso para revisar sus campos y preparar los
                    avisos.
                  </Typography>
                </Paper>
              )}
              {loading ? (
                <Stack spacing={1}>
                  <Skeleton height={90} />
                  <Skeleton height={160} />
                </Stack>
              ) : (
                definition && (
                  <Box
                    component="fieldset"
                    disabled={saving}
                    className="mobile-forms-fieldset"
                  >
                    <Stack spacing={2}>
                      <Stack
                        direction="row"
                        useFlexGap
                        spacing={1}
                        flexWrap="wrap"
                      >
                        <Chip
                          color={dirty ? "warning" : "default"}
                          variant="outlined"
                          label={
                            dirty
                              ? "Cambios sin guardar"
                              : "Sin cambios pendientes"
                          }
                        />
                        <Chip label={`Revisión de borrador ${version}`} />
                      </Stack>
                      <TextField
                        label="Nombre del formulario"
                        value={definition.name}
                        onChange={(e) =>
                          change({ ...definition, name: e.target.value })
                        }
                      />
                      <Accordion defaultExpanded>
                        <AccordionSummary expandIcon={<ExpandMoreRounded />}>
                          <Typography component="h2" variant="h6">Herramientas del formulario</Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                          <Stack spacing={1}>
                            <Typography variant="body2" color="text.secondary">
                              Activa sólo las opciones necesarias para este proceso. Habilitarlas no las hace obligatorias.
                              Las nuevas descargas recibirán los cambios después de publicar; los borradores existentes conservan su versión.
                            </Typography>
                            {[
                              ["addressUpdate", "Registrar actualización de domicilio"],
                              ["addressVerification", "Marcar domicilio verificado"],
                              ["taskChange", "Cambiar tarea (sólo Ejecución Fiscal)"],
                              ["seal", "Registrar colocación de sello"],
                              ["signature", "Firma de consentimiento dibujada"],
                            ].map(([key, label]) => (
                              <FormControlLabel key={key} label={label} control={
                                <Checkbox checked={Boolean(definition.capabilities[key])}
                                  disabled={saving || (key === "taskChange" && definition.processId !== 6 && !definition.capabilities.taskChange)}
                                  onChange={(event) => change({ ...definition, capabilities: {
                                    ...definition.capabilities, [key]: event.target.checked,
                                  } })} />
                              } />
                            ))}
                            <Alert severity="info">
                              Las correcciones de domicilio se registran por separado. Verificar el domicilio conserva la ubicación
                              de la gestión y su precisión; no cambia la dirección ni las coordenadas originales de la cuenta.
                            </Alert>
                            {definition.processId !== 6 && definition.capabilities.taskChange && (
                              <Alert severity="warning">Desactiva el cambio de tarea: sólo está disponible para Ejecución Fiscal.</Alert>
                            )}
                          </Stack>
                        </AccordionDetails>
                      </Accordion>
                      <Tabs
                        value={section}
                        onChange={(_event, next) => setSection(next)}
                        variant="fullWidth"
                        textColor="secondary"
                        indicatorColor="secondary"
                        className="mobile-editor-tabs"
                        aria-label="Secciones del formulario"
                      >
                        <Tab
                          id="mobile-tab-0"
                          aria-controls="mobile-panel-0"
                          icon={<FormatListBulletedRounded />}
                          iconPosition="start"
                          label={`Campos (${definition.fields.length})`}
                        />
                        <Tab
                          id="mobile-tab-1"
                          aria-controls="mobile-panel-1"
                          icon={<PhotoCameraOutlined />}
                          iconPosition="start"
                          label={`Fotografías (${definition.photos.length})`}
                        />
                        <Tab
                          id="mobile-tab-2"
                          aria-controls="mobile-panel-2"
                          icon={<WhatsApp />}
                          iconPosition="start"
                          label={`WhatsApp (${definition.actions.length})`}
                        />
                      </Tabs>
                      <Box
                        role="tabpanel"
                        id="mobile-panel-0"
                        aria-labelledby="mobile-tab-0"
                        hidden={section !== 0}
                      >
                        <Stack spacing={2}>
                          <Box className="mobile-section-heading">
                            <Typography component="h2" variant="h6">
                              Campos de captura
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Abre un campo para editarlo. Usa las flechas para
                              cambiar su posición.
                            </Typography>
                          </Box>
                          {!definition.fields.length && (
                            <Alert severity="info">
                              Este formulario aún no tiene campos. Añade el
                              primero para comenzar.
                            </Alert>
                          )}
                          {definition.fields.map((field, index) => (
                            <FieldEditor
                              key={field.id}
                              index={index}
                              field={field}
                              fields={definition.fields}
                              onChange={(next) =>
                                change({
                                  ...definition,
                                  fields: definition.fields.map((f, i) =>
                                    i === index ? next : f,
                                  ),
                                })
                              }
                              onRemove={() =>
                                change({
                                  ...definition,
                                  fields: definition.fields.filter(
                                    (_, i) => i !== index,
                                  ),
                                })
                              }
                              onMove={(offset) => {
                                const target = index + offset;
                                if (
                                  target < 0 ||
                                  target >= definition.fields.length
                                )
                                  return;
                                const fields = [...definition.fields];
                                [fields[index], fields[target]] = [
                                  fields[target],
                                  fields[index],
                                ];
                                change({
                                  ...definition,
                                  fields: fields.map((f, i) => ({
                                    ...f,
                                    order: i,
                                  })),
                                });
                              }}
                            />
                          ))}
                          <Button
                            variant="outlined"
                            startIcon={<AddRounded />}
                            sx={{ alignSelf: "flex-start" }}
                            onClick={() =>
                              change({
                                ...definition,
                                fields: [
                                  ...definition.fields,
                                  newField(definition.fields),
                                ],
                              })
                            }
                          >
                            Añadir campo
                          </Button>
                        </Stack>
                      </Box>
                      <Box
                        role="tabpanel"
                        id="mobile-panel-1"
                        aria-labelledby="mobile-tab-1"
                        hidden={section !== 1}
                      >
                        <Stack spacing={2}>
                          <Box className="mobile-section-heading">
                            <Typography component="h2" variant="h6">
                              Fotografías requeridas
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Define los tipos de evidencia y cuáles son
                              obligatorios durante la captura.
                            </Typography>
                          </Box>
                          {!definition.photos.length && (
                            <Alert severity="info">
                              No hay tipos de fotografía configurados.
                            </Alert>
                          )}

                          {definition.photos.map((photo, index) => (
                            <Paper
                              variant="outlined"
                              className="mobile-photo-row"
                              key={index}
                            >
                              <TextField
                                fullWidth
                                label="Tipo de foto"
                                value={photo.name}
                                onChange={(e) =>
                                  change({
                                    ...definition,
                                    photos: definition.photos.map((p, i) =>
                                      i === index
                                        ? { ...p, name: e.target.value }
                                        : p,
                                    ),
                                  })
                                }
                              />
                              <FormControlLabel
                                label="Obligatoria"
                                control={
                                  <Checkbox
                                    checked={photo.required}
                                    onChange={(e) =>
                                      change({
                                        ...definition,
                                        photos: definition.photos.map((p, i) =>
                                          i === index
                                            ? {
                                                ...p,
                                                required: e.target.checked,
                                              }
                                            : p,
                                        ),
                                      })
                                    }
                                  />
                                }
                              />
                              <Button
                                onClick={() =>
                                  change({
                                    ...definition,
                                    photos: definition.photos.filter(
                                      (_, i) => i !== index,
                                    ),
                                  })
                                }
                              >
                                Quitar
                              </Button>
                            </Paper>
                          ))}
                          <Button
                            variant="outlined"
                            startIcon={<AddRounded />}
                            sx={{ alignSelf: "flex-start" }}
                            onClick={() =>
                              change({
                                ...definition,
                                photos: [
                                  ...definition.photos,
                                  { name: "", required: false },
                                ],
                              })
                            }
                          >
                            Añadir tipo de foto
                          </Button>
                        </Stack>
                      </Box>
                      <Box
                        role="tabpanel"
                        id="mobile-panel-2"
                        aria-labelledby="mobile-tab-2"
                        hidden={section !== 2}
                      >
                        <Stack spacing={2}>
                          <Box className="mobile-section-heading">
                            <Typography component="h2" variant="h6">
                              Avisos de WhatsApp
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Configura el destinatario, el texto y el momento
                              en que el gestor autoriza cada aviso.
                            </Typography>
                          </Box>
                          <Alert severity="info">
                            Cada aviso requiere la autorización del gestor.
                            Crear o publicar una acción no envía mensajes por sí
                            solo ni acredita la entrega de un reporte al
                            municipio.
                          </Alert>
                          {!definition.actions.length && (
                            <Box className="mobile-whatsapp-empty">
                              <WhatsApp color="success" />
                              <Box>
                                <Typography sx={{ fontWeight: 500 }}>
                                  Aún no hay avisos
                                </Typography>
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  Añade uno desde cero o comienza con un
                                  ejemplo.
                                </Typography>
                              </Box>
                            </Box>
                          )}
                          {definition.actions.map((action, index) => (
                            <ActionEditor
                              key={index}
                              action={action}
                              form={definition}
                              onChange={(next) =>
                                change({
                                  ...definition,
                                  actions: definition.actions.map((a, i) =>
                                    i === index ? next : a,
                                  ),
                                })
                              }
                              onRemove={() =>
                                change({
                                  ...definition,
                                  actions: definition.actions.filter(
                                    (_, i) => i !== index,
                                  ),
                                })
                              }
                            />
                          ))}
                          <Stack
                            direction="row"
                            spacing={1}
                            useFlexGap
                            flexWrap="wrap"
                          >
                            <Button
                              variant="outlined"
                              startIcon={<AddRounded />}
                              onClick={() => addAction()}
                            >
                              Añadir aviso
                            </Button>
                            <Button
                              disabled={
                                !definition.fields.some(
                                  (f) => f.name === "dia_cita",
                                )
                              }
                              onClick={() => addAction("appointment")}
                            >
                              Usar ejemplo de cita
                            </Button>
                            <Button
                              disabled={
                                !definition.fields.some(
                                  (f) => f.name === "tramite_municipal",
                                )
                              }
                              onClick={() => addAction("procedures")}
                            >
                              Usar ejemplo de trámites
                            </Button>
                          </Stack>
                        </Stack>
                      </Box>
                      <Paper variant="outlined" className="mobile-save-bar">
                        <Box className="mobile-save-status">
                          <Typography sx={{ fontWeight: 500 }}>
                            {saving
                              ? "Guardando…"
                              : dirty
                                ? "Tienes cambios sin guardar"
                                : notice || "Todo listo para continuar"}
                          </Typography>
                          <Typography variant="caption">
                            Los borradores abiertos en Android conservan su
                            versión.
                          </Typography>
                        </Box>
                        <Box className="mobile-save-actions">
                          <Button
                            startIcon={<SaveOutlined />}
                            variant="outlined"
                            onClick={() => save(false)}
                          >
                            Guardar borrador
                          </Button>
                          <Button
                            variant="contained"
                            startIcon={<PublishRounded />}
                            onClick={() => setPublish(true)}
                          >
                            Revisar y publicar
                          </Button>
                        </Box>
                      </Paper>
                    </Stack>
                  </Box>
                )
              )}
            </>
          )}
          <Dialog
            open={publish}
            onClose={() => setPublish(false)}
            fullWidth
            maxWidth="sm"
          >
            <DialogTitle>Publicar versión del formulario</DialogTitle>
            <DialogContent>
              <Stack spacing={2}>
                <Typography>{definition?.name}</Typography>
                <Typography>
                  {definition?.fields.length} campos ·{" "}
                  {definition?.photos.length} tipos de foto ·{" "}
                  {definition?.actions.length} acciones de WhatsApp
                </Typography>
                <Alert severity="info">
                  El servidor comprobará condiciones y variables. Las nuevas
                  descargas usarán esta versión. Los borradores existentes
                  conservan su copia. Publicar no envía mensajes.
                </Alert>
                {definition?.actions.map((a) => (
                  <Paper key={a.id} variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="subtitle1">{a.label}</Typography>
                    <Typography
                      sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                    >
                      {a.message}
                    </Typography>
                  </Paper>
                ))}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setPublish(false)}>Volver</Button>
              <Button onClick={() => save(true)} variant="contained">
                Publicar versión
              </Button>
            </DialogActions>
          </Dialog>
          <Dialog
            open={publishedResult !== null}
            onClose={() => setPublishedResult(null)}
            fullWidth
            maxWidth="sm"
            aria-labelledby="mobile-form-published-title"
          >
            <DialogTitle id="mobile-form-published-title">
              <Stack direction="row" spacing={1} alignItems="center">
                <CheckCircleRounded color="success" fontSize="large" />
                <span>Formulario publicado correctamente</span>
              </Stack>
            </DialogTitle>
            <DialogContent>
              <Stack spacing={2}>
                <Typography variant="h6">{publishedResult?.name}</Typography>
                <Alert severity="success" variant="outlined">
                  Los cambios se guardaron y la versión {publishedResult?.version}
                  {" "}ya está publicada.
                </Alert>
                <Typography>
                  En la app móvil, ve a Inicio → Actualizar cuentas para descargar los cambios.
                  Las gestiones que ya estaban abiertas conservan su versión anterior.
                </Typography>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button
                autoFocus
                variant="contained"
                onClick={() => setPublishedResult(null)}
              >
                Entendido
              </Button>
            </DialogActions>
          </Dialog>
          <Snackbar
            open={savedNoticeOpen}
            autoHideDuration={8000}
            anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
            onClose={(_, reason) => {
              if (reason !== "clickaway") {
                setSavedNoticeOpen(false);
              }
            }}
          >
            <Alert
              severity="success"
              variant="filled"
              onClose={() => setSavedNoticeOpen(false)}
              sx={{ width: "100%" }}
            >
              {notice}
            </Alert>
          </Snackbar>
        </Stack>
      </Box>
    </ThemeProvider>
  );
}
