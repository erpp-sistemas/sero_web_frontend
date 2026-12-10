# Frontend: estado vigente e índice

Actualizado: 9/12/2026. Leer AGENTS.md del repositorio y después sólo el tema necesario.

## Continuidad vigente — 9/12/2026

Acceso Apps retirado del topbar por solicitud del usuario. /map-list queda en el menú
lateral **Ser0 Space → Mapa de plazas** y en el buscador de pantallas; alcance previo
conservado. [Detalle y validación](NAVEGACION_WEB.md).

Usuario confirmó funcionamiento de las fotos por comentario y solicitó commits el9/12.
Aceptación funcional general local; no matriz exhaustiva ni validación de producción.
Fotos opcionales por comentario de Soporte implementadas en backend/web/Android. Columna
local evidence_key aplicada con autorización expresa;3 tickets/11 comentarios conservados.
24 pruebas backend, SQL temporal, suite web/ESLint y build candidato aprobados; recorrido web
simulado de fallo/recarga/reintento y apertura comprobado. Dos pruebas Kotlin nuevas y rutas
ampliadas sin ejecutar; sin Gradle, S3 real ni despliegue. El build terminó pese al cierre de
Codex reportado por memoria; no se repitió. [Contrato y límites](../../sero_web_backend/docs/SOPORTE.md#fotos-por-comentario--9122026).

Notificaciones web SOS/Soporte implementadas en fuente: campana, contador/lectura local por
usuario, avisos internos y navegador opcional con web abierta. API de sólo lectura filtra
rol/permiso/plazas; sin tablas, grants ni cambios de WhatsApp. Verificación SQL local con login
limitado y ruta401;7 pruebas backend/5 web nuevas y recorrido con fixtures aprobados. Sin
notificaciones del sistema emitidas por herramientas ni despliegue. Usuario confirmó el9/12
que probó las notificaciones y funcionan bien; aceptación funcional general. Confirmó conservar
SOS por plazas asignadas y Soporte global para Superadmin. Matriz específica pendiente.
[Alcance y límites](NOTIFICACIONES.md).

Diseño de Soporte renovado: cabecera/navegación con iconos, FAQ con búsqueda y ayudas laterales,
formulario con guía y lista de tickets con jerarquía de folio/asunto. Soporte, SOS y Servicios
Públicos usan variante local azul Ser0 (#254061) en acciones, pestañas y confirmaciones,
incluidos diálogos. Tema general conservado. Nueve pruebas existentes, ESLint del alcance y
build candidato aprobados; revisión visual con fixtures y colores computados comprobados.
Usuario aceptó el ajuste visual y solicitó su commit; sin despliegue. [Detalle](SOPORTE.md#diseño-y-contraste--9122026).

Usuario confirmó después la revisión y aceptación funcional de Servicios Públicos web local.
Los escenarios específicos sin evidencia siguen en VAL-12; ver la guía del módulo.

Usuario confirmó Servicios Públicos, formularios/catálogos, Soporte y Dashboard correctos en su
última verificación. Aceptación funcional del recorrido local; no matriz exhaustiva ni producción.
Este reporte actualiza los pendientes generales de Sync/Run/aceptación indicados abajo;
los escenarios específicos sin evidencia permanecen en el [índice compartido](../../sero_web_backend/docs/PENDIENTES_VERSION_ESTABLE.md).

Siguiente módulo solicitado: Servicios Públicos web. Bandeja paginada, filtros, detalle,
foto/ubicación manuales, atención/historial y disponibilidad de categorías implementados en fuente.
Usuario eligió Coordinador4/Superadmin1 con plaza/servicio asignados y autorizó preparación sólo
local: aplicada en plaza8, cuatro tablas y dos permisos del módulo; cinco incidencias previas
conservadas. Backend236 pruebas, SQL temporal,3 pruebas web, lint del módulo y build candidato
aprobados; recorrido visual con fixtures aprobado. Rutas locales sin sesión401. Sin despliegue
ni prueba web autenticada/S3 real del agente. [Contrato y límites](SERVICIOS_PUBLICOS.md).

## Prioridad y pendientes pospuestos — 7/12/2026

Soporte compartido implementado en /soporte y menú para personal administrativo: FAQ, nuevo
ticket, Mis tickets y conversación. Bandeja/administración FAQ exigen soporte.update.global.
3 pruebas web, ESLint del alcance, build candidato y recorrido con fixtures aprobados.
Preparación local de backend autorizada/aplicada; atención sólo Superadmin1 y API existente
recargada. Pendiente recorrido autenticado del usuario; sin despliegue.
Ajuste en fuente: la lista se recarga tras acciones confirmadas en la conversación, conservando
filtros/página, para mostrar el estatus sin actualización manual. ESLint,3 pruebas de modelo
y build candidato aprobados; comprobación autenticada pendiente. [Uso y evidencia](SOPORTE.md).

Usuario confirmó el8/12 que probó la web de catálogos/dependientes y está perfecta. Aceptación
funcional web; prueba Android por actualización de cuentas todavía pendiente del usuario.

Último ajuste del8/12: catálogos locales anteriores recuperados con autorización expresa:
294 trámites y22 reportes de Tlalnepantla/plaza8, ahora catálogos genéricos2 y3; Prueba1 y
fuentes intactas. Preguntas Sí/No permiten agregar un selector dependiente y mantener Contacto
u otros campos en la misma respuesta.189 pruebas backend/15 web y SQL sintético aprobados;
prueba visual aislada aprobada. Atención ciudadana no se guardó/publicó automáticamente.
Detalle y alcance en la guía compartida de catálogos enlazada abajo.

Catálogos genéricos en web/backend/Android, motor3/protocolov8. Ajuste del8/12: módulo por
pasos Configuración/Columnas/Elementos, captura en diálogo, plazas con nombres autorizados y
confirmación de creación/actualización. Sin copia de fuentes municipales ni Configurar
selectores en la UI; formularios nuevos usan fuentes web. Compatibilidad anterior conservada.
Editor optimizado: evita clonar toda la definición por pulsación y montar controles cerrados.
186 pruebas backend/12 web, SQL sintético, ESLint del alcance y build candidato aprobados.
Prueba visual con fixtures de creación/captura y40 campos aprobada; no validación autenticada.
SQL aditivo del7/12 aplicado sólo localmente con autorización; ajuste del8/12 sin migración,
importación o roles humanos.7 Kotlin nuevos preparados sin ejecutar,61 SQLite del incremento
anterior aprobados. Sin Gradle, publicación real ni despliegue. Sync/Run y matriz física del
usuario pendientes. [Uso, límites y evidencia](../../ser0_android/docs/CATALOGOS_CONFIGURABLES.md).

Pendientes compartidos para preparar la versión estable: [índice y criterios de cierre](../../sero_web_backend/docs/PENDIENTES_VERSION_ESTABLE.md).
Mantener allí implementaciones/habilitaciones pendientes, validaciones y módulos pospuestos;
este resumen enlaza el detalle, sin duplicar el índice.

Incremento SOS posterior: estados Enviado/Entregado/Leído por gestor y hora de actualización
preparados con correlación backend. Tres pruebas SOS y lint del alcance aprobados. WhatsApp
sigue desactivado; usuario pospone confirmaciones reales hasta beta entre dos personas.
Build candidato aprobado. Detalle en [SOS.md](SOS.md#entrega-y-lectura-para-beta--7122026).
Sin despliegue.

SOS implementado y preparado sólo localmente. Usuario confirmó funcionamiento general,
al menos en web, tras la corrección de tipos de SosStore. Nueva → En atención → Cerrada,
cola independiente, sinGPS no bloquea. Acceso Coordinador/Superadmin con permisos/plaza.
WhatsApp implementado y simulado, pero desactivado en la preparación local autorizada;
sin otros gestores con la app no se validó cercanía ni mensajes reales. No activar por
continuidad.149 pruebas backend/61 SQLite y build web aprobados; sin matriz física completa,
Gradle del agente ni despliegue. Detalle en [SOS.md](SOS.md).

Nuevo módulo independiente Seguimiento de gestores en /seguimiento, con permiso seguimiento.read,
mapa/lista por plaza y todos sus servicios, consultas autenticadas cada10 s, estados de antigüedad
y recorrido/historial. No modifica el mapa existente de últimas visitas. Tres pruebas nuevas,
lint del alcance nuevo y build producción candidato aprobados. Usuario confirmó funcionamiento
general y ajustes de interfaz; solicita commits de cierre. Sin despliegue ni matriz física completa. Backend local preparado y recargado por solicitud posterior: tablas,
bandera y permiso para Coordinador4 habilitados. Autorización posterior: permiso también
para Superadmin1; no existe Administrador separado. Ambos requieren plaza asignada. Supervisión
fuera del tracking por ahora. Sin despliegue/activación de producción.
Diagnóstico local de Antonio: seguimiento.read efectivo; plaza1 fuera de sus asignaciones.
Para la prueba seleccionar plaza2,3,8 o10. Corregido selector ausente: /seguimiento muestra
sólo Plaza, filtrada por alcance; por solicitud posterior ahora va antes de Buscar gestor
en la fila de filtros. No consulta una plaza guardada fuera del alcance. Detalle en
la guía del módulo.
Usuario configuró token público y confirmó mapa visible. Primera recepción móvil pendiente:
37 reportes guardados; corregida lista de rutas Android que rechazaba tracking/events antes
de HTTP. Usuario confirmó resolución tras actualizar. Matriz física completa pendiente. Formularios
móviles ahora se accede desde MANAGER, con su permiso, en vez de la barra superior.
Avisos de mapa/vacío aclarados. Ver [SEGUIMIENTO.md](SEGUIMIENTO.md).

Usuario prioriza el desarrollo de la app móvil. Quedan pospuestos el módulo de corrección de
ubicación de gestiones y el reporte de cuentas con domicilio verificado. La comprobación/
aplicación de V011 de plaza, requerida por el módulo de ubicaciones, se retoma con esos trabajos.
No queda como siguiente tarea inmediata. WhatsApp producción continúa pospuesto.
Mapa implementado en el cliente Android, sin código web nuevo; su estado y activación se
consultan en [MAPA Android](../../ser0_android/docs/MAPA.md).

## Configuración y publicación

- Web correcta: este repositorio, React/Vite/MUI; no la plataforma de la carpeta hermana ser0.
- .env.production versionado: API https://seroapi.store/sero-web/api, WS
  wss://seroapi.store/sero-web/ws, REST externo https://pulso-democratico.fly.dev/api.
  .env.local conserva desarrollo. VITE_* es público; nunca credenciales privadas.
- Vite valida destinos públicos/TLS en producción. Entorno del proceso o .env.production.local
  pueden afectar precedencia: comprobar configuración real y bundle si reaparece un destino local.
- Usuario reportó build/deploy con peticiones localhost. Se encontró dist antiguo del4/12;
  los builds candidatos previos estaban en /tmp. No se comprobó remotamente qué bundle publicó.
- Corregido: predeploy Firebase ejecuta npm run build -- --mode production, y el build usa
  hasta4096 MiB de heap. Comando suficiente para usuario: firebase deploy --only hosting.
  Si falla el build/guardia, Firebase no continúa la publicación.
- Dist real regenerado: index-9df71055.js con URLs públicas verificadas, build optimizado1m33s,
  tres pruebas de configuración aprobadas y sin URLs anteriores de API/WS local. No se desplegó
  por el agente. Usuario confirmó el 7/12/2026 el cierre remoto con URLs públicas y acceso de
  Antonio al editor; detalle en [FORMULARIOS_MOVILES.md](FORMULARIOS_MOVILES.md).

## Formularios móviles

- Editor de formularios con borrador/revisión/publicación por proceso, capacidades y avisos.
  Tema azul Ser0 sin verdes en el módulo, procesos activos y confirmación visible de éxito.
- Acceso exige formularios.publish.global en UI y API; Superadmin no tiene bypass automático.
  Usuario indicó haber aplicado la concesión SQL a Superadmin1; no compartió resultado individual
  de Antonio en aquel cierre; el 7/12/2026 confirmó su acceso al editor. No volver a conceder
  permisos por continuidad.
- Cinco herramientas opcionales implementadas en editor/backend/Android. Las definiciones reales
  de producción no se copiaron de local. Publicar/modificar formularios requiere ámbito autorizado.
- WhatsApp servidor producción configurado para plaza10; Android sigue local y prueba real
  de producción pendiente. La web no guarda credenciales del proveedor ni hace envíos directos.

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

## Validación y pendientes

- Integración remota4c67910/e42dd36 conservó formularios y agregó ubicaciones de Operación.
  Ese módulo requiere backend correspondiente y V011 de plaza; no lo sustituye V018 central.
- Tres pruebas de producción y16 de fotos de pagos aprobadas en integración previa; las tres
  de producción se repitieron para el cierre de commits. Lint global tiene incidencias heredadas;
  ESLint del editor/configuración pasó en su alcance anterior, no atribuir aprobación global.
- Avisos heredados de tamaño de chunks/JSX/lottie, sin trabajo adicional autorizado sobre ellos.
- Último commit del ajuste de despliegue ef705b9. Árbol limpio al cerrarlo, sin push del agente.
  Consultar Git para commits posteriores. Para documentación sólo revisar enlaces/diff, sin build.

No duplicar aquí el historial SQL o Android. Mantener estado actual y enlaces; detalles y
evidencia en su guía. No declarar pruebas físicas/remotas a partir de una compilación local.
