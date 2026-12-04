import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import TemaSero from "../../tema/TemaSero";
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

function FieldEditor({ field, onChange, onRemove, onMove, fields }) {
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
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Typography sx={{ flex: 1 }} variant="subtitle1">
            {field.label}
          </Typography>
          <Button
            onClick={() => onMove(-1)}
            aria-label={`Subir ${field.label}`}
          >
            Subir
          </Button>
          <Button onClick={() => onMove(1)} aria-label={`Bajar ${field.label}`}>
            Bajar
          </Button>
          <Button color="error" onClick={onRemove}>
            Quitar campo
          </Button>
        </Stack>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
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
            onChange={(e) => onChange({ ...field, inputType: e.target.value })}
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
        </Stack>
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
          value={field.parentIds.length === 1 ? field.parentIds[0] : "advanced"}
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
          Para un campo dependiente, indica en el campo padre qué respuestas lo
          muestran.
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
                  conditions: { ...field.conditions, [value]: e.target.value },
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
    </Paper>
  );
}
FieldEditor.propTypes = {
  field: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onMove: PropTypes.func.isRequired,
  fields: PropTypes.array.isRequired,
};

function ActionEditor({ action, form, onChange, onRemove }) {
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="h6">{action.label}</Typography>
          <Button color="error" onClick={onRemove}>
            Quitar acción
          </Button>
        </Stack>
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
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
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
        </Stack>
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
  const [processId, setProcessId] = useState("");
  const [definition, setDefinition] = useState(null);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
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
          ? "Versión publicada. Las nuevas descargas usarán esta definición."
          : "Borrador guardado.",
      );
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
    <TemaSero>
      <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1100, mx: "auto" }}>
        <Stack spacing={3}>
          <AvisoCambiosSinGuardar activo={dirty} />
          <Typography variant="h4">Formularios de la app móvil</Typography>
          <Typography color="text.secondary">
            Define la captura y los avisos de WhatsApp por proceso. Publicar
            conserva las versiones que ya usan los borradores.
          </Typography>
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
              <TextField
                select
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
              {!processes.length && !loading && (
                <Alert severity="info">No hay procesos disponibles.</Alert>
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
                    sx={{ border: 0, p: 0, m: 0 }}
                  >
                    <Stack spacing={2}>
                      <Stack direction="row" spacing={1}>
                        <Chip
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
                      <Typography variant="h5">Campos de captura</Typography>
                      {definition.fields.map((field, index) => (
                        <FieldEditor
                          key={field.id}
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
                      <Divider />
                      <Typography variant="h5">
                        Fotografías requeridas
                      </Typography>
                      {definition.photos.map((photo, index) => (
                        <Stack direction="row" spacing={1} key={index}>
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
                                        ? { ...p, required: e.target.checked }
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
                        </Stack>
                      ))}
                      <Button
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
                      <Divider />
                      <Typography variant="h5">Acciones de WhatsApp</Typography>
                      <Alert severity="info">
                        Las credenciales y el número remitente se administran en
                        el servidor por plaza. Un aviso no impide finalizar la
                        gestión ni acredita entrega de un reporte al municipio.
                      </Alert>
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
                      <Stack direction="row" spacing={1} flexWrap="wrap">
                        <Button onClick={() => addAction()}>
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
                      <Stack direction="row" spacing={2}>
                        <Button variant="outlined" onClick={() => save(false)}>
                          Guardar borrador
                        </Button>
                        <Button
                          variant="contained"
                          onClick={() => setPublish(true)}
                        >
                          Revisar y publicar
                        </Button>
                      </Stack>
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
                    <Typography sx={{ whiteSpace: "pre-wrap" }}>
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
        </Stack>
      </Box>
    </TemaSero>
  );
}
