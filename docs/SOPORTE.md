# Centro de soporte web

Actualizado: 8/12/2026. Implementado en fuente en /soporte, accesible desde el menú Soporte
para usuarios autenticados. Dirigido también al personal administrativo con problemas en
la web. Backend preparado/habilitado sólo localmente con autorización expresa; atención
concedida únicamente al rol Superadmin1 y API existente recargada. Sin despliegue.

Preguntas frecuentes con buscador y copia local fechada, formulario de ticket con categoría,
asunto, descripción e imagen inicial JPG/PNG opcional de hasta2MiB. Muestra el diagnóstico
que acompañará al ticket: usuario autenticado, versión real del paquete y navegador.
Mis tickets incluye filtros de estado/origen, paginación y conversación con respuestas y
reapertura con comentario. No requiere seleccionar plaza/servicio para pedir soporte web.

Bandeja general y administración paginada de FAQ aparecen únicamente con permiso explícito
soporte.update.global; el backend vuelve a verificarlo. No hay bypass de Superadmin.
FAQ permite crear/editar/desactivar preguntas y definir audiencia, tema y acceso directo móvil.
Las respuestas son texto plano, sin HTML ejecutable. Cada modificación usa UUID y versión.

Ajuste del8/12: una respuesta, puesta en atención, resolución o reapertura confirmada recarga
la lista de tickets automáticamente, además de la conversación. Conserva filtros y página;
si el nuevo estado ya no cumple el filtro, el ticket sale de esa lista. No requiere pulsar
Actualizar al cerrar el modal. Las acciones siguen exigiendo comentario; un envío fallido
no dispara esta recarga ni supone un estado confirmado.
Validación del ajuste:3 pruebas de modelo y ESLint del archivo aprobados; build candidato
/tmp/ser0-support-status-build completado en2m31s, con avisos heredados. Sin despliegue;
pendiente comprobar el cambio de estado en la sesión autenticada del usuario.
Durante la verificación el kernel registró OOM y cerró ChatGPT el8/12 a20:18:55; el build
terminó. No repetir compilaciones por la pérdida de la sesión sin consultar antes su log.

Borradores, comentarios y solicitudes pendientes se guardan por usuario en localStorage.
Una solicitud incierta conserva cuerpo/UUID y bloquea edición hasta confirmar; reintento
tras recarga no duplica el ticket. El folio se muestra sólo después de confirmación del servidor.
Sin cuota local suficiente no se inicia una operación sin respaldo. Consultas cancelables,
loading/vacío/error y control de sesión; las imágenes sólo se abren mediante acción manual.

Validación:3 pruebas de modelo, ESLint de archivos nuevos/armazón y build producción candidato
/tmp/ser0-support-build aprobados. App.jsx conserva1 error heredado DebtRecord sin uso y1
warning de dependencia SubmenuAccessLog; no se declara lint global aprobado. Warnings de
build heredados sobre JSX duplicado, Lottie, Browserslist y tamaño de chunks, sin desplegar.

Navegador con API simulada: búsqueda/FAQ, formulario,503, recarga/reintento con cuerpo idéntico,
folio/conversación, bandeja y ancho390px sin desbordamiento ni errores JS aprobados. La vista
previa temporal fue retirada. No acredita autenticación o imagen S3 real ni aceptación del
usuario. Backend231 pruebas y SQL sintético; Android4 Kotlin preparados, sin ejecutar.

Modelo central, estados, permisos, evidencia S3 separada, límites, scripts y habilitación:
[Soporte compartido](../../sero_web_backend/docs/SOPORTE.md). Pendientes EST-15/VAL-11 en el
[índice compartido](../../sero_web_backend/docs/PENDIENTES_VERSION_ESTABLE.md).

## Verificación del usuario — 9/12/2026

