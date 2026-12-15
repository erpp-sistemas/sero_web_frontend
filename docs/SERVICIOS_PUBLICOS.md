# Servicios Públicos web

Actualizado: 9/12/2026. Ruta /servicios-publicos; menú Servicios Públicos → Incidencias y catálogo.
Implementado en fuente, preparado sólo plaza8 local por autorización expresa. Sin despliegue.
Contrato/SQL/seguridad/evidencia: [guía backend](../../sero_web_backend/docs/PUBLIC_SERVICES_WEB.md).

## Uso

Acceso Coordinador/Superadmin con servicios_publicos.read y plazas/servicios asignados. Atención
y catálogo exigen además servicios_publicos.update; no hay acceso global implícito de Superadmin.
Selector muestra parejas autorizadas. Cambiar contexto o identidad desmonta consultas/detalle y
cancela operaciones pendientes de UI; sus UUID de reintento se conservan en sessionStorage,
separados por usuario/plaza/servicio. Una respuesta tardía no reemplaza el nuevo contexto.

Incidencias: filtrar estado, categoría, prioridad y recepción desde/hasta. Buscar aplica filtros;
Actualizar conserva página/filtros. Páginas de25 con anterior/siguiente. Incluye folio SP del
registro heredado, nombres históricos de categoría/prioridad, gestor, recepción y responsable.
No se cargan todas las incidencias para dibujar la pantalla. Vacío/error/carga/sin permiso explícitos.

Detalle: observaciones originales, captura/recepción, UUID, responsable, precisión y enlace
manual a Google Maps. Ver fotografía solicita URL temporal sólo al pulsar; se puede solicitar
de nuevo si caduca. Historial paginado de comentarios y cambios de atención.

Nueva → Tomar atención → En atención → Resolver. No procede requiere motivo; Reabrir vuelve
a Nueva. Cada acción exige comentario mínimo5 caracteres. Sólo responsable o Superadmin puede
resolver/descartar una incidencia ya tomada. Los demás coordinadores pueden comentar.
Al confirmar se actualiza bandeja/detalle. Ante409 se pide revisar el estado actualizado;
fallos de respuesta conservan UUID/cuerpo para Reintentar, incluso al recargar la misma pestaña.

Catálogo de la plaza: agregar categoría (reutilizando nombre compartido si existe), activar o
desactivar con confirmación del alcance. Afecta todos los servicios de la plaza. Conserva
reportes/fotos/asociaciones anteriores; no cambia nombres compartidos. La app obtiene la nueva
disponibilidad al consultar el catálogo. Prioridades se muestran sólo en lectura en esta versión.

No hay nueva captura web, eliminación, avisos por prioridad, despacho municipal automático,
foto de resolución ni importación de registros heredados sin complemento móvil.

## Comprobaciones y pendientes

Tres pruebas del modelo y ESLint del módulo/armazón aprobados; build candidato en
/tmp/ser0-public-services-web-build aprobado. Avisos heredados JSX duplicado/Lottie/chunks/
Browserslist. App.jsx conserva DebtRecord sin uso y dependencia SubmenuAccessLog; no afirmar
lint global aprobado. Recorrido visual con fixtures aprobado: bandeja, atención/historial,
foto simulada y confirmación/alta de categoría. No usa backend ni S3 reales para mutaciones.
Backend236 pruebas y SQL temporal aprobados; ver guía enlazada.

Falta aceptación autenticada del usuario y foto real en web, aislamiento/acciones entre roles,
red lenta/acuse perdido y comportamiento con datos reales. Despliegue a cargo del usuario,
sin habilitación remota del agente. Pendiente VAL-12 del índice compartido.

## Aceptación del usuario — 9/12/2026

El usuario confirmó que revisó el módulo web y quedó bien. Se registra aceptación funcional
del recorrido local. No se aportó evidencia individual de todos los escenarios de VAL-12,
ni se acredita despliegue/producción con esta confirmación.

## Contraste en tema claro — 9/12/2026

Acciones, pestañas y confirmaciones adoptan azul Ser0 #254061 mediante TemaSeroAzul,
incluidos diálogos. Se conserva el tema de las otras pantallas y los colores de emergencia/
advertencia. Validación y alcance compartidos en [diseño de Soporte](SOPORTE.md#diseño-y-contraste--9122026).
