# Seguimiento de gestores

Actualizado: 7/12/2026. Nuevo módulo en fuente, build web comprobado; sin despliegue ni aceptación
física del recorrido completo. Contrato y preparación en [MOBILE_TRACKING.md](../../sero_web_backend/docs/MOBILE_TRACKING.md).

Ruta /seguimiento y acceso propio en menú/buscador sólo con seguimiento.read; no altera el
mapa de Operación/últimas visitas ni el mapa móvil de cuentas. UI MUI y tema Ser0 existente.
La plaza proviene del contexto global; el servicio/proceso global no restringe el seguimiento.
El servidor comprueba de nuevo permiso explícito y plaza asignada. Preparación local posterior
autorizada: Coordinador4 recibió seguimiento.read y backend local fue recargado. El usuario
autorizó después incluir Administrador/Superadmin: se añadió el permiso a Superadmin1, único
rol administrativo con ese nombre existente; no hay Administrador separado. Supervisión fuera
por ahora. Sin concesiones a otros roles ni cambios de plazas; Superadmin requiere permiso
explícito y plaza asignada, sin bypass.

Lista y mapa de últimas posiciones con búsqueda por gestor y filtro por servicio, hora y
precisión. Posiciones de jornadas abiertas y últimas finalizadas24 h; selector por fecha para
historial nuevo desde7/12/2026. Consulta con máximo500 jornadas y aviso si hay más. Permite
ver recorrido por jornada, paginado en lotes de1000 con Cargar más puntos. Recorrido completo
de la jornada seleccionada, incluso si atravesó medianoche; la fecha filtra las jornadas.

Consultas autenticadas objetivo cada10 s, sin publicar coordenadas en el WebSocket compartido.
Peticiones seriadas/canceladas al salir/cambiar plaza; conserva datos previos con aviso ante
fallo temporal, descarta al recibir401/403. El recorrido seleccionado consulta puntos nuevos
cada10 s cuando no hay otra página pendiente. Recupera el estado por consulta tras reconexión.

Estados separados: jornada finalizada, sin reporte reciente (>120 s), permiso/GPS desactivado,
posición simulada, sin posición reciente (>180 s) y precisión limitada (>100 m). La recepción
de un lote atrasado no rejuvenece su captura. Última posición sigue visible con estado y hora;
no se interpola movimiento. Reloj de la web actualiza antigüedad aunque no lleguen datos nuevos.

Mapa Mapbox usa infraestructura existente y libera WebGL al salir; estados de error y reintento.
Línea de recorrido ordenada por captura, sin puntos simulados/de precisión>100 m y sin conectar
saltos de más de5 min. Color de punto y texto explican vigencia; datos de popup se escriben
con textContent. La cartografía no prueba que se estén recibiendo ubicaciones nuevas.

## Verificación

Tres pruebas Node aprobadas de antigüedad, permisos/GPS/simulación/precisión y segmentos del
recorrido. ESLint del módulo/API/Armazon aprobado sin advertencias. App.jsx conserva incidencias
previas: import DebtRecord no usado y dependencia de SubmenuAccessLog en useEffect; no se
modificaron esas partes ni se da por aprobado el lint global.

Build producción aprobado con Node --max-old-space-size=4096, salida candidata en
/tmp/ser0-tracking-web-build (3 min40 s), sin sustituir dist ni desplegar. El primer intento
con heap predeterminado falló por memoria; se corrigió el comando conforme a package.json.
Avisos heredados de Browserslist, claves JSX duplicadas, eval de Lottie y tamaño de chunks.
Se añadieron sólo ruta y acceso a la navegación compartida; mapas existentes sin cambios.

Backend local ya preparado por solicitud del usuario. Pendiente revisar en navegador con
permisos efectivos y Run Android:
inicio/detención, filtro de plaza/servicio, GPS desactivado, backlog, puntos viejos, pérdida de
conexión, recuperación, recorrido/paginación, historial y cambio de sesión sin mezcla. No se
atribuyen pruebas visuales reales a partir del build. SOS se retoma tras validar tracking.

