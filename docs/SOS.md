# Alertas SOS web

Actualizado: 7/12/2026. Ruta /sos y grupo SOS del menú/buscador, con permiso sos.read y rol
Coordinador/Superadmin. Plaza se elige junto a Actualizar, filtrada por alcance explícito;
abarca todos sus servicios. Consulta autenticada cada5s, sin WebSocket público.
El backend comprueba rol/permiso/plaza también al consultar o actuar.

Tarjetas Nueva/En atención/Cerrada, gestor, servicio, folio, responsable, hora generada y
recibida. Muestra demora>5min y ubicación capturada, antigüedad/precisión/simulación. Seleccionar
Ver ubicación muestra mapa y marcador; noGPS o fallo de cartografía no impiden atender la alerta.
Mapa sin token, rechazo401/403 y fallo WebGL tienen avisos distintos y liberan recursos.

Tomar atención requiere sos.update; sólo se permite desde Nueva. Cerrar requiere estar En
atención y ser su responsable o Superadmin. Resultado Atendida/Falsa alarma y comentario
mínimo5/máximo1000. Versiones evitan que dos personas se apropien de la misma alerta. El cliente
conserva actionId/cuerpo al reintentar tras incertidumbre; no simula éxito ni estado optimista.

Se muestran destinatarios seleccionados y estados del outbox. Pendiente no acredita envío;
Aceptado por WhatsApp no acredita entrega ni lectura. Sin candidatos/origen confiable o recepción
con demora se indica el motivo. WhatsApp SOS está desactivado por decisión expresa del usuario;
no habilitar por continuidad ni tocar configuración del proveedor. Hasta200 alertas con aviso
de truncado: abiertas y cerradas en24h. Retención de datos no depende del filtro visual.

Carga, vacío, error y sin permiso separados. Cambio de plaza/salida cancela consultas/acciones
pendientes y descarta respuestas anteriores.401/403 vacían datos visibles. No muestra teléfonos,
secretos o mensajes privados. Configuración pública Mapbox existente se conserva fuera de Git.

ESLint del módulo/API/Armazon aprobado. Dos pruebas SOS nuevas junto a tres de seguimiento
aprobadas: ubicación ausente/antigua/simulada y diferencia entre aceptación y entrega. Build
candidato final aprobado en1m42s, salida /tmp/ser0-sos-web-final-build, sin despliegue.
Avisos heredados de JSX/Lottie/Browserslist/tamaño de chunks. Lint global conserva incidencias heredadas documentadas.
Backend local preparado y funcionamiento general web confirmado por el usuario; falta
evidencia específica de los escenarios físicos/multiusuario de la matriz.
Contrato, scripts y evidencia en [MOBILE_SOS.md](../../sero_web_backend/docs/MOBILE_SOS.md).

Validación reportada por el usuario — 7/12/2026: revisó SOS y confirmó que funcionó bien,
al menos en la web. Se registra aceptación general de ese flujo, sin atribuir pruebas
exhaustivas móviles/offline. No hay otros usuarios con la app para la prueba de cercanía
y mensajes. WhatsApp SOS está implementado y probado con proveedor simulado, pero ambas
configuraciones privadas locales conservan SER0_SOS_WHATSAPP_ENABLED=false. Sin mensajes
reales, recepción/entrega/lectura ni prueba multiusuario acreditadas; no habilitar por continuidad.

Cierre solicitado por el usuario — 7/12/2026: guardar código/contextos con commits y
conservar un índice de pendientes para una futura versión estable. La aceptación general
web permanece registrada; falta validación específica móvil/multiusuario y mensajes reales.
Índice compartido: [pendientes y criterios de cierre](../../sero_web_backend/docs/PENDIENTES_VERSION_ESTABLE.md).

## Entrega y lectura para beta — 7/12/2026

Por solicitud del usuario quedan preparados estados Enviado (entrega no confirmada), Entregado
(lectura no confirmada) y Leído, además de aceptación/error/incertidumbre previos. Cada gestor
tiene su renglón y hora de última actualización; falta de evento no presume entrega o lectura.
Se aclara que leer el mensaje no confirma atención del SOS. Sin teléfonos ni IDs del proveedor.
Backend correlaciona eventos autenticados y conserva entrega/lectura ante eventos atrasados;
detalle técnico y verificación SQL en [MOBILE_SOS.md](../../sero_web_backend/docs/MOBILE_SOS.md).
Tres pruebas SOS y ESLint del alcance aprobados. Confirmaciones reales se posponen hasta beta
entre dos personas; WhatsApp sigue desactivado. Sin despliegue ni pruebas en teléfonos.
Build de producción candidato aprobado en2m6s en `/tmp/ser0-sos-delivery-web-build`;
advertencias heredadas de JSX/Lottie/Browserslist/chunks, sin cambios al legado.

Comprobación previa a commits: lint global sigue en4197 incidencias heredadas
(4046 errores,151 avisos); ESLint del módulo/API/Armazon nuevo aprobado sin incidencias.
Enlaces y git diff --check verificados. No se repitió build por cambios sólo documentales
posteriores al candidato aprobado ni se desplegó.

## Contraste en tema claro — 9/12/2026

Acciones, pestañas y confirmaciones adoptan azul Ser0 #254061 mediante TemaSeroAzul,
incluidos diálogos. Se conserva el tema de las otras pantallas y los colores de emergencia/
advertencia. Validación y alcance compartidos en [diseño de Soporte](SOPORTE.md#diseño-y-contraste--9122026).

## Avisos de novedades — 9/12/2026

La barra superior incorpora campana y avisos para usuarios autorizados. Lectura de avisos no
modifica la atención del caso. Alcance, permisos y validación en [Notificaciones](NOTIFICACIONES.md).
