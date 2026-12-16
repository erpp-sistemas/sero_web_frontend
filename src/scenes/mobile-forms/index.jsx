import FormPlayground from "./FormPlayground";
import ScienceOutlined from "@mui/icons-material/ScienceOutlined";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  configureCatalogFields,
  legacyCatalogTriggers,
  removeFormField,
  conditionalTargets,
  setConditionalFields,
  addDependentCatalog,
} from "./catalogFields";
import { listMobileCatalogs } from "../../api/mobileCatalogs";
import { placeLabel } from "../mobile-catalogs/model";
import PropTypes from "prop-types";
import TemaModulosSero from "../../tema/TemaModulosSero";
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
import AvisoCambiosSinGuardar from "../usuarios/componentes/AvisoCambiosSinGuardar";
import useMisPermisos from "../../hooks/useMisPermisos";
import {
  listMobileProcesses,
  getMobileForm,
  saveMobileForm,
} from "../../api/mobileForms";

const requiredPermission = "formularios.publish.global";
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
  ...form.fields.filter((f) => f.control !== "catalog").map((f) => f.name),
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

const FieldEditor = memo(function FieldEditor({
  field,
  onEdit,
  onRemove,
  onMove,
  onPendingChange,
  onRulesPending,
  focusRequest,
  onConditions,
  onAddCatalog,
  fields,
  index,
  catalogs,
  places,
}) {
  const [expanded, setExpanded] = useState(index === 0);
  const onChange = (next) => onEdit(field.id, next);
  const [advanced, setAdvanced] = useState(false);
  const [rules, setRules] = useState(
    JSON.stringify(
      { parentIds: field.parentIds, conditions: field.conditions },
      null,
      2,
    ),
  );
  const [ruleError, setRuleError] = useState(false);
  const heading = useRef(null);
  useEffect(() => {
    if (focusRequest?.index !== index) return undefined;
    setExpanded(true);
    const frame = requestAnimationFrame(() => {
      heading.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      heading.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusRequest, index]);
  return (
    <Accordion
      expanded={expanded}
      onChange={(_, value) => setExpanded(value)}
      disableGutters
      className="mobile-field-card"
    >
      <AccordionSummary
        ref={heading}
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
              {field.control === "catalog"
                ? "Selector de catálogo"
                : field.control === "select"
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
        {expanded && (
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
                      onClick={() => onMove(field.id, -1)}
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
                      onClick={() => onMove(field.id, 1)}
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
                  onClick={() => onRemove(field.id)}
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
                onChange={(e) => {
                  const plain = { ...field };
                  delete plain.catalog;
                  delete plain.catalogId;
                  delete plain.minSelections;
                  delete plain.maxSelections;
                  onChange(
                    e.target.value === "catalog"
                      ? {
                          ...field,
                          control: "catalog",
                          catalog: "custom",
                          catalogId: undefined,
                          inputType: "text",
                          options: [],
                          conditions: {},
                          multiple: true,
                          minSelections: 0,
                          maxSelections: 200,
                        }
                      : { ...plain, control: e.target.value },
                  );
                }}
                fullWidth
              >
                <MenuItem value="input">Entrada</MenuItem>
                <MenuItem value="select">Lista de opciones</MenuItem>
                <MenuItem value="text-area">Texto largo</MenuItem>
                <MenuItem value="catalog">Selector de catálogo</MenuItem>
              </TextField>
              <TextField
                select
                label="Tipo de dato"
                disabled={field.control === "catalog"}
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
            <TextField
              label="Texto de ayuda"
              value={field.help || ""}
              onChange={(e) => onChange({ ...field, help: e.target.value })}
              multiline
            />
            {field.control === "catalog" && (
              <Stack spacing={2}>
                {field.catalog !== "custom" && (
                  <Alert severity="warning">
                    Este campo conserva una fuente anterior para mantener su
                    funcionamiento. Elige un catálogo creado en la web para
                    sustituirla en esta versión; revisa también sus avisos de
                    WhatsApp antes de publicar.
                  </Alert>
                )}
                <TextField
                  select
                  label="Catálogo"
                  value={
                    field.catalog === "custom" ? field.catalogId || "" : ""
                  }
                  helperText="Las opciones se administran en Catálogos de formularios."
                  onChange={(e) =>
                    onChange({
                      ...field,
                      catalog: "custom",
                      catalogId: Number(e.target.value),
                    })
                  }
                >
                  <MenuItem value="" disabled>
                    Selecciona un catálogo creado en la web
                  </MenuItem>
                  {catalogs
                    .filter((c) => c.active || c.id === field.catalogId)
                    .map((c) => (
                      <MenuItem key={c.id} value={c.id} disabled={!c.active}>
                        {c.name}
                        {!c.active ? " · Inactivo" : ""} ·{" "}
                        {placeLabel(places, c.placeId)}
                      </MenuItem>
                    ))}
                </TextField>
                <FormControlLabel
                  label="Permitir varias selecciones"
                  control={
                    <Checkbox
                      checked={field.multiple}
                      onChange={(e) =>
                        onChange({
                          ...field,
                          multiple: e.target.checked,
                          minSelections: Math.min(
                            field.minSelections || 0,
                            e.target.checked ? 200 : 1,
                          ),
                          maxSelections: e.target.checked ? 200 : 1,
                        })
                      }
                    />
                  }
                />
                <TextField
                  type="number"
                  label="Mínimo al seleccionar"
                  value={field.minSelections ?? 0}
                  inputProps={{ min: 0, max: field.multiple ? 200 : 1 }}
                  helperText="Si es opcional, puede quedar vacío. Si es obligatorio, exige al menos uno."
                  onChange={(e) =>
                    onChange({
                      ...field,
                      minSelections: Number(e.target.value),
                    })
                  }
                />
                <TextField
                  type="number"
                  label="Máximo de selecciones"
                  value={field.maxSelections ?? 200}
                  disabled={!field.multiple}
                  inputProps={{ min: 1, max: 200 }}
                  onChange={(e) =>
                    onChange({
                      ...field,
                      maxSelections: Number(e.target.value),
                    })
                  }
                />
                <Alert severity="info">
                  Puedes mostrar este catálogo directamente o activarlo según la
                  respuesta de otra pregunta. Las selecciones conservan una
                  copia de su información en la gestión.
                </Alert>
              </Stack>
            )}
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
                  SelectProps={{
                    multiple: true,
                    renderValue: (selected) =>
                      selected
                        .map(
                          (name) =>
                            fields.find((f) => f.name === name)?.label || name,
                        )
                        .join(", "),
                  }}
                  value={field.conditions[value] || []}
                  helperText="Selecciona todos los campos que debe mostrar esta respuesta. Puedes combinar preguntas y catálogos."
                  onChange={(e) =>
                    onConditions(field.id, value, e.target.value)
                  }
                >
                  {conditionalTargets(fields, field.id).map((f) => (
                    <MenuItem key={f.id} value={f.name}>
                      <Checkbox
                        size="small"
                        checked={(field.conditions[value] || []).includes(
                          f.name,
                        )}
                        tabIndex={-1}
                        disableRipple
                      />
                      {f.label}
                      {f.control === "catalog" ? " · Catálogo" : ""}
                    </MenuItem>
                  ))}
                </TextField>
              ))}
            {field.control === "select" && (
              <Alert
                severity="info"
                action={
                  <Button onClick={() => onAddCatalog(field.id)}>
                    Agregar selector de catálogo
                  </Button>
                }
              >
                Conserva esta pregunta como lista de opciones. Una misma
                respuesta puede mostrar Contacto, un catálogo y otros campos a
                la vez.
              </Alert>
            )}
            <Button
              onClick={() => {
                setRules(
                  JSON.stringify(
                    {
                      parentIds: field.parentIds,
                      conditions: field.conditions,
                    },
                    null,
                    2,
                  ),
                );
                onRulesPending(field.id, false);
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
                  onChange={(e) => {
                    setRules(e.target.value);
                    onRulesPending(field.id, true);
                    onPendingChange();
                  }}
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
                      onRulesPending(field.id, false);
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
        )}
      </AccordionDetails>
    </Accordion>
  );
});
FieldEditor.propTypes = {
  onPendingChange: PropTypes.func.isRequired,
  onRulesPending: PropTypes.func.isRequired,
  focusRequest: PropTypes.object,
  onConditions: PropTypes.func.isRequired,
  onAddCatalog: PropTypes.func.isRequired,
  catalogs: PropTypes.array.isRequired,
  places: PropTypes.array.isRequired,
  index: PropTypes.number.isRequired,
  field: PropTypes.object.isRequired,
  onEdit: PropTypes.func.isRequired,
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
        {[
          "appointment",
          ...(action.requires.includes("procedures") ||
          form.fields.some((f) => f.catalog === "procedures")
            ? ["procedures"]
            : []),
        ].map((kind) => (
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
  const [catalogs, setCatalogs] = useState([]);
  const [places, setPlaces] = useState([]);
  const [catalogError, setCatalogError] = useState("");
  const [section, setSection] = useState(0);
  const [focusRequest, setFocusRequest] = useState(null);
  const [toolsExpanded, setToolsExpanded] = useState(true);
  const [pendingRules, setPendingRules] = useState([]);
  const onRulesPending = useCallback(
    (id, pending) =>
      setPendingRules((old) =>
        pending
          ? [...new Set([...old, id])]
          : old.filter((value) => value !== id),
      ),
    [],
  );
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
  const [cancelOpen, setCancelOpen] = useState(false);
  const [catalogLink, setCatalogLink] = useState(null);
  const [editorEpoch, setEditorEpoch] = useState(0);
  const baseline = useRef(null);
  const generation = useRef(0);
  const allowed = access.tiene(requiredPermission);
  const hasPendingRules = pendingRules.some((id) =>
    definition?.fields.some((field) => field.id === id),
  );
  function openPlayground() {
    setSection(3);
    requestAnimationFrame(() =>
      document
        .getElementById("mobile-panel-3")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }
  function editReviewIssue(issue) {
    if (issue.section === "fields" && Number.isInteger(issue.index)) {
      setSection(0);
      setFocusRequest({ index: issue.index, token: Date.now() });
      return;
    }
    const target =
      issue.section === "actions" ? 2 : issue.section === "photos" ? 1 : 0;
    setSection(target);
    if (issue.section === "tools") setToolsExpanded(true);
    requestAnimationFrame(() => {
      document
        .getElementById(
          issue.section === "tools" ? "mobile-tools" : `mobile-panel-${target}`,
        )
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
  async function refreshCatalogs() {
    try {
      const { data } = await listMobileCatalogs();
      setCatalogs(data.catalogs);
      setPlaces(data.places ?? []);
      setCatalogError(
        data.truncated ? "Se muestran los primeros 500 catálogos." : "",
      );
    } catch {
      setCatalogError(
        "No pudimos consultar los catálogos administrados. Reintenta actualizar la lista.",
      );
    }
  }
  useEffect(() => {
    if (!allowed) return undefined;
    const controller = new AbortController();
    listMobileCatalogs(controller.signal)
      .then(({ data }) => {
        setCatalogs(data.catalogs);
        setPlaces(data.places ?? []);
      })
      .catch((e) => {
        if (e.code !== "ERR_CANCELED")
          setCatalogError(
            "Los catálogos administrados aún no están disponibles.",
          );
      });
    return () => controller.abort();
  }, [allowed]);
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

  const markDirty = useCallback(() => {
    setDirty(true);
    setNotice("");
    setSavedNoticeOpen(false);
  }, []);
  const change = useCallback(
    (next) => {
      setDefinition((previous) => {
        const value = typeof next === "function" ? next(previous) : next;
        return configureCatalogFields(value);
      });
      markDirty();
    },
    [markDirty],
  );
  const editField = useCallback(
    (id, next) =>
      change((current) => ({
        ...current,
        fields: current.fields.map((f) => (f.id === id ? next : f)),
      })),
    [change],
  );
  const editConditions = useCallback(
    (id, response, names) =>
      change((current) => setConditionalFields(current, id, response, names)),
    [change],
  );
  const openCatalogLink = useCallback(
    (parentId) => setCatalogLink({ parentId, response: "", catalogId: "" }),
    [],
  );
  const catalogParent = definition?.fields.find(
    (f) => f.id === catalogLink?.parentId,
  );
  const linkResponse =
    catalogLink?.response ||
    catalogParent?.options.find((value) => ["Si", "Sí"].includes(value)) ||
    catalogParent?.options[0] ||
    "";
  function applyCatalogLink() {
    const catalog = catalogs.find(
      (c) => c.id === Number(catalogLink.catalogId) && c.active,
    );
    if (!catalog || !catalogParent || !linkResponse) return;
    change((current) =>
      addDependentCatalog(current, catalogParent.id, linkResponse, catalog),
    );
    setCatalogLink(null);
    setNotice(
      `Selector de «${catalog.name}» agregado para la respuesta «${linkResponse}». Los demás campos dependientes se conservaron. Guarda el borrador cuando termines.`,
    );
  }
  const removeField = useCallback(
    (id) => {
      onRulesPending(id, false);
      change((current) => removeFormField(current, id));
    },
    [change, onRulesPending],
  );
  const moveField = useCallback(
    (id, offset) =>
      change((current) => {
        const index = current.fields.findIndex((f) => f.id === id);
        const target = index + offset;
        if (index < 0 || target < 0 || target >= current.fields.length)
          return current;
        const fields = [...current.fields];
        [fields[index], fields[target]] = [fields[target], fields[index]];
        return {
          ...current,
          fields: fields.map((f, order) => ({ ...f, order })),
        };
      }),
    [change],
  );
  // Sólo estos metadatos afectan los vínculos entre campos. Al escribir una respuesta,
  // ayuda u opciones no se vuelven a dibujar los otros editores.
  const fieldLinksKey = JSON.stringify(
    definition?.fields.map(({ id, name, label, control, parentIds }) => ({
      id,
      name,
      label,
      control,
      parentIds,
    })) ?? [],
  );
  const fieldLinks = useMemo(() => JSON.parse(fieldLinksKey), [fieldLinksKey]);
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
        setPendingRules([]);
        setFocusRequest(null);
        setVersion(data.version);
        baseline.current = structuredClone(data.definition);
        setEditorEpoch((value) => value + 1);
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
    if (hasPendingRules) {
      setError(
        "Hay reglas avanzadas sin aplicar. Aplícalas en sus campos antes de comprobar, guardar o publicar.",
      );
      setPublish(false);
      setSection(0);
      return;
    }
    const preparedDefinition = configureCatalogFields(definition);
    if (preparedDefinition !== definition) {
      setDefinition(preparedDefinition);
      markDirty();
    }
    setSaving(true);
    setError("");
    setNotice("");
    setSavedNoticeOpen(false);
    setPublish(false);
    try {
      const { data } = await saveMobileForm(
        processId,
        preparedDefinition,
        version,
        shouldPublish,
      );
      setVersion(data.version);
      setDefinition(preparedDefinition);
      baseline.current = structuredClone(preparedDefinition);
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
      if (e.response?.data?.issues?.length) setSection(3);
      setError(
        e.response?.data?.message ||
          "No pudimos guardar. Tus cambios siguen en pantalla.",
      );
    } finally {
      setSaving(false);
    }
  }
  function discardChanges() {
    setDefinition(structuredClone(baseline.current));
    setPendingRules([]);
    setFocusRequest(null);
    setDirty(false);
    setEditorEpoch((value) => value + 1);
    setPublish(false);
    setCancelOpen(false);
    setPublishedResult(null);
    setSavedNoticeOpen(false);
    setError("");
    setNotice(
      "Cambios sin guardar descartados. Se conserva la última versión cargada o guardada.",
    );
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
    if (kind === "procedures") {
      const selector = definition.fields.find(
        (f) => f.control === "catalog" && f.catalog === "procedures",
      );
      Object.assign(next, {
        id: `tramites_${Date.now()}`,
        label: "Enviar trámites por WhatsApp",
        anchor: selector?.name || "tramite_municipal",
        conditions: selector
          ? []
          : [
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
    }
    change({ ...definition, actions: [...definition.actions, next] });
  }
  return (
    <TemaModulosSero>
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
                        <Button
                          startIcon={<ScienceOutlined />}
                          variant="outlined"
                          onClick={openPlayground}
                          sx={{ ml: "auto" }}
                        >
                          Probar formulario
                        </Button>
                      </Stack>
                      {legacyCatalogTriggers(definition).length > 0 && (
                        <Alert
                          severity="warning"
                          action={
                            <Button
                              onClick={() =>
                                change(configureCatalogFields(definition))
                              }
                            >
                              Preparar relaciones explícitas
                            </Button>
                          }
                        >
                          Esta versión heredada abre selectores de trámites o
                          reportes al responder Sí, aunque no estén en las
                          condiciones. Las nuevas versiones usarán sólo los
                          campos y relaciones configurados. Prepara y prueba esa
                          versión antes de publicarla. Los borradores anteriores
                          conservan su funcionamiento.
                        </Alert>
                      )}
                      <TextField
                        label="Nombre del formulario"
                        value={definition.name}
                        onChange={(e) =>
                          change({ ...definition, name: e.target.value })
                        }
                      />
                      {(definition.engineVersion ?? 1) >= 2 && (
                        <Alert severity="info">
                          Sólo aparecen los catálogos que agregues y relaciones
                          expresamente; una pregunta Sí/No no los activa por su
                          nombre. Este formulario requiere la app con soporte de
                          catálogos configurables. Las versiones anteriores
                          conservarán sus datos y deberán actualizarse para
                          descargarlo.
                        </Alert>
                      )}
                      <Accordion
                        id="mobile-tools"
                        expanded={toolsExpanded}
                        onChange={(_, expanded) => setToolsExpanded(expanded)}
                      >
                        <AccordionSummary expandIcon={<ExpandMoreRounded />}>
                          <Typography component="h2" variant="h6">
                            Herramientas del formulario
                          </Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                          <Stack spacing={1}>
                            <Typography variant="body2" color="text.secondary">
                              Activa sólo las opciones necesarias para este
                              proceso. Habilitarlas no las hace obligatorias.
                              Las nuevas descargas recibirán los cambios después
                              de publicar; los borradores existentes conservan
                              su versión.
                            </Typography>
                            {[
                              [
                                "addressUpdate",
                                "Registrar actualización de domicilio",
                              ],
                              [
                                "addressVerification",
                                "Marcar domicilio verificado",
                              ],
                              [
                                "taskChange",
                                "Cambiar tarea (sólo Ejecución Fiscal)",
                              ],
                              ["seal", "Registrar colocación de sello"],
                              ["signature", "Firma de consentimiento dibujada"],
                            ].map(([key, label]) => (
                              <FormControlLabel
                                key={key}
                                label={label}
                                control={
                                  <Checkbox
                                    checked={Boolean(
                                      definition.capabilities[key],
                                    )}
                                    disabled={
                                      saving ||
                                      (key === "taskChange" &&
                                        definition.processId !== 6 &&
                                        !definition.capabilities.taskChange)
                                    }
                                    onChange={(event) =>
                                      change({
                                        ...definition,
                                        capabilities: {
                                          ...definition.capabilities,
                                          [key]: event.target.checked,
                                        },
                                      })
                                    }
                                  />
                                }
                              />
                            ))}
                            <Alert severity="info">
                              Las correcciones de domicilio se registran por
                              separado. Verificar el domicilio conserva la
                              ubicación de la gestión y su precisión; no cambia
                              la dirección ni las coordenadas originales de la
                              cuenta.
                            </Alert>
                            {definition.processId !== 6 &&
                              definition.capabilities.taskChange && (
                                <Alert severity="warning">
                                  Desactiva el cambio de tarea: sólo está
                                  disponible para Ejecución Fiscal.
                                </Alert>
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
                        <Tab
                          id="mobile-tab-3"
                          aria-controls="mobile-panel-3"
                          icon={<ScienceOutlined />}
                          iconPosition="start"
                          label="Probar"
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
                          <Stack direction="row" spacing={1}>
                            <Button
                              component="a"
                              href="/catalogos-formularios"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Administrar catálogos
                            </Button>
                            <Button disabled={saving} onClick={refreshCatalogs}>
                              Actualizar catálogos
                            </Button>
                          </Stack>
                          {catalogError && (
                            <Alert severity="warning">{catalogError}</Alert>
                          )}
                          {!definition.fields.length && (
                            <Alert severity="info">
                              Este formulario aún no tiene campos. Añade el
                              primero para comenzar.
                            </Alert>
                          )}
                          {definition.fields.map((field, index) => (
                            <FieldEditor
                              key={`${editorEpoch}:${field.id}`}
                              index={index}
                              field={field}
                              fields={fieldLinks}
                              catalogs={catalogs}
                              places={places}
                              onPendingChange={markDirty}
                              onRulesPending={onRulesPending}
                              focusRequest={focusRequest}
                              onConditions={editConditions}
                              onAddCatalog={openCatalogLink}
                              onEdit={editField}
                              onRemove={removeField}
                              onMove={moveField}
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
                            {definition.fields.some(
                              (f) =>
                                f.catalog === "procedures" ||
                                ((definition.engineVersion ?? 1) === 1 &&
                                  f.name === "tramite_municipal"),
                            ) && (
                              <>
                                {" "}
                                <Button
                                  disabled={
                                    !definition.fields.some(
                                      (f) =>
                                        f.name === "tramite_municipal" ||
                                        (f.control === "catalog" &&
                                          f.catalog === "procedures"),
                                    )
                                  }
                                  onClick={() => addAction("procedures")}
                                >
                                  Usar ejemplo de trámites
                                </Button>
                              </>
                            )}
                          </Stack>
                        </Stack>
                      </Box>
                      <Box
                        role="tabpanel"
                        id="mobile-panel-3"
                        aria-labelledby="mobile-tab-3"
                        hidden={section !== 3}
                      >
                        <FormPlayground
                          key={`${processId}:${editorEpoch}`}
                          definition={definition}
                          processId={processId}
                          active={section === 3}
                          hasPendingRules={hasPendingRules}
                          onEditIssue={editReviewIssue}
                        />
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
                            disabled={saving || !dirty}
                            onClick={() => setCancelOpen(true)}
                          >
                            Cancelar
                          </Button>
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
            open={cancelOpen}
            onClose={() => setCancelOpen(false)}
            maxWidth="sm"
            fullWidth
            aria-labelledby="discard-form-title"
          >
            <DialogTitle id="discard-form-title">
              ¿Descartar los cambios sin guardar?
            </DialogTitle>
            <DialogContent>
              Se restaurará la última versión cargada o guardada. No se
              eliminará el formulario ni se cambiará lo publicado.
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setCancelOpen(false)} autoFocus>
                Seguir editando
              </Button>
              <Button
                onClick={discardChanges}
                disabled={saving}
                variant="contained"
              >
                Descartar cambios
              </Button>
            </DialogActions>
          </Dialog>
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
                {legacyCatalogTriggers(definition ?? { fields: [] }).length >
                  0 && (
                  <Alert severity="warning">
                    Esta publicación retirará los selectores automáticos
                    heredados. Sólo aparecerán los catálogos que hayas agregado
                    y relacionado expresamente. Los borradores abiertos
                    conservan su versión anterior.
                  </Alert>
                )}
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
                  Los cambios se guardaron y la versión{" "}
                  {publishedResult?.version} ya está publicada.
                </Alert>
                <Typography>
                  En la app móvil, ve a Inicio → Actualizar cuentas para
                  descargar los cambios. Las gestiones que ya estaban abiertas
                  conservan su versión anterior.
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
      <Dialog
        open={Boolean(catalogLink)}
        onClose={() => setCatalogLink(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Mostrar un catálogo según la respuesta</DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ pt: 1 }}>
            <Typography>Pregunta: {catalogParent?.label}</Typography>
            <Alert severity="info">
              La pregunta conservará sus opciones y los campos que ya muestra.
              El catálogo se agregará como otro campo dependiente.
            </Alert>
            <TextField
              select
              label="Cuando se responda"
              value={linkResponse}
              onChange={(e) =>
                setCatalogLink({ ...catalogLink, response: e.target.value })
              }
            >
              {catalogParent?.options.filter(Boolean).map((option) => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Catálogo que se mostrará"
              value={catalogLink?.catalogId || ""}
              onChange={(e) =>
                setCatalogLink({
                  ...catalogLink,
                  catalogId: Number(e.target.value),
                })
              }
            >
              <MenuItem value="" disabled>
                Selecciona un catálogo activo
              </MenuItem>
              {catalogs
                .filter((c) => c.active)
                .map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name} · {placeLabel(places, c.placeId)}
                  </MenuItem>
                ))}
            </TextField>
            {!catalogs.some((c) => c.active) && (
              <Alert severity="warning">
                Crea un catálogo activo y pulsa Actualizar catálogos en el
                editor para poder elegirlo.
              </Alert>
            )}
            <Typography variant="body2" color="text.secondary">
              Después podrás configurar la etiqueta, obligatoriedad y cantidad
              de selecciones del nuevo campo.
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCatalogLink(null)}>Cancelar</Button>
          <Button
            variant="contained"
            disabled={!catalogLink?.catalogId || !linkResponse}
            onClick={applyCatalogLink}
          >
            Agregar selector dependiente
          </Button>
        </DialogActions>
      </Dialog>
    </TemaModulosSero>
  );
}