Diagnóstico de403 local de Antonio con placeId=1: permiso efectivo correcto, plaza fuera
del alcance asignado. Seleccionar plaza2,3,8 o10 para probar. Evidencia y detalle en
[MOBILE_TRACKING.md](../../sero_web_backend/docs/MOBILE_TRACKING.md#diagnóstico-local-de-acceso--7122026).
No se cambiaron asignaciones ni se amplió el acceso de Superadmin al diagnosticar.

Corrección del selector — 7/12/2026: faltaba registrar /seguimiento entre las rutas que
muestran SelectorContexto. Ya aparece en la barra superior, en modo sólo Plaza; filtra
las opciones del perfil con alcance explícito de /me/permisos, incluso para Superadmin.
Al elegir cierra el selector y actualiza el contexto compartido. Servicio/proceso no se
muestran aquí porque tracking abarca todos los servicios. Si el contexto guardado apunta
a una plaza no asignada, se solicita elegir una autorizada y no se envían consultas de
tracking para esa plaza. Corregido también el nombre de plaza en el encabezado.
ESLint de los tres componentes modificados y pruebas de seguimiento aprobados.
Build candidato de la corrección aprobado en1m50s, salida /tmp/ser0-tracking-selector-build,
sin sustituir dist ni desplegar. Avisos heredados de JSX/Lottie/chunks. No se pudo comprobar
la sesión del navegador del usuario: el conector Chrome falló al cargar su política de
cabeceras; la validación visual de ese navegador queda pendiente.

Diagnóstico de mapa/lista vacía — 7/12/2026: loadEnv de Vite confirma que
VITE_MAPBOX_TOKEN está ausente tanto en development como en production. No es evidencia
de fallo WebGL. Se solicitó al usuario un token público pk. o su ubicación; no reutilizar
secretos del backend. Las plantillas .env.example y .env.production.example documentan
la variable sin valor. Al configurarla en .env.local se debe reiniciar el Vite existente.
MapaSeguimiento ahora distingue falta de configuración, rechazo401/403 del proveedor y
fallo WebGL; sin token no muestra un Reintentar que no puede resolver la configuración.
Consulta SQL local de sólo lectura: cero jornadas en central. La lista vacía es independiente
del mapa. Texto de vacío explica iniciar desde Más y sincronizar; filtros y fecha tienen
sus propios textos. El recorrido móvil/API/web aún no está validado.
ESLint de los componentes modificados y3 pruebas aprobados. Build candidato de estos
avisos aprobado en1m43s en /tmp/ser0-tracking-map-status-build; avisos heredados.
Sin despliegue, sin token inventado y sin validación física de mapa/captura.

Usuario confirmó que configuró el token público y ya ve el mapa. La primera jornada física
todavía no apareció: Android conservaba37 reportes; se encontró y corrigió en fuente la
omisión de tracking/events en la lista de rutas Android. Pendiente actualización por usuario
y recepción real; no confundir mapa visible con ubicación recibida.

Ajuste de ubicación de controles — 7/12/2026: por solicitud del usuario el selector de
Plaza se mueve de la barra superior a la fila de filtros, inmediatamente antes de Buscar
gestor. Esa fila se muestra también sin plaza válida, durante carga de datos o error de
consulta, para permitir elegir otra. En pantallas estrechas los controles se apilan en el
mismo orden. Conserva alcance asignado y contexto global. Formularios móviles se traslada
de la barra superior al grupo MANAGER del menú lateral y buscador, sólo con el permiso
formularios.publish.global. Reutiliza el grupo existente y evita duplicados de esa ruta.
No se modifican permisos, SQL ni publicación de formularios.

El usuario confirmó «ya quedó» tras el arreglo de la ruta Android. Confirma resolución
general del bloqueo de envío reportado; no sustituye la matriz de segundo plano, pérdida
de red, cierre y consumo de batería pendiente.
Validación de la reubicación: ESLint del alcance modificado y pruebas de seguimiento
aprobados. Build candidato aprobado en1m54s en /tmp/ser0-tracking-toolbar-build, con avisos
heredados, sin despliegue. Revisión visual por el usuario pendiente.

Cierre para commits solicitado por usuario — 7/12/2026: aceptación general del flujo
y de la reubicación de controles. Build y lint del alcance aprobados, con evidencia previa.
Lint global ejecutado antes del commit:4197 incidencias (4046 errores y151 avisos) en legado;
incluye DebtRecord y SubmenuAccessLog preexistentes de App.jsx. Ninguna incidencia en el
módulo nuevo de seguimiento ni los componentes de armazón modificados. No se corrigió
legado ajeno. Configuración local/token público permanecen fuera del commit. No hay push
ni despliegue del agente. Persisten pruebas físicas completas y operación de producción.

SOS se implementa en esta etapa por solicitud posterior; estado vigente y límites en [SOS.md](SOS.md).


## Vinculación de dispositivos — 10/12/2026

Solicitud del primer equipo y autorización/reemplazo web implementadas en fuente; tablas y
permiso roles1/4 aplicados sólo local con autorización. Vinculación apagada hasta APK compatible. No transfiere pendientes ni cierra jornadas abiertas.
Contrato, límites de offline/legado, evidencia y VAL-18 en [Dispositivos](../../sero_web_backend/docs/MOBILE_DEVICES.md).
