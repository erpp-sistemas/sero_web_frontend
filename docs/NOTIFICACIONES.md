# Notificaciones web

Actualizado: 9/12/2026. Campana en la barra superior para novedades de SOS y tickets, con los
permisos de cada módulo. Usuario confirmó funcionamiento general el9/12; sin despliegue
del agente ni evidencia específica de entrega nativa.
[Contrato, seguridad, límites y evidencia backend](../../sero_web_backend/docs/WEB_NOTIFICATIONS.md).

## Uso

La campana aparece al confirmar acceso a SOS o atención de Soporte. El contador muestra los
avisos sin leer de la ventana disponible. Abrirla permite revisar, actualizar y marcar uno o
todos como leídos. SOS tiene prioridad visual y rojo; tickets/acciones usan azul Ser0.
Cada fila muestra folio o plaza, recepción y estado; no muestra datos sensibles del caso.
Abrir un SOS selecciona su plaza autorizada y alerta; un ticket abre la conversación y la
bandeja de atención. Leer avisos no cambia atención/resolución ni quita otros usuarios del caso.

Personal con sos.read y Coordinador/Superadmin recibe avisos de todas sus plazas asignadas,
sin depender de la plaza que esté viendo. Atención de tickets exige soporte.update.global,
que actualmente se concedió sólo a Superadmin local y abarca todas las plazas. El servidor
aplica estos filtros en cada consulta. No se otorgan permisos al activar notificaciones.

Consulta cada10s mientras la web pueda ejecutarse; al volver al foco o recuperar conexión,
actualiza de nuevo. En fallos o sin acceso, reduce frecuencia a30s. No hay sockets públicos.
La campana incluye SOS abiertos y novedades de últimas24h; hasta100 por módulo con aviso si
hay más. Los casos anteriores se consultan en sus módulos. No es un registro de todas las
entregas ni un mecanismo de escalamiento de emergencia.

Al entrar por primera vez, tickets existentes quedan en campana sin inundar de avisos;
SOS abiertos sí pueden avisar una vez. Nuevos UUID disparan un aviso flotante con Revisar.
El aviso queda debajo de la barra para mantener accesible la campana. Cambiar estado o
recibir respuestas en un ticket existente no genera otra notificación en esta versión.

## Avisos del navegador

En la campana: Activar avisos del navegador solicita el permiso del sitio. Es opcional por
usuario y navegador; se puede desactivar desde el mismo botón. Si se bloqueó el permiso,
la UI explica cómo revisarlo en el navegador. No se pide permiso al iniciar sesión.

Mientras la web está abierta en una pestaña oculta, se pueden mostrar avisos genéricos del
sistema, sin nombres, datos del ticket, ubicación ni fotografías. Pulsarlos enfoca la web y
abre la campana. Si navegador/sistema no lo permite, la campana interna sigue disponible.
No funciona con web cerrada ni garantiza recepción durante suspensión del equipo/pestaña.
Sin service worker, Web Push, WhatsApp ni notificaciones enviadas desde las herramientas.

Lecturas/preferencia/UUID anunciados se guardan por usuario en ese navegador, sin contenidos.
Pestañas comparten lecturas; Web Locks serializa avisos si está disponible. Sin él pueden
coincidir avisos internos. Entre equipos las lecturas son independientes. Si falla el guardado
se informa; no se considera guardada una lectura en SQL. Cambio de sesión cancela consultas y
oculta datos anteriores. Pérdida de permiso retira los avisos en la siguiente revalidación.

## Validación

Cinco pruebas nuevas de modelo más regresiones Soporte/SOS/Servicios Públicos; siete nuevas
backend. ESLint del alcance y build candidato en /tmp/ser0-web-notifications-build.
Recorrido con fixtures: campana/contador, lectura, ticket nuevo, conversación, SOS de plaza y
retirada de tickets al perder permiso. Sin permiso real al sistema ni notificaciones nativas
emitidas. SQL local en lectura y401 sin sesión comprobados; sin migración ni concesiones.
Avisos heredados del build JSX/Lottie/Browserslist/chunks permanecen; no lint global aprobado.
Usuario confirmó el9/12 que verificó las notificaciones y funcionan bien. Aceptación funcional
general; confirmó mantener SOS por plazas asignadas y Soporte global para Superadmin con
permiso. Sin cambios de alcance. La confirmación no detalla popup nativo ni la matriz de
pestañas, suspensión, reconexión y revocación de permisos; ver VAL-13 del índice compartido.

Regresión final:243 pruebas backend y14 pruebas de modelo web aprobadas; ESLint del alcance
aprobado. Formato backend/format:check y script de inspección local comprobados.
Build final de producción candidato aprobado (2m31s), con avisos heredados; sin despliegue.
