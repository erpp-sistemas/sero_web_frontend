# Frontend: estado vigente e índice

Actualizado: 7/12/2026. Leer AGENTS.md del repositorio y después sólo el tema necesario.

## Prioridad y pendientes pospuestos — 7/12/2026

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
