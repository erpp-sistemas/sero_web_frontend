# Frontend: estado vigente e índice

Actualizado: 19/12/2026. Leer AGENTS.md del repositorio y luego sólo la guía del tema.

## Dominio de API y WebSocket — 19/12/2026

Producción web preparada para `nodep.erpp.shop`, conservando `/sero-web/api` y
`/sero-web/ws`; ejemplo y pruebas actualizados. Desarrollo local y clientes móviles
sin cambios. Backend remoto: HTTPS health200, contexto401 y WebSocket101 comprobados;
pruebas de configuración, lint del alcance y build optimizado aprobados; bundle con
URLs nuevas y sin dominio anterior. Avisos existentes de build conservados. Sin
despliegue ni recorrido autenticado del agente. Usuario confirmó funcionamiento
local con `npm run dev -- --mode production` contra producción y solicitó los commits.
[Detalle y comprobaciones](../../sero_web_backend/docs/PRODUCTION_MOBILE_PREPARATION.md#cambio-de-dominio-web--19122026).

## Valores completos de filtros y servicio activo — 18/12/2026

Retirado el límite de100 opciones del selector: todos los valores únicos de la capa
cargada quedan disponibles, conservando búsqueda y selecciones por campo. El servicio
activo muestra fondo marino e icono blanco, también en la selección inicial; estado
visual declarativo con aria-pressed, conservado al pasar el cursor.
[Alcance y comprobaciones](SER0_SPACE_CORRECCIONES.md#valores-completos-y-servicio-activo--18122026).

## Correcciones funcionales de Ser0 Space — 17/12/2026

Implementadas por etapas: seguridad backend; carga/fechas/filtros y borradores por
usuario/plaza; notificaciones/proyectos/calor, Buscar y exportación local. Retiradas
Seguimiento de gestores y Ruta de gestor sólo del visor; el otro sidebar sigue intacto.
Diseño/CSS conservados.113 pruebas backend y73 web, integración simulada y compilación
final aprobadas. Catálogo local de GeoServer ajustado a `https://geo.erpp.shop`:
consulta limitada de Morelia con proxy estricto aprobada; seis capas no publicadas pendientes. [Detalle y comprobaciones finales](SER0_SPACE_CORRECCIONES.md).

Ajuste posterior solicitado antes de nuevos commits: visor alineado a los56px del topbar,
sin margen inferior en mapa; Buscar por cuenta completa sólo con botón/Enter, sin escaneo
al escribir. Botón «Volver a Ser0 Space» en el topbar antes del título del mapa,
para regresar a `/map-list`. [Detalle](SER0_SPACE_CORRECCIONES.md#ajuste-de-topbar-y-búsqueda-por-cuenta--17122026).

## Filtros y acceso a herramientas — 17/12/2026

Corregido el bloqueo del botón de herramientas después de aplicar/quitar filtros:
la carga temporal de una fuente no invalida la inicialización del mapa. Filtros usa
selectores MUI con casillas, búsqueda y etiquetas persistentes por campo, sin Ctrl;
selecciones independientes y retiro individual de valores.
[Alcance y comprobaciones](SER0_SPACE_CORRECCIONES.md#filtros-y-botón-de-herramientas--17122026).

## Ventanas de herramientas del mapa — 17/12/2026

Unificadas las ventanas internas de rutas, seguimiento, notificación, filtros,
proyectos/compartir, polígonos y sus confirmaciones con la paleta Ser0. Ajuste sólo
visual, conservando lógica, controles y acciones. Los estilos de portales compartidos
se activan únicamente desde el mapa mediante una clase opcional.
[Alcance y comprobaciones](DISENO_MODULOS_WEB.md#ventanas-de-herramientas-del-mapa--17122026).

## Diseño del visor de plaza — 17/12/2026

Ajuste sólo visual del mapa: panel claro, secciones Servicios/Capas/Información,
controles marinos y diálogo de herramientas adaptable. Conserva lógica, efectos,
eventos, contratos, mapa base y colores configurados de las capas.
[Alcance y comprobaciones](DISENO_MODULOS_WEB.md#visor-de-mapa-de-plaza--17122026).

## Ser0 Space en lista y errores de mapas — 17/12/2026

La entrada `/map-list` ahora muestra filas adaptables con logotipo, nombre y enlace.
Corregida la pantalla en blanco al fallar servicios/capas: listas siempre válidas,
aviso visible y reintento. El usuario autorizó restaurar su backup de `sero_map`:
base local restaurada, CHECKDB aprobado y consultas de Morelia10 devuelven2 servicios
y7 capas. Supera el error208 anterior; sin cambios remotos.
[Diseño y comprobaciones](NAVEGACION_WEB.md#lista-de-plazas-y-recuperación-de-errores--17122026),
[diagnóstico backend](../../sero_web_backend/docs/MAPAS_WEB.md).

## Relaciones explícitas de catálogos — 16/12/2026

Consulta aportada confirma Atención ciudadana publicada como motor1, sin selectores explícitos;
la app infería trámites/reportes por nombre. Editor corregido: nuevas ediciones/guardados usan
motor3 sin generar selectores, aviso heredado y Preparar relaciones explícitas.18 web/56 backend,
lint, build y prueba visual sintética aprobados. Cambios funcionales sólo web; usuario debe
publicar formulario y actualizar cuentas. Revisiones/borradores previos intactos; sin SQL/APK.
[Diagnóstico, alcance y aplicación](FORMULARIOS_MOVILES.md#catálogos-sólo-mediante-relaciones-explícitas--16122026).

## Probar formularios antes de guardar — 16/12/2026

Implementada pestaña Probar: recorrido con respuestas ficticias, condiciones y campos ocultos,
resumen de fotos/herramientas/avisos y diagnóstico autenticado de la definición sin guardarla.
Hallazgos abren el campo y se advierten reglas sin aplicar.16 pruebas web/53 backend, lint del
alcance, build optimizado y prueba visual sintética aprobados; sin publicación/despliegue/SQL.
Publicar backend antes de web; no requiere APK. [Uso y límites](FORMULARIOS_MOVILES.md#espacio-para-probar-el-formulario--16122026).

## Decisiones y trabajo vigente

Revisión visual del 12/12/2026: Formularios móviles, SOS, Soporte, Seguimiento,
Servicios Públicos y Dispositivos usan el diseño del `DESIGN.md` de la raíz de
erpp-ser0 mediante un tema local compartido. Correcciones, límites y comprobaciones
en [Diseño de módulos web](DISENO_MODULOS_WEB.md). Sin cambios de contratos ni despliegue.

El usuario reserva las validaciones funcionales/físicas e integrales para **cuando genere
la APK**; los recorridos web/backend que acompañen a la app quedan en esa misma etapa.
Conservar los escenarios y aceptaciones sin pedir ahora nuevas matrices como siguiente tarea.
Las comprobaciones automatizadas de nuevos cambios siguen las reglas del repositorio.

Corrección de ubicación de gestiones y reporte de domicilios verificados **no se realizarán
en este proyecto**. No quedan pospuestos; no retomar desarrollo, V011 ni habilitación remota
por notas antiguas. No retirar código/datos ni las herramientas actuales de domicilio/GPS.

Pendientes activos: recuperación administrativa y reglas de operación/retención en módulos
nuevos; preparación remota y alcance del piloto; deuda de calidad y build web con memoria
suficiente. Detalle e IDs en el [índice compartido](../../sero_web_backend/docs/PENDIENTES_VERSION_ESTABLE.md).
No es una autorización para desarrollar todo, migrar, otorgar roles, enviar o desplegar.

## Revisión de pull — 11/12/2026

Merge41bf877 integra origin/master89a4b86 sobre e43c89e sin conflictos pendientes. Se
conservan rutas de dispositivos/tracking/SOS/Soporte/Servicios Públicos/catálogos, campana y
retiro de Apps del topbar. Transformación de56 archivos entrantes e imports relativos
comprobados, ESLint de BarraSuperior y pruebas de configuración de producción aprobados;
sin build completo ni despliegue. Código de Operación recibido requiere revisar sus propias
dependencias SQL con el otro desarrollador; no amplía por sí solo el alcance de la beta.
[Nota de navegación](NAVEGACION_WEB.md).

## Vinculación de dispositivos — 10/12/2026

Nuevo menú/pantalla Dispositivos autorizados, con solicitudes, aprobación, reemplazo, rechazo,
revocación e historial por permiso/rol/plaza. Fuente y comprobaciones por alcance listas;
SQL/permisos preparados sólo local con autorización; vinculación apagada hasta APK compatible. [Contrato y evidencia](../../sero_web_backend/docs/MOBILE_DEVICES.md).

## Implementado y aceptado en términos generales

| Área | Estado y guía |
| --- | --- |
| Navegación | Apps retirado del topbar; Ser0 Space → Mapa de plazas abre /map-list y aparece en el buscador. ESLint/transformación de archivos aprobados; build global posterior falló al límite1024MiB. [Navegación](NAVEGACION_WEB.md). |
| Formularios/catálogos | Editor por pasos, fuentes web, catálogos genéricos y condiciones/dependencias implementados; usuario confirmó funcionamiento local. No publicar definiciones reales por continuidad. [Formularios](FORMULARIOS_MOVILES.md), [Catálogos](../../ser0_android/docs/CATALOGOS_CONFIGURABLES.md). |
| Seguimiento | Mapa/lista/recorrido por plaza y servicios; permiso seguimiento.read para Coordinador4/Superadmin1 con plaza asignada. Usuario confirmó resolución general del envío y ajustes web. [Seguimiento](SEGUIMIENTO.md). |
| SOS | Nueva/En atención/Cerrada, permisos/plaza e indicadores de entrega en fuente. Usuario aceptó funcionamiento general; WhatsApp SOS desactivado y beta real diferida. [SOS](SOS.md). |
| Servicios Públicos | Bandeja, detalle, atención/historial, foto/ubicación y catálogo implementados; preparación sólo plaza8 y aceptación web local del usuario. [Servicios](SERVICIOS_PUBLICOS.md). |
| Soporte | FAQ, tickets, bandeja global por permiso y foto inicial/por comentario. Aceptación general del usuario; fuente y columna SQL local completas. [Soporte](SOPORTE.md). |
| Notificaciones y diseño | Campana SOS/Soporte aceptada; SOS por plazas asignadas y Soporte global para Superadmin. Variantes locales azul Ser0 en Soporte/SOS/Servicios Públicos aceptadas. [Notificaciones](NOTIFICACIONES.md). |

## Qué sigue por hacer

- Definir recuperación de avisos inciertos y conflictos de seguimiento, gestión de rechazos,
  responsables, escalamiento, retención y capacidad: EST-04–06, EST-14–15 del índice.
- Preparación remota específica y compatibilidad de módulos: EST-12/16. Comprobar estado
  real por plaza antes de cualquier incremento, sin duplicar lo ya aplicado.
- Deuda de calidad y empaquetado web: EST-17. Lint global tiene incidencias heredadas;
  comprobaciones por alcance aprobadas no equivalen a lint global. Warnings heredados
  JSX/Lottie/Browserslist/chunks. El build posterior a Ser0 Space quedó sin completar por
  heap1024MiB; no repetir compilaciones pesadas por continuidad ni declarar ese build aprobado.
- Matrices de permisos/concurrencia/sesión/fotos/avisos, adaptación visual y candidato final
  quedan reservadas para la etapa APK. No reabrir como pendiente genérica la aceptación local
  ya recibida de Soporte, formularios/catálogos, Servicios Públicos o notificaciones.

## Configuración, permisos y publicación

- Web correcta: este repositorio, React/Vite/MUI; no la carpeta hermana ser0.
- .env.local conserva desarrollo. .env.production versionado apunta a API
  https://nodep.erpp.shop/sero-web/api, WS wss://nodep.erpp.shop/sero-web/ws y REST externo
  https://pulso-democratico.fly.dev/api. VITE_* es público; nunca secretos.
- Vite valida destinos públicos/TLS en producción. Variables del proceso o archivos locales
  pueden afectar precedencia; comprobarlas al preparar el candidato, sin sobrescribir privadas.
- Firebase Hosting predeploy recompila producción. Usuario publica con
  firebase deploy --only hosting; no despliega el agente. El cierre remoto de URLs/editor
  fue confirmado por usuario el7/12, no acredita despliegue de módulos añadidos después.
- Editor exige formularios.publish.global, Soporte soporte.update.global y los demás módulos
  su permiso/rol/plaza correspondientes. Superadmin no tiene bypass por nombre. Preparación
  de Soporte sólo concedió atención a Superadmin1; no ampliar roles o destinatarios por iniciativa.
- backend/migraciones/WhatsApp producción se consultan en su resumen. No repetir V001–V018
  ni incremento central aplicado, ni recuperar ajustes antiguos sobre webhook permanente.
- Código previo de ubicaciones queda como antecedente fuera del alcance; no es una tarea
  de publicación de este proyecto. Se mantienen código, integridad y datos existentes.

## Consultar según la tarea

| Tema | Documento o código de entrada |
| --- | --- |
| Pendientes para versión estable | [Índice compartido](../../sero_web_backend/docs/PENDIENTES_VERSION_ESTABLE.md) |
| Soporte y tickets web/móvil | [SOPORTE.md](SOPORTE.md) |
| SOS | [SOS.md](SOS.md) |
| Seguimiento de gestores (nuevo módulo) | [SEGUIMIENTO.md](SEGUIMIENTO.md) |
| Editor/URLs/validaciones y evidencia | [FORMULARIOS_MOVILES.md](FORMULARIOS_MOVILES.md) |
| Convenciones UI/API | [CLAUDE.md](../CLAUDE.md), src/api/axios.js, src/App.jsx |
| Configuración producción | ../.env.production, ../vite.config.js, ../scripts/production-config.mjs |
| Despliegue Firebase | ../firebase.json y ../package.json |
| Roles/permiso editor | src/scenes/roles-permisos, src/scenes/mobile-forms; backend rolesAdmin.controller.js |
| Fotos de pagos | [payment-validation-photo-test-plan.md](payment-validation-photo-test-plan.md) |
| SQL/backend/WhatsApp producción | [Resumen backend](../../sero_web_backend/docs/CONTEXTO_ACTUAL.md) |

No se solicita ninguna validación ni despliegue por esta actualización documental.
