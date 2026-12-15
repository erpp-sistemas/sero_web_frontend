import { useEffect, useMemo, useRef, useState } from "react";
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
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  Tab,
  TextField,
  Typography,
} from "@mui/material";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import AddRounded from "@mui/icons-material/AddRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import ListAltRounded from "@mui/icons-material/ListAltRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import { seroTheme } from "../../tema/seroTheme";
import useMisPermisos from "../../hooks/useMisPermisos";
import AvisoCambiosSinGuardar from "../usuarios/componentes/AvisoCambiosSinGuardar";
import {
  getMobileCatalog,
  listMobileCatalogs,
  saveMobileCatalog,
} from "../../api/mobileCatalogs";
import {
  columnTypes,
  newCatalog,
  changeColumn,
  removeColumn,
  addColumn,
  itemErrors,
  placeLabel,
} from "./model";
import "../mobile-forms/mobileForms.css";

const theme = createTheme(seroTheme, {
  palette: {
    primary: { ...seroTheme.palette.secondary },
    success: { ...seroTheme.palette.secondary },
  },
});
const panel = { p: { xs: 2, md: 3 }, borderRadius: 2 };
export default function MobileCatalogs() {
  const access = useMisPermisos();
  const allowed = access.tiene("formularios.publish.global");
  const [catalogs, setCatalogs] = useState([]);
  const [places, setPlaces] = useState([]);
  const [selected, setSelected] = useState(null);
  const [definition, setDefinition] = useState(null);
  const [version, setVersion] = useState(0);
  const [references, setReferences] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savedResult, setSavedResult] = useState(null);
  const [confirm, setConfirm] = useState("");
  const [page, setPage] = useState(0);
  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [columnEdit, setColumnEdit] = useState(null);
  const [itemEdit, setItemEdit] = useState(null);
  const [cellErrors, setCellErrors] = useState({});
  const baseline = useRef(null);
  const generation = useRef(0);
  useEffect(() => {
    if (!allowed) return undefined;
    const controller = new AbortController();
    setLoading(true);
    listMobileCatalogs(controller.signal)
      .then(({ data }) => {
        setCatalogs(data.catalogs);
        setPlaces(data.places ?? []);
        if (data.truncated)
          setNotice("Se muestran los primeros 500 catálogos.");
      })
      .catch((e) => {
        if (e.code !== "ERR_CANCELED")
          setError(
            "No pudimos consultar los catálogos. Vuelve a abrir el módulo para reintentar.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      generation.current += 1;
    };
  }, [allowed]);
  function change(next) {
    setDefinition(next);
    setDirty(true);
    setNotice("");
    setError("");
  }
  function install(next, nextVersion) {
    setDefinition(structuredClone(next));
    baseline.current = structuredClone(next);
    setVersion(nextVersion);
    setPage(0);
    setItemSearch("");
    setDirty(false);
    setError("");
    setNotice("");
  }
  async function open(id) {
    if (
      dirty &&
      !window.confirm("Hay cambios sin guardar. ¿Quieres descartarlos?")
    )
      return;
    const current = ++generation.current;
    setSelected(id);
    setReferences([]);
    setTab(0);
    if (!id) {
      install(newCatalog(), 0);
      return;
    }
    setLoading(true);
    setDefinition(null);
    setError("");
    try {
      const { data } = await getMobileCatalog(id);
      if (generation.current === current) {
        install(data.definition, data.version);
        setReferences(data.references);
      }
    } catch {
      if (generation.current === current)
        setError("No pudimos abrir el catálogo. Reintenta seleccionarlo.");
    } finally {
      if (generation.current === current) setLoading(false);
    }
  }
  function prepareSave() {
    if (!definition.name.trim()) {
      setError("Escribe el nombre del catálogo.");
      setTab(0);
      return;
    }
    if (
      !definition.columns.some(
        (c) => c.key === definition.labelKey && c.type === "text",
      )
    ) {
      setError("Elige una columna de texto como nombre de cada elemento.");
      setTab(1);
      return;
    }
    const invalid = definition.items.find(
      (i) =>
        Object.keys(
          itemErrors(definition.columns, definition.labelKey, i.values),
        ).length,
    );
    if (invalid) {
      setError(
        "Hay un elemento con datos incompletos o inválidos. Revísalo antes de guardar.",
      );
      setTab(2);
      setItemEdit(structuredClone(invalid));
      setCellErrors(
        itemErrors(definition.columns, definition.labelKey, invalid.values),
      );
      return;
    }
    setConfirm("save");
  }
  async function save() {
    const creating = !selected;
    setConfirm("");
    setSaving(true);
    setError("");
    try {
      const { data } = await saveMobileCatalog(selected, definition, version);
      setSelected(data.id);
      setVersion(data.version);
      baseline.current = structuredClone(definition);
      setDirty(false);
      setSavedResult({ name: definition.name, creating });
      try {
        const { data: list } = await listMobileCatalogs();
        setCatalogs(list.catalogs);
        setPlaces(list.places ?? []);
      } catch {
        setNotice(
          "El catálogo se guardó. No pudimos actualizar la lista; vuelve a abrir el módulo después.",
        );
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
  function applyColumn() {
    const { index, label, type, required } = columnEdit;
    if (!label.trim()) return;
    change(
      index == null
        ? addColumn(definition, label, type, required)
        : changeColumn(definition, index, {
            ...definition.columns[index],
            label: label.trim(),
            type,
            required,
          }),
    );
    setColumnEdit(null);
  }
  function applyItem() {
    const errors = itemErrors(
      definition.columns,
      definition.labelKey,
      itemEdit.values,
    );
    setCellErrors(errors);
    if (Object.keys(errors).length) return;
    const exists = definition.items.some((i) => i.id === itemEdit.id);
    change({
      ...definition,
      items: exists
        ? definition.items.map((i) => (i.id === itemEdit.id ? itemEdit : i))
        : [...definition.items, itemEdit],
    });
    if (!exists) {
      setItemSearch("");
      setPage(Math.floor(definition.items.length / 10));
    }
    setItemEdit(null);
  }
  const visibleCatalogs = useMemo(
    () =>
      catalogs.filter((c) =>
        c.name
          .toLocaleLowerCase("es-MX")
          .includes(search.toLocaleLowerCase("es-MX")),
      ),
    [catalogs, search],
  );
  const visibleItems = useMemo(
    () =>
      definition?.items.filter((i) =>
        Object.values(i.values).some((v) =>
          v
            .toLocaleLowerCase("es-MX")
            .includes(itemSearch.toLocaleLowerCase("es-MX")),
        ),
      ) ?? [],
    [definition, itemSearch],
  );
  if (access.cargando) return <Skeleton height={120} />;
  if (access.error)
    return (
      <Alert
        severity="error"
        action={<Button onClick={access.recargar}>Reintentar</Button>}
      >
        No pudimos comprobar tus permisos.
      </Alert>
    );
  if (!allowed)
    return (
      <Alert severity="warning">
        No tienes permiso para administrar catálogos de formularios.
      </Alert>
    );
  return (
    <ThemeProvider theme={theme}>
      <Box className="mobile-forms-page" sx={{ maxWidth: "1380px !important" }}>
        <Stack spacing={3}>
          <AvisoCambiosSinGuardar activo={dirty} />
          <Stack direction="row" spacing={2} alignItems="center">
            <Box className="mobile-forms-heading-icon">
              <ListAltRounded />
            </Box>
            <Box>
              <Typography variant="overline">
                CONFIGURACIÓN · APP MÓVIL
              </Typography>
              <Typography
                variant="h4"
                component="h1"
                className="mobile-forms-title"
              >
                Catálogos de formularios
              </Typography>
              <Typography color="text.secondary">
                Crea las opciones y la información que podrán consultar tus
                formularios.
              </Typography>
            </Box>
          </Stack>
          {error && (
            <Alert severity="error" role="alert">
              {error}
            </Alert>
          )}
          {notice && (
            <Alert severity="info" onClose={() => setNotice("")}>
              {notice}
            </Alert>
          )}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "280px minmax(0, 1fr)" },
              gap: 3,
              alignItems: "start",
            }}
          >
            <Paper variant="outlined" sx={panel}>
              <Stack spacing={2}>
                <Button
                  variant="contained"
                  startIcon={<AddRounded />}
                  disabled={saving || loading}
                  onClick={() => open(null)}
                >
                  Crear catálogo
                </Button>
                <TextField
                  size="small"
                  label="Buscar catálogo"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchRounded fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
                <Typography variant="overline" color="text.secondary">
                  MIS CATÁLOGOS · {catalogs.length}
                </Typography>
                {loading && !definition ? (
                  <Skeleton height={100} />
                ) : (
                  visibleCatalogs.map((c) => (
                    <Button
                      key={c.id}
                      disabled={saving || loading}
                      onClick={() => open(c.id)}
                      variant={selected === c.id ? "outlined" : "text"}
                      sx={{
                        display: "block",
                        textAlign: "left",
                        px: 1.5,
                        py: 1.5,
                        bgcolor: selected === c.id ? "#f0f5fa" : undefined,
                      }}
                    >
                      <Typography
                        variant="subtitle2"
                        sx={{ overflowWrap: "anywhere" }}
                      >
                        {c.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {placeLabel(places, c.placeId)} · {c.itemCount}{" "}
                        elementos{!c.active ? " · Inactivo" : ""}
                      </Typography>
                    </Button>
                  ))
                )}
                {!loading && !visibleCatalogs.length && (
                  <Typography variant="body2" color="text.secondary">
                    {search
                      ? "Sin coincidencias."
                      : "Todavía no hay catálogos. Crea el primero."}
                  </Typography>
                )}
              </Stack>
            </Paper>
            {loading ? (
              <Skeleton variant="rounded" height={400} />
            ) : !definition ? (
              <Paper
                variant="outlined"
                sx={{ ...panel, textAlign: "center", py: 6 }}
              >
                <ListAltRounded
                  sx={{ fontSize: 48, color: "primary.main", mb: 2 }}
                />
                <Typography variant="h6">
                  De una lista de opciones a un catálogo
                </Typography>
                <Typography color="text.secondary" sx={{ my: 2 }}>
                  Por ejemplo, crea «Apoyos» con columnas Nombre, Requisitos y
                  Dependencia. Después agrega cada apoyo y vincula el catálogo a
                  un formulario.
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<AddRounded />}
                  onClick={() => open(null)}
                >
                  Crear mi primer catálogo
                </Button>
              </Paper>
            ) : (
              <Box
                component="fieldset"
                disabled={saving}
                sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}
              >
                <Paper variant="outlined" sx={panel}>
                  <Stack spacing={3}>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      spacing={1}
                    >
                      <Box>
                        <Typography variant="overline">
                          {selected ? "EDITAR CATÁLOGO" : "NUEVO CATÁLOGO"}
                        </Typography>
                        <Typography component="h2" variant="h5">
                          {definition.name || "Prepara tu catálogo"}
                        </Typography>
                      </Box>
                      <Chip
                        size="small"
                        variant="outlined"
                        color={dirty ? "warning" : "default"}
                        label={
                          dirty
                            ? "Cambios sin guardar"
                            : selected
                              ? `Versión ${version}`
                              : "Aún sin crear"
                        }
                      />
                    </Stack>
                    <Tabs
                      value={tab}
                      onChange={(_, value) => setTab(value)}
                      variant="fullWidth"
                      aria-label="Pasos del catálogo"
                    >
                      <Tab label="1. Configuración" />
                      <Tab
                        label={`2. Columnas (${definition.columns.length})`}
                      />
                      <Tab
                        label={`3. Elementos (${definition.items.length})`}
                      />
                    </Tabs>
                    {tab === 0 && (
                      <Stack spacing={3}>
                        <Typography color="text.secondary">
                          Ponle un nombre y elige dónde estará disponible. Los
                          formularios elegirán este catálogo por su nombre.
                        </Typography>
                        <TextField
                          label="Nombre del catálogo"
                          placeholder="Ejemplo: Apoyos municipales"
                          value={definition.name}
                          inputProps={{ maxLength: 200 }}
                          onChange={(e) =>
                            change({ ...definition, name: e.target.value })
                          }
                        />
                        <TextField
                          select
                          SelectProps={{ displayEmpty: true }}
                          InputLabelProps={{ shrink: true }}
                          label="Disponible para"
                          value={definition.placeId ?? ""}
                          disabled={Boolean(selected)}
                          helperText={
                            selected
                              ? "El alcance se conserva después de crear el catálogo."
                              : "Usa Todas las plazas para formularios compartidos entre municipios."
                          }
                          onChange={(e) =>
                            change({
                              ...definition,
                              placeId:
                                e.target.value === ""
                                  ? null
                                  : Number(e.target.value),
                            })
                          }
                        >
                          <MenuItem value="">Todas las plazas</MenuItem>
                          {places.map((p) => (
                            <MenuItem key={p.id} value={p.id}>
                              {p.name}
                            </MenuItem>
                          ))}
                        </TextField>
                        <FormControlLabel
                          label="Disponible para seleccionar en formularios"
                          control={
                            <Checkbox
                              checked={definition.active}
                              onChange={(e) =>
                                change({
                                  ...definition,
                                  active: e.target.checked,
                                })
                              }
                            />
                          }
                        />
                        {!!references.length && (
                          <Alert severity="info">
                            Este catálogo está vinculado a {references.length}{" "}
                            proceso(s). Retira sus vínculos en los formularios
                            antes de desactivarlo.
                          </Alert>
                        )}
                        <Button
                          variant="outlined"
                          onClick={() => setTab(1)}
                          sx={{ alignSelf: "flex-end" }}
                        >
                          Continuar a columnas
                        </Button>
                      </Stack>
                    )}
                    {tab === 1 && (
                      <Stack spacing={2}>
                        <Typography color="text.secondary">
                          Las columnas son los datos que tendrá cada elemento.
                          Por ejemplo: Nombre, Requisitos y Dependencia. Las
                          claves internas se generan automáticamente.
                        </Typography>
                        {definition.columns.map((c, index) => (
                          <Stack
                            key={c.key}
                            direction="row"
                            alignItems="center"
                            spacing={1}
                            sx={{
                              p: 1.5,
                              border: "1px solid",
                              borderColor: "divider",
                              borderRadius: 1,
                            }}
                          >
                            <Box sx={{ flex: 1 }}>
                              <Typography variant="subtitle2">
                                {c.label}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {columnTypes[c.type]}
                                {c.required || c.key === definition.labelKey
                                  ? " · Obligatoria"
                                  : " · Opcional"}
                              </Typography>
                            </Box>
                            <IconButton
                              aria-label={`Editar columna ${c.label}`}
                              onClick={() => setColumnEdit({ ...c, index })}
                            >
                              <EditOutlined fontSize="small" />
                            </IconButton>
                            <IconButton
                              aria-label={`Quitar columna ${c.label}`}
                              disabled={definition.columns.length === 1}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `¿Quitar la columna «${c.label}» y sus valores de esta versión?`,
                                  )
                                )
                                  change(removeColumn(definition, index));
                              }}
                            >
                              <DeleteOutlineRounded fontSize="small" />
                            </IconButton>
                          </Stack>
                        ))}
                        <Button
                          startIcon={<AddRounded />}
                          disabled={definition.columns.length >= 20}
                          onClick={() =>
                            setColumnEdit({
                              index: null,
                              label: "",
                              type: "text",
                              required: false,
                            })
                          }
                        >
                          Agregar columna
                        </Button>
                        <TextField
                          select
                          label="Nombre que verá el gestor al elegir un elemento"
                          value={definition.labelKey}
                          helperText="Elige la columna de texto que identifica cada opción."
                          onChange={(e) =>
                            change({ ...definition, labelKey: e.target.value })
                          }
                        >
                          <MenuItem value="" disabled>
                            Selecciona una columna de texto
                          </MenuItem>
                          {definition.columns
                            .filter((c) => c.type === "text")
                            .map((c) => (
                              <MenuItem key={c.key} value={c.key}>
                                {c.label}
                              </MenuItem>
                            ))}
                        </TextField>
                        <Button
                          variant="outlined"
                          onClick={() => setTab(2)}
                          sx={{ alignSelf: "flex-end" }}
                        >
                          Continuar a elementos
                        </Button>
                      </Stack>
                    )}
                    {tab === 2 && (
                      <Stack spacing={2}>
                        <Typography color="text.secondary">
                          Aquí capturas la información. Cada elemento será una
                          opción del catálogo; al agregarlo se abrirá un
                          formulario con las columnas que definiste.
                        </Typography>
                        <Stack
                          direction={{ xs: "column", sm: "row" }}
                          spacing={2}
                        >
                          <TextField
                            label="Buscar elemento"
                            size="small"
                            fullWidth
                            value={itemSearch}
                            onChange={(e) => {
                              setItemSearch(e.target.value);
                              setPage(0);
                            }}
                          />
                          <Button
                            variant="contained"
                            sx={{ flexShrink: 0 }}
                            startIcon={<AddRounded />}
                            disabled={
                              definition.items.length >= 1000 ||
                              !definition.columns.some(
                                (c) =>
                                  c.key === definition.labelKey &&
                                  c.type === "text",
                              )
                            }
                            onClick={() => {
                              setCellErrors({});
                              setItemEdit({
                                id:
                                  Math.max(
                                    0,
                                    ...definition.items.map((i) => i.id),
                                  ) + 1,
                                active: true,
                                values: {},
                              });
                            }}
                          >
                            Agregar elemento
                          </Button>
                        </Stack>
                        {!definition.items.length ? (
                          <Alert severity="info">
                            Todavía no hay elementos. Pulsa Agregar elemento
                            para capturar la primera opción.
                          </Alert>
                        ) : (
                          <>
                            <TableContainer>
                              <Table size="small">
                                <TableHead>
                                  <TableRow>
                                    <TableCell>Elemento</TableCell>
                                    <TableCell>Información</TableCell>
                                    <TableCell>Estado</TableCell>
                                    <TableCell align="right">
                                      Acciones
                                    </TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {visibleItems
                                    .slice(page * 10, page * 10 + 10)
                                    .map((item) => (
                                      <TableRow key={item.id}>
                                        <TableCell
                                          sx={{
                                            overflowWrap: "anywhere",
                                            maxWidth: 220,
                                          }}
                                        >
                                          {item.values[definition.labelKey] ||
                                            "Sin nombre"}
                                        </TableCell>
                                        <TableCell sx={{ maxWidth: 260 }}>
                                          <Typography variant="body2" noWrap>
                                            {definition.columns
                                              .filter(
                                                (c) =>
                                                  c.key !== definition.labelKey,
                                              )
                                              .map(
                                                (c) =>
                                                  `${c.label}: ${c.type === "boolean" ? (item.values[c.key] === "true" ? "Sí" : item.values[c.key] === "false" ? "No" : "Sin dato") : item.values[c.key] || "Sin dato"}`,
                                              )
                                              .join(" · ") || "Sólo nombre"}
                                          </Typography>
                                        </TableCell>
                                        <TableCell>
                                          <Chip
                                            size="small"
                                            variant="outlined"
                                            label={
                                              item.active
                                                ? "Activo"
                                                : "Inactivo"
                                            }
                                          />
                                        </TableCell>
                                        <TableCell align="right">
                                          <Button
                                            startIcon={<EditOutlined />}
                                            onClick={() => {
                                              setCellErrors({});
                                              setItemEdit(
                                                structuredClone(item),
                                              );
                                            }}
                                          >
                                            Editar
                                          </Button>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                </TableBody>
                              </Table>
                            </TableContainer>
                            {!visibleItems.length && (
                              <Typography color="text.secondary">
                                No hay elementos que coincidan.
                              </Typography>
                            )}
                            <TablePagination
                              component="div"
                              count={visibleItems.length}
                              page={page}
                              onPageChange={(_, p) => setPage(p)}
                              rowsPerPage={10}
                              rowsPerPageOptions={[10]}
                              labelDisplayedRows={({ from, to, count }) =>
                                `${from}–${to} de ${count}`
                              }
                            />
                          </>
                        )}
                        <Typography variant="caption" color="text.secondary">
                          Desactiva un elemento desde Editar si ya no debe
                          ofrecerse. Sus selecciones anteriores se conservan.
                        </Typography>
                      </Stack>
                    )}
                    <Stack
                      direction="row"
                      spacing={2}
                      justifyContent="flex-end"
                      sx={{
                        borderTop: "1px solid",
                        borderColor: "divider",
                        pt: 2,
                      }}
                    >
                      <Button
                        disabled={!dirty}
                        onClick={() => setConfirm("cancel")}
                      >
                        Cancelar
                      </Button>
                      <Button
                        variant="contained"
                        disabled={saving || (!dirty && Boolean(selected))}
                        onClick={prepareSave}
                      >
                        {saving
                          ? "Guardando…"
                          : selected
                            ? "Guardar cambios"
                            : "Crear catálogo"}
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              </Box>
            )}
          </Box>
          <Dialog
            open={Boolean(columnEdit)}
            onClose={() => setColumnEdit(null)}
            fullWidth
            maxWidth="sm"
          >
            <DialogTitle>
              {columnEdit?.index == null ? "Agregar columna" : "Editar columna"}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={3} sx={{ pt: 1 }}>
                <TextField
                  autoFocus
                  label="Nombre de la columna"
                  placeholder="Ejemplo: Requisitos"
                  value={columnEdit?.label ?? ""}
                  inputProps={{ maxLength: 120 }}
                  onChange={(e) =>
                    setColumnEdit({ ...columnEdit, label: e.target.value })
                  }
                />
                <TextField
                  select
                  label="Tipo de información"
                  value={columnEdit?.type ?? "text"}
                  onChange={(e) =>
                    setColumnEdit({ ...columnEdit, type: e.target.value })
                  }
                >
                  {Object.entries(columnTypes).map(([key, label]) => (
                    <MenuItem key={key} value={key}>
                      {label}
                    </MenuItem>
                  ))}
                </TextField>
                <FormControlLabel
                  label="Este dato es obligatorio"
                  control={
                    <Checkbox
                      checked={columnEdit?.required ?? false}
                      onChange={(e) =>
                        setColumnEdit({
                          ...columnEdit,
                          required: e.target.checked,
                        })
                      }
                    />
                  }
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setColumnEdit(null)}>Cancelar</Button>
              <Button
                variant="contained"
                disabled={!columnEdit?.label.trim()}
                onClick={applyColumn}
              >
                Aplicar columna
              </Button>
            </DialogActions>
          </Dialog>
          <Dialog
            open={Boolean(itemEdit)}
            onClose={() => setItemEdit(null)}
            fullWidth
            maxWidth="sm"
          >
            <DialogTitle>
              {definition?.items.some((i) => i.id === itemEdit?.id)
                ? "Editar elemento"
                : "Agregar elemento"}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={3} sx={{ pt: 1 }}>
                <Alert severity="info">
                  Captura los datos y pulsa Aplicar elemento. Al terminar,
                  guarda el catálogo para que esté disponible.
                </Alert>
                {definition?.columns.map((c) => (
                  <TextField
                    key={c.key}
                    label={c.label}
                    required={c.required || c.key === definition.labelKey}
                    value={itemEdit?.values[c.key] ?? ""}
                    error={Boolean(cellErrors[c.key])}
                    helperText={cellErrors[c.key]}
                    select={c.type === "boolean"}
                    multiline={c.type === "text"}
                    minRows={c.type === "text" ? 2 : undefined}
                    type={
                      ["number", "date", "email", "tel", "url"].includes(c.type)
                        ? c.type
                        : "text"
                    }
                    InputLabelProps={
                      c.type === "date" ? { shrink: true } : undefined
                    }
                    onChange={(e) =>
                      setItemEdit({
                        ...itemEdit,
                        values: { ...itemEdit.values, [c.key]: e.target.value },
                      })
                    }
                  >
                    {c.type === "boolean" && [
                      <MenuItem key="empty" value="">
                        Sin dato
                      </MenuItem>,
                      <MenuItem key="yes" value="true">
                        Sí
                      </MenuItem>,
                      <MenuItem key="no" value="false">
                        No
                      </MenuItem>,
                    ]}
                  </TextField>
                ))}
                <FormControlLabel
                  label="Elemento activo"
                  control={
                    <Checkbox
                      checked={itemEdit?.active ?? true}
                      onChange={(e) =>
                        setItemEdit({ ...itemEdit, active: e.target.checked })
                      }
                    />
                  }
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setItemEdit(null)}>Cancelar</Button>
              <Button variant="contained" onClick={applyItem}>
                Aplicar elemento
              </Button>
            </DialogActions>
          </Dialog>
          <Dialog
            open={Boolean(confirm)}
            onClose={() => setConfirm("")}
            fullWidth
            maxWidth="sm"
          >
            <DialogTitle>
              {confirm === "cancel"
                ? "¿Descartar cambios sin guardar?"
                : selected
                  ? "¿Guardar cambios del catálogo?"
                  : "¿Crear este catálogo?"}
            </DialogTitle>
            <DialogContent>
              {confirm === "cancel"
                ? "Se restaurará la última copia cargada o guardada."
                : "Las nuevas descargas recibirán la información guardada. Las gestiones anteriores conservarán sus copias. Los formularios se publican desde su propio módulo."}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setConfirm("")}>Volver</Button>
              <Button
                variant="contained"
                onClick={
                  confirm === "cancel"
                    ? () => {
                        install(baseline.current, version);
                        setConfirm("");
                        setNotice("Cambios sin guardar descartados.");
                      }
                    : save
                }
              >
                {confirm === "cancel"
                  ? "Descartar cambios"
                  : selected
                    ? "Guardar"
                    : "Crear catálogo"}
              </Button>
            </DialogActions>
          </Dialog>
          {savedResult && (
            <Dialog
              open
              onClose={() => setSavedResult(null)}
              fullWidth
              maxWidth="sm"
            >
              <DialogTitle>
                <Stack direction="row" spacing={1} alignItems="center">
                  <CheckCircleRounded color="primary" />
                  <span>
                    {savedResult?.creating
                      ? "Catálogo creado correctamente"
                      : "Catálogo actualizado correctamente"}
                  </span>
                </Stack>
              </DialogTitle>
              <DialogContent>
                <Typography>
                  El catálogo «{savedResult?.name}»{" "}
                  {savedResult?.creating ? "se creó" : "se actualizó"}{" "}
                  correctamente.
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 2 }}>
                  Ya puedes elegirlo en Formularios móviles si está activo. Sus
                  elementos estarán disponibles después de publicar el
                  formulario y actualizar las cuentas en la app.
                </Typography>
              </DialogContent>
              <DialogActions>
                <Button
                  variant="contained"
                  onClick={() => setSavedResult(null)}
                >
                  Entendido
                </Button>
              </DialogActions>
            </Dialog>
          )}
          <Snackbar open={saving} message="Guardando catálogo…" />
        </Stack>
      </Box>
    </ThemeProvider>
  );
}
