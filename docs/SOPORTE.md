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
