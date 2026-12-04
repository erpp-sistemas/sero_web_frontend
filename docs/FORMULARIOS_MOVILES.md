# Formularios móviles y WhatsApp

Módulo nuevo `/formularios-moviles`, con enlace por permiso en la barra superior. Requiere
sesión web y `formularios.publish.global`; la autoridad también se valida en backend. El
permiso fue registrado únicamente en SQL local sin asignarlo a roles. Consultar
[contrato y puesta en marcha](../../sero_web_backend/docs/FORM_ACTIONS_WHATSAPP.md).

Permite elegir proceso, editar campos, opciones, dependencias, tipos de foto y avisos
genéricos. Guarda borrador con revisión optimista y publica sólo tras una confirmación
informativa. Las definiciones antiguas quedan disponibles para borradores previos.
Las capacidades heredadas se conservan; no se implementó un configurador nuevo de firma,
sello o integraciones municipales. No editar claves sin revisar referencias: el servidor
rechaza relaciones o variables inválidas. Las reglas avanzadas conservan el JSON del motor.

Avisos: campo teléfono, código de país, posición, condiciones, variables y envío manual o
autorizado al finalizar. Las credenciales están exclusivamente en backend. Publicar no envía
mensajes. Se reutiliza AvisoCambiosSinGuardar para menú/recarga/cierre y se protege cambio de
proceso; el componente existente no intercepta Atrás del navegador.

API sólo en `src/api/mobileForms.js`, componentes MUI, estados cargando/vacío/error/sin permiso.
La referencia `../../docs/DESIGN.md` de CLAUDE.md no está presente en este workspace; se usaron
el tema y componentes existentes, sin incorporar un sistema visual externo.

Validación del3/12/2026: ESLint de los archivos nuevos aprobado; navegador con adaptador
sintético en memoria: cargar proceso, editar mensaje, guardar y publicar. No conexión a SQL,
sesión real ni GREEN-API en esa vista temporal. El build predeterminado agotó heap; build
completo sin minificación aprobado con NODE_OPTIONS=--max-old-space-size=3072. No acredita
build optimizado ni despliegue. Se corrigieron imports anteriores sensibles a mayúsculas
PaymentsDebtMonthPlace y StatsCards para Linux.

Al preparar el commit se ejecutó el lint general:4046 errores y150 advertencias del proyecto.
Los archivos nuevos pasan ESLint. Se compararon los cuatro archivos existentes modificados
contra HEAD con ESLint: conservan los mismos diagnósticos (App:1 error/1 advertencia;
BarraSuperior:0; Supervision:5 errores; direction-dashboard:10 errores/1 advertencia).
El commit solicitado conserva esta deuda previa sin extender el alcance al legado; no se
declara aprobado el lint general. Formato backend correcto y sin nueva compilación Android.

No proveedor habilitado: el usuario no tiene instancia y pidió pruebas sin envíos reales.
La siguiente prueba conjunta requiere API completa actualizada, VITE_API_URL local y sesión
con permiso asignado expresamente; el servidor dev:mobile-context no ofrece este editor.
