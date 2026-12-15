# Instrucciones del frontend Ser0

Leer ../AGENTS.md y [docs/CONTEXTO_ACTUAL.md](docs/CONTEXTO_ACTUAL.md). Para UI consultar
CLAUDE.md y sus referencias de diseño pertinentes; para formularios leer docs/FORMULARIOS_MOVILES.md.
No cargar la continuidad Android o SQL completa para cualquier cambio web.

- React/Vite/MUI. Componentes nuevos MUI, gráficas nuevas ECharts, sin añadir Ant Design.
- Llamadas API en src/api; no axios directo nuevo en pantallas. Configuración pública mediante
  VITE_*. Ningún secreto del proveedor/AWS en web. Guardar autorización de UI y backend.
- Estados de carga, vacío, error y sin permiso; textos es-MX. Montos Intl.NumberFormat('es-MX').
- Formularios: avisar antes de alterar captura/validación/finalización/contratos. No publicar
  formularios reales por continuidad. Permiso explícito formularios.publish.global, sin bypass
  automático por rol. No otorgar permisos ni editar usuarios/roles por iniciativa propia.
- Desarrollo local conserva .env.local; build usa .env.production versionado y guardia de URLs.
  Firebase Hosting tiene predeploy que recompila producción; usuario publica con
  firebase deploy --only hosting. No desplegar por iniciativa propia.
- Mantener editor azul Ser0, procesos activos, avisos visibles tras guardar/revisar/publicar.
- Verificar alcance modificado: lint aplicable y build si cambia código/configuración. Lint global
  tiene incidencias heredadas documentadas: informarlas y no darlo por aprobado ni arreglar
  módulos ajenos. Sólo documentación: enlaces y git diff --check, sin build innecesario.
- Preservar cambios ajenos, configuración privada y contratos del backend. Mantener el resumen
  vigente y enlazar el detalle del módulo, sin copiar bloques históricos entre documentos.
