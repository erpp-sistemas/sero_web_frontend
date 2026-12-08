# Frontend: estado vigente e índice

Actualizado: 7/12/2026. Leer AGENTS.md del repositorio y después sólo el tema necesario.

## Prioridad y pendientes pospuestos — 7/12/2026

Pendientes compartidos para preparar la versión estable: [índice y criterios de cierre](../../sero_web_backend/docs/PENDIENTES_VERSION_ESTABLE.md).
Mantener allí implementaciones/habilitaciones pendientes, validaciones y módulos pospuestos;
este resumen enlaza el detalle, sin duplicar el índice.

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