Usuario confirmó Soporte correcto en su última verificación. Aceptación general y escenarios
específicos restantes en el [índice estable compartido](../../sero_web_backend/docs/PENDIENTES_VERSION_ESTABLE.md#aceptación-reportada-por-el-usuario--9122026).

## Diseño y contraste — 9/12/2026

Usuario pidió mejorar Soporte y sustituir los textos verdes de Soporte/SOS/Servicios Públicos
por azul Ser0 para fondo claro. Cambio únicamente frontend, sin API/SQL/permisos nuevos.

- Cabecera clara con icono y botón Nuevo ticket; navegación con iconos, pestañas desplazables
  y selección azul. FAQ con búsqueda, número real de respuestas filtradas, acordeones
  separados y acceso a crear/consultar tickets en panel lateral.
- Formulario en columna principal y guía lateral (apilados en pantallas estrechas), espacios
  revisados, botón de adjunto adaptable, orientación para asunto/descripción y envío destacado.
- Listas con título/contexto, cantidad de la página cargada, folio diferenciado y conversación
  accesible mediante botón con borde. Diagnóstico técnico del ticket en sección expandible.
- TemaSeroAzul deriva del tema existente: primary y success usan la paleta secundaria azul
  #254061, con texto blanco en botones sólidos. Abarca portales/diálogos. Sólo estos tres
  módulos lo usan; rojo de emergencia/error y ámbar de advertencia conservan su significado.

Se conservan validaciones, permisos, borradores y solicitudes congeladas con UUID, filtros y
paginación, conversación y adjuntos manuales. La navegación extra reutiliza el cambio de
pestaña existente; no se realizan envíos automáticos. No se modificaron textos de catálogo/FAQ
guardados en SQL ni contenido de tickets reales.

Validación:9 pruebas existentes (3 Soporte,3 SOS,3 Servicios Públicos), ESLint de los cuatro
archivos de código cambiados y build candidato /tmp/ser0-support-design-build aprobados.
Persisten avisos heredados JSX/Lottie/Browserslist/chunks; no se afirma lint global aprobado.
Navegador con API simulada: FAQ/búsqueda, formulario, cambio de pestaña conservando borrador,
lista/conversación y color azul en acciones de los tres módulos, pestañas y diálogo comprobados.
Estado Resuelta de Servicios Públicos también usa azul. Sin tickets/incidencias reales de
prueba ni solicitudes S3. Fixtures y servidor de vista previa retirados; sin despliegue.
Usuario aceptó el ajuste visual y solicitó el commit el9/12/2026. Esta aceptación no
acredita escenarios adicionales de la matriz funcional ni despliegue.

## Avisos de novedades — 9/12/2026

La barra superior incorpora campana y avisos para usuarios autorizados. Lectura de avisos no
modifica la atención del caso. Alcance, permisos y validación en [Notificaciones](NOTIFICACIONES.md).

## Fotos por comentario — 9/12/2026

Se admite una foto opcional JPG/PNG de hasta2MiB por comentario, además de la imagen inicial.
Selector manual, vista previa y Quitar foto; se envía al pulsar Enviar respuesta/Reabrir
(o atender/resolver en web). El texto sigue siendo obligatorio. Cada comentario ofrece
Ver imagen del comentario; conserva el acceso privado y los permisos actuales.

Borrador y solicitud pendiente incluyen la imagen por usuario/ticket. Reintento conserva cuerpo
y UUID, también después de recargar/reabrir; una operación incierta bloquea la edición.
Web guarda la imagen de borrador con localforage y el envío congelado en localStorage.
Android conserva comentario/imagen en AtomicFile y permite ver evidencia de otro actor
que respondió al mismo ticket. Sin envíos por reconexión ni alteración de fotos anteriores.

Implementación y preparación local completadas; el incremento aún requiere prueba física
cruzada y S3 real. La aceptación anterior del módulo no cubre este cambio.
Contrato, SQL aplicado y evidencia de pruebas en
[Soporte compartido](../../sero_web_backend/docs/SOPORTE.md#fotos-por-comentario--9122026).

### Aceptación del incremento — 9/12/2026

Usuario confirmó «listo ya quedó» y solicitó los commits correspondientes tras implementar
las fotos por comentario en móvil y web. Aceptación funcional general del recorrido local;
no acredita cada escenario de la matriz, ejecución de Gradle por el agente ni producción.
Los casos específicos de S3, recreación, conflictos y acuses sin evidencia individual
siguen sujetos a VAL-11 del índice compartido.
