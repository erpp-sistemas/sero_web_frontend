import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  FormControlLabel,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import { validateMobileForm } from "../../api/mobileForms";
import { legacyCatalogTriggers } from "./catalogFields";
import { getMobileCatalog } from "../../api/mobileCatalogs";
import {
  previewActions,
  previewAnswerProblem,
  previewTools,
  previewVisibleFields,
  isReviewReport,
} from "./playgroundModel";

const sampleItems = [1, 2, 3].map((id) => ({
  id: String(id),
  label: `Elemento de ejemplo ${id}`,
}));

export default function FormPlayground({
  definition,
  processId,
  active,
  onEditIssue,
  hasPendingRules = false,
  checkDefinition = validateMobileForm,
}) {
  const [answers, setAnswers] = useState({});
  const [photos, setPhotos] = useState({});
  const [checkedAnswers, setCheckedAnswers] = useState(false);
  const [revision, setRevision] = useState(0);
  const [validation, setValidation] = useState({});
  const [catalogData, setCatalogData] = useState({});
  const [catalogRevision, setCatalogRevision] = useState(0);
  const catalogKey = JSON.stringify(
    [
      ...new Set(
        definition.fields
          .filter((f) => f.control === "catalog" && f.catalog === "custom")
          .map((f) => f.catalogId),
      ),
    ].slice(0, 20),
  );
  useEffect(() => {
    if (!active) return undefined;
    if (hasPendingRules) {
      setValidation({ definition, pendingRules: true });
      return undefined;
    }
    const controller = new AbortController();
    setValidation({ definition, loading: true });
    const timer = setTimeout(() => {
      checkDefinition(processId, definition, controller.signal)
        .then(({ data }) => {
          if (!isReviewReport(data)) throw Error("invalid-review-report");
          if (!controller.signal.aborted)
            setValidation({ definition, report: data });
        })
        .catch((error) => {
          if (!controller.signal.aborted)
            setValidation({
              definition,
              error:
                error.response?.status === 403
                  ? "No tienes permiso para comprobar este formulario."
                  : error.response?.status === 401
                    ? "Vuelve a iniciar sesión para comprobar la configuración."
                    : error.response?.status === 404
                      ? "La comprobación no está disponible. Verifica que el backend esté actualizado y que el proceso siga activo."
                      : "No pudimos comprobar la configuración. Revisa tu conexión y vuelve a intentarlo; tus cambios se conservan.",
            });
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    definition,
    processId,
    active,
    revision,
    checkDefinition,
    hasPendingRules,
  ]);
  useEffect(() => {
    if (!active) return undefined;
    const controller = new AbortController();
    const ids = JSON.parse(catalogKey);
    setCatalogData({});
    Promise.all(
      ids.map(async (id) => {
        try {
          const { data } = await getMobileCatalog(id, controller.signal);
          const catalog = data.definition;
          return [
            id,
            {
              name: catalog.name,
              items: catalog.items
                .filter((item) => item.active)
                .map((item) => ({
                  id: String(item.id),
                  label: String(item.values[catalog.labelKey] ?? item.id),
                })),
            },
          ];
        } catch {
          return [
            id,
            {
              error:
                "No se pudo consultar este catálogo. Revisa tu acceso o vuelve a intentarlo.",
            },
          ];
        }
      }),
    ).then((entries) => {
      if (!controller.signal.aborted)
        setCatalogData(Object.fromEntries(entries));
    });
    return () => controller.abort();
  }, [active, catalogKey, catalogRevision]);

  const visible = useMemo(
    () => previewVisibleFields(definition, answers),
    [definition, answers],
  );
  const hidden = definition.fields.filter((f) => !visible.includes(f));
  const visibleNames = new Set(visible.map((f) => f.name));
  const actions = previewActions(definition, answers);
  const current = validation.definition === definition;
  const report = current ? validation.report : null;
  const problems = visible
    .map((field) => ({
      field,
      message: previewAnswerProblem(field, answers[field.name]),
    }))
    .filter((p) => p.message);
  const missingPhotos = definition.photos.filter(
    (photo) => photo.required && !photos[photo.name],
  );
  const tools = previewTools.filter(([key]) => definition.capabilities[key]);
  const legacyTriggers = legacyCatalogTriggers(definition);
  const visibleLegacy = legacyTriggers.filter(
    ({ field }) =>
      visibleNames.has(field.name) &&
      [answers[field.name]]
        .flat()
        .some((answer) => ["Si", "Sí"].includes(answer)),
  );
  function updateAnswer(field, value) {
    // Una respuesta guardada en un campo que se ocultó no puede reactivar descendientes ni avisos.
    setAnswers((old) => ({ ...old, [field.name]: value }));
  }
  function reset() {
    setAnswers({});
    setPhotos({});
    setCheckedAnswers(false);
  }

  return (
    <Stack spacing={2} className="form-playground">
      <Box className="form-playground-heading">
        <Box>
          <Typography variant="overline">ESPACIO DE PRUEBA</Typography>
          <Typography component="h2" variant="h5">
            Prueba el recorrido antes de publicarlo
          </Typography>
          <Typography color="text.secondary">
            Responde como lo haría el gestor. Las preguntas se muestran según
            tus respuestas.
          </Typography>
        </Box>
        <Button startIcon={<RestartAltRounded />} onClick={reset}>
          Reiniciar prueba
        </Button>
      </Box>
      <Alert severity="info">
        Usa datos ficticios. Las respuestas sólo viven en esta pantalla: no
        generan gestiones, fotos, firmas, citas ni mensajes. Se prueba la
        definición que estás editando, incluidos los cambios sin guardar.
      </Alert>
      {hasPendingRules && (
        <Alert severity="warning">
          Hay reglas avanzadas sin aplicar. Aplica esas reglas en sus campos
          para probar la versión completa; este recorrido muestra la última
          configuración aplicada.
        </Alert>
      )}
      {legacyTriggers.length > 0 && (
        <Alert severity="warning">
          Estás probando una versión heredada. En la app, responder Sí a{" "}
          {legacyTriggers.map(({ field }) => `«${field.label}»`).join(" o ")}{" "}
          también activa un catálogo automático. Usa Preparar relaciones
          explícitas en el editor para probar y publicar sólo las relaciones
          configuradas.
        </Alert>
      )}
      <Box className="form-playground-layout">
        <Paper variant="outlined" className="form-playground-capture">
          <Box className="form-playground-capture-heading">
            <Typography variant="overline">RECORRIDO DE CAPTURA</Typography>
            <Typography component="h3" variant="h6">
              {definition.name || "Formulario sin nombre"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Preguntas visibles: {visible.length} · Condicionadas sin mostrar:{" "}
              {hidden.length}
            </Typography>
          </Box>
          <Stack spacing={3} sx={{ p: { xs: 2, sm: 3 } }}>
            {!definition.fields.length && (
              <Alert severity="info">
                Agrega un campo en la sección Campos para comenzar la prueba.
              </Alert>
            )}
            {definition.fields.length > 0 && !visible.length && (
              <Alert severity="warning">
                No hay preguntas visibles. Revisa las dependencias y comprueba
                la configuración.
              </Alert>
            )}
            {visible.map((field, index) => {
              const problem = checkedAnswers
                ? previewAnswerProblem(field, answers[field.name])
                : null;
              const catalog = field.control === "catalog";
              const custom = catalog && field.catalog === "custom";
              const entry = custom ? catalogData[field.catalogId] : null;
              const items = catalog
                ? custom
                  ? (entry?.items ?? [])
                  : sampleItems
                : (field.options ?? []).map((option) => ({
                    id: option,
                    label: option,
                  }));
              const multiple = catalog
                ? field.multiple
                : field.multiple && field.control === "select";
              const selected = answers[field.name];
              const value = multiple
                ? Array.isArray(selected)
                  ? selected
                  : []
                : catalog
                  ? (selected?.[0] ?? "")
                  : typeof selected === "string"
                    ? selected
                    : "";
              return (
                <Box
                  key={`${field.id}:${index}`}
                  className="form-playground-question"
                >
                  <Box className="form-playground-question-label">
                    <Typography variant="caption" color="text.secondary">
                      {String(index + 1).padStart(2, "0")}
                    </Typography>
                    <Typography component="h4" variant="subtitle2">
                      {field.label}
                      {field.required ? " · Obligatorio" : ""}
                    </Typography>
                  </Box>
                  {custom && !entry ? (
                    <Skeleton height={64} />
                  ) : entry?.error ? (
                    <Alert
                      severity="warning"
                      action={
                        <Button
                          onClick={() => setCatalogRevision((v) => v + 1)}
                        >
                          Reintentar
                        </Button>
                      }
                    >
                      {entry.error}
                    </Alert>
                  ) : (
                    <TextField
                      fullWidth
                      size="small"
                      label={field.label}
                      required={field.required}
                      select={field.control === "select" || catalog}
                      SelectProps={
                        field.control === "select" || catalog
                          ? { multiple: Boolean(multiple), displayEmpty: false }
                          : undefined
                      }
                      type={
                        field.control === "input" ? field.inputType : "text"
                      }
                      InputLabelProps={
                        ["date", "time", "datetime-local"].includes(
                          field.inputType,
                        )
                          ? { shrink: true }
                          : undefined
                      }
                      multiline={field.control === "text-area"}
                      minRows={field.control === "text-area" ? 3 : undefined}
                      value={value}
                      error={Boolean(problem)}
                      helperText={problem || field.help || " "}
                      onChange={(event) => {
                        const next = event.target.value;
                        updateAnswer(
                          field,
                          catalog && !multiple ? (next ? [next] : []) : next,
                        );
                      }}
                    >
                      {(field.control === "select" || catalog) && (
                        <MenuItem value="" disabled={Boolean(multiple)}>
                          Sin respuesta
                        </MenuItem>
                      )}
                      {(field.control === "select" || catalog) &&
                        items.map((item, itemIndex) => (
                          <MenuItem
                            key={`${item.id}:${itemIndex}`}
                            value={item.id}
                          >
                            {multiple && (
                              <Checkbox
                                checked={(Array.isArray(selected)
                                  ? selected
                                  : []
                                ).includes(item.id)}
                                size="small"
                              />
                            )}
                            {item.label}
                          </MenuItem>
                        ))}
                    </TextField>
                  )}
                  {catalog && (
                    <Typography variant="caption" color="text.secondary">
                      {custom
                        ? `${entry?.name ?? "Catálogo vinculado"} · elementos activos actuales`
                        : "Selector municipal · elementos ficticios para probar la selección"}
                      .{" "}
                      {field.multiple
                        ? `De ${Math.max(field.required ? 1 : 0, field.minSelections ?? 0)} a ${field.maxSelections ?? 200} selecciones.`
                        : "Una selección."}
                    </Typography>
                  )}
                  <Button
                    size="small"
                    onClick={() =>
                      onEditIssue({
                        section: "fields",
                        index: definition.fields.indexOf(field),
                        fieldId: field.id,
                      })
                    }
                  >
                    Editar esta pregunta
                  </Button>
                </Box>
              );
            })}
            {visibleLegacy.map(({ field, kind, label }) => (
              <Alert key={kind} severity="warning">
                Al responder Sí a «{field.label}», la versión actual de la app
                también muestra el selector de {label} por compatibilidad
                heredada. Este selector no es un campo relacionado
                explícitamente; prepara la nueva versión para retirarlo.
              </Alert>
            ))}
            <Divider />
            <Box>
              <Typography component="h3" variant="subtitle1">
                Fotografías previstas
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Marca una evidencia de ejemplo; no se toma ni se carga ninguna
                foto.
              </Typography>
              {!definition.photos.length && (
                <Typography variant="body2">
                  No hay fotografías configuradas.
                </Typography>
              )}
              {definition.photos.map((photo, index) => (
                <FormControlLabel
                  key={`${photo.name}:${index}`}
                  control={
                    <Checkbox
                      checked={Boolean(photos[photo.name])}
                      onChange={(event) =>
                        setPhotos((old) => ({
                          ...old,
                          [photo.name]: event.target.checked,
                        }))
                      }
                    />
                  }
                  label={`${photo.name}${photo.required ? " · Obligatoria" : " · Opcional"}`}
                />
              ))}
            </Box>
            <Box>
              <Typography component="h3" variant="subtitle1">
                Herramientas habilitadas
              </Typography>
              <Stack
                direction="row"
                flexWrap="wrap"
                useFlexGap
                spacing={1}
                sx={{ my: 1 }}
              >
                {tools.map(([key, name]) => (
                  <Chip key={key} label={name} size="small" />
                ))}
              </Stack>
              {!tools.length && (
                <Typography variant="body2">
                  No hay herramientas opcionales habilitadas.
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                Se muestra su configuración. GPS, firma, sello, domicilio y
                servicios municipales se comprueban en la app; no se ejecutan
                aquí.
              </Typography>
            </Box>
            <Button
              variant="outlined"
              startIcon={<FactCheckOutlined />}
              onClick={() => setCheckedAnswers(true)}
            >
              Comprobar este recorrido
            </Button>
            {checkedAnswers && (
              <Alert
                severity={
                  problems.length || missingPhotos.length
                    ? "warning"
                    : "success"
                }
              >
                {problems.length || missingPhotos.length
                  ? `Respuestas por revisar: ${problems.length} · Fotografías obligatorias sin marcar: ${missingPhotos.length}.`
                  : "Las respuestas visibles y fotografías de ejemplo están completas. Revisa también la configuración del formulario."}
              </Alert>
            )}
          </Stack>
        </Paper>
        <Stack spacing={2} className="form-playground-review">
          <Paper
            variant="outlined"
            className="form-playground-review-card"
            aria-live="polite"
          >
            <Typography variant="overline">
              REVISIÓN DE CONFIGURACIÓN
            </Typography>
            <Typography component="h3" variant="h6">
              Qué necesita atención
            </Typography>
            {!hasPendingRules && (!current || validation.loading) && (
              <>
                <Skeleton height={36} />
                <Typography variant="body2">
                  Comprobando campos, condiciones, variables y catálogos…
                </Typography>
              </>
            )}
            {current && validation.error && (
              <Alert severity="warning">{validation.error}</Alert>
            )}
            {report && !hasPendingRules && (
              <>
                <Alert
                  severity={report.valid ? "success" : "error"}
                  sx={{ my: 2 }}
                >
                  {report.valid
                    ? "La configuración cumple las reglas de guardado."
                    : `${report.issueCount} ${report.issueCount === 1 ? "problema impide" : "problemas impiden"} guardar o publicar.`}
                </Alert>
                {report.issues.map((issue, index) => (
                  <Box
                    key={`${issue.code}:${index}`}
                    className="form-playground-issue"
                  >
                    <Typography variant="body2">{issue.message}</Typography>
                    <Button size="small" onClick={() => onEditIssue(issue)}>
                      {issue.section === "fields"
                        ? "Revisar campo"
                        : issue.section === "actions"
                          ? "Revisar aviso"
                          : issue.section === "photos"
                            ? "Revisar fotografías"
                            : "Revisar configuración"}
                    </Button>
                  </Box>
                ))}
                {report.truncated && (
                  <Typography variant="body2">
                    Se muestran los primeros 100 hallazgos. Corrige y vuelve a
                    comprobar.
                  </Typography>
                )}
                <Typography variant="caption" color="text.secondary">
                  Última comprobación:{" "}
                  {new Date(report.checkedAt).toLocaleTimeString("es-MX")}
                  <br />
                  Guardar y publicar vuelven a validar la versión actual.
                </Typography>
              </>
            )}
            <Button
              sx={{ mt: 2 }}
              variant="outlined"
              disabled={hasPendingRules || (current && validation.loading)}
              onClick={() => setRevision((v) => v + 1)}
            >
              Volver a comprobar
            </Button>
          </Paper>
          <Paper variant="outlined" className="form-playground-review-card">
            <Typography component="h3" variant="h6">
              Campos que aún no aparecen
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Cambian con tus respuestas. Que estén ocultos no significa que
              tengan un error.
            </Typography>
            {!hidden.length && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Todas las preguntas están visibles.
              </Typography>
            )}
            <Stack spacing={1} sx={{ mt: 2 }}>
              {hidden.map((field, index) => (
                <Typography key={`${field.id}:${index}`} variant="body2">
                  {field.label}
                </Typography>
              ))}
            </Stack>
          </Paper>
        </Stack>
      </Box>
      {actions.length > 0 && (
        <Paper variant="outlined" className="form-playground-review-card">
          <Typography component="h3" variant="h6">
            Cómo quedarían los avisos
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Sólo texto de prueba. Las citas y trámites usan datos de ejemplo; no
            se hacen solicitudes ni envíos.
          </Typography>
          {actions.map((action, index) => (
            <Box
              key={`${action.id}:${index}`}
              className="form-playground-message"
            >
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                <Typography variant="subtitle2">{action.label}</Typography>
                <Chip
                  size="small"
                  label={
                    action.available
                      ? "Condiciones cumplidas"
                      : "Condicionado a otras respuestas"
                  }
                />
              </Stack>
              <Typography variant="body2" sx={{ mt: 1 }}>
                Destinatario:{" "}
                {visibleNames.has(action.recipient)
                  ? answers[action.recipient] || "Sin teléfono de prueba"
                  : "Campo oculto"}
              </Typography>
              <Typography
                component="p"
                sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", mt: 1 }}
              >
                {action.message}
              </Typography>
            </Box>
          ))}
        </Paper>
      )}
    </Stack>
  );
}
FormPlayground.propTypes = {
  definition: PropTypes.object.isRequired,
  processId: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
    .isRequired,
  active: PropTypes.bool.isRequired,
  hasPendingRules: PropTypes.bool,
  onEditIssue: PropTypes.func.isRequired,
  checkDefinition: PropTypes.func,
};
