# Formularios móviles y WhatsApp

## Catálogos sólo mediante relaciones explícitas — 16/12/2026

Usuario aportó consulta de producción de Atención ciudadana: form11/proceso17, draft_version1,
revisión be7ef253c3534d1d144f6028e0e3f2bc92689a61ea4ab971d4a5cf0c5d5c3daf, sin engineVersion
(motor1).24 campos y ningún control catalog. tramite_municipal, id50, tiene Si→contacto;
reporte_ciudadano, id54, tiene Si→numero_whatsapp. El selector no figuraba en la relación:
Android/backend motor1 lo infieren por nombre por compatibilidad. Usuario confirmó que ocurrió
en una gestión nueva después de actualizar cuentas, no sólo en un borrador anterior.

Corregida preparación de la copia editable: configureCatalogFields sólo establece engineVersion3,
sin generar campos procedures/reports, reasignar órdenes ni modificar condiciones existentes.
Cualquier edición o guardado prepara el modo explícito; guardar envía la misma definición que
queda en pantalla, también ante errores, para que Probar no valide una copia heredada distinta.
Se conservan identidad,24 campos, IDs, opciones, tipos, fotos, herramientas y avisos originales.
Agregar selector de catálogo sigue siendo una acción explícita y agrega sólo el selector elegido
con su vínculo; asociar uno a No no crea otro para Sí. Quitar uno no lo regenera por nombre.

La definición cargada no se cambia sólo por abrirla. Si es heredada, muestra **Preparar relaciones
explícitas**, que modifica únicamente su copia local y marca cambios pendientes. Probar advierte
el comportamiento heredado y, cuando se responde Sí, muestra por qué la app abre ese selector.
La preparación elimina el aviso y deja sólo los campos declarados. Publicar directamente una
versión heredada también informa la retirada de selectores automáticos. Cancelar conserva su
función de recuperar la última copia cargada/guardada; no altera publicaciones existentes.

### Aplicación a Atención ciudadana

1. Desplegar la web actualizada. No requiere SQL de corrección ni una APK nueva: el backend y
   Android vigentes ya soportan motor3 con relaciones explícitas; no se modificó su runtime.
2. Abrir Atención ciudadana y pulsar Preparar relaciones explícitas. Probar el recorrido hasta
   ¿Requiere un trámite municipal? → Sí: sólo aparece Contacto y sus dependientes declarados.
3. Revisar y publicar esa versión. Publicación por el usuario, mediante CAS y permiso vigente;
   el agente no guardó/publicó un formulario real ni accedió a producción.
4. En Android actualizar cuentas y abrir una gestión nueva. Borradores anteriores conservan
   su revisión y comportamiento; no borrarlos, reinterpretarlos ni reescribir sus cuerpos.

Ensayo con la definición aportada, sólo en memoria: cambiar únicamente engineVersion a3 pasa
validateDefinition, desactiva la inferencia de ambos catálogos y genera revisión candidata
88f8ec9b1471ea88cd17d8344d00c47d4e4aa89dd4d99d5d9e3578fb08a90539; no es una publicación.

18 pruebas web/56 backend aprobadas: relaciones Si/No, integridad de la copia y contrato previo,
no inferencia, selector explícito y ausencia de snapshots fantasma. ESLint del alcance/formato
backend y build optimizado aprobados; avisos heredados de compilación conservados. Navegador
con editor real/API ficticia confirma advertencia heredada, preparación, Contacto sin selector,
guardado preparado y guardado directo: engine3, campos/fotos/herramientas intactos,0 selectores,
publish=false y versión optimista1. Sin errores de consola ni llamadas reales de publicación.
Prueba física tras publicación/descarga queda a cargo del usuario. Esto supera la conversión
histórica que materializaba automáticamente selectores por nombres reservados.

## Espacio para probar el formulario — 16/12/2026

Nueva pestaña **Probar** y botón **Probar formulario** en el editor. Diseño de escritorio de
recorrido de captura + revisión de configuración, con una columna en pantallas estrechas;
sin marco de teléfono, MUI/tema marino del DESIGN.md raíz y sin estilos globales nuevos.
Trabaja con la definición editable, incluidos cambios sin guardar; no copia ni modifica la
publicada. Las respuestas de ejemplo quedan sólo en memoria y no marcan el editor como editado.

- Preguntas normales, listas simples/múltiples y condiciones: padres alternativos y todas
  las respuestas seleccionadas deben habilitar al descendiente; un padre oculto con valores
  retenidos no habilita otros campos ni avisos. Se muestran aparte los campos aún ocultos.
- Selectores explícitos: catálogos personalizados consultan elementos activos autorizados
  mediante la API administrativa existente; selectores municipales usan elementos ficticios.
  No se ejecutan citas, trámites ni solicitudes reales. Flujos municipales implícitos heredados,
  GPS y herramientas del dispositivo siguen requiriendo validación en Android.
- Fotografías se representan con marcas de ejemplo; no abre cámara ni carga archivos. Las
  herramientas habilitadas se enumeran sin ejecutar firma, sello o cambios de domicilio.
  Los avisos muestran texto con respuestas visibles y extras ficticios, sin botones de envío.
- **Comprobar este recorrido** revisa respuestas visibles y marcas de fotografías obligatorias.
  Es independiente del diagnóstico de configuración: completar ejemplos no acredita publicación
  ni sustituye permisos, GPS, datos del municipio o la validación real de una gestión.
- Revisión automática al abrir Probar y cambiar la definición aplicada: endpoint autenticado
  de sólo lectura POST /admin/mobile-forms/:processId/validate. Mismas reglas de guardado,
  hallazgos localizados por campo/sección y enlaces para editar; no se corrige a ciegas.
  Detección de ciclos, referencias, opciones, variables, herramientas y catálogos. Máximo100
  hallazgos visibles con total/truncamiento explícitos; códigos/errores internos no se exponen.
- Estado de carga, error de red/acceso/backend pendiente de actualizar, comprobación fechada
  y reintento. Cancelación descarta respuestas de una definición/proceso anteriores. Una respuesta
  HTTP incompleta no se presenta como éxito. Cambios locales y respuestas ficticias se conservan
  ante un fallo temporal. **Reiniciar prueba** sólo vacía ejemplos y marcas de foto.
- Las reglas avanzadas escritas pero sin aplicar se advierten; no se declara válida esa edición
  ni se guarda/publica la definición anterior inadvertidamente. Aplicar reglas en cada campo
  permite comprobar de nuevo. El servidor conserva su autoridad al guardar/publicar y su CAS.

### Verificación y despliegue

16 pruebas web de simulación/catálogos aprobadas;53 Node de revisión/acciones/catálogos en
backend aprobadas. ESLint del alcance y formato backend aprobados. Build optimizado de web
en carpeta temporal aprobado; persisten avisos heredados de claves duplicadas, dependencias
compartidas y tamaño de paquetes, sin atribuir aprobación al lint global.

Navegador con editor real y API sintética: diagnóstico2→1→0 al corregir vínculos/condición,
abrir/enfocar campo desde hallazgo, reglas pendientes conservadas al cambiar de pestaña,
campos condicionados, datos y foto ficticios completos, aviso de conexión conservando respuestas,
reinicio sin alterar definición y cero peticiones de guardado/publicación. Sin errores de consola.
Anchos1280 y390: dos/una columnas y sin desbordamiento horizontal del documento. La API visual
fue simulada; las reglas/autoridad reales se comprobaron en los tests HTTP separados.

Desplegar **backend primero** y después publicar la web. No requiere SQL nuevo ni una APK.
No se publicaron formularios, se modificó producción, se enviaron mensajes o se instalaron apps.
El diagnóstico anterior de Carta invitación sigue pendiente de corrección en su definición real
por el usuario; esta sección permite localizarlo antes de guardar o publicar.

## Sí muestra Contacto y un catálogo — 8/12/2026

En preguntas Lista de opciones, Agregar selector de catálogo permite elegir una respuesta y
un catálogo activo: crea otro campo y conserva los destinos existentes. El selector múltiple
«Si se responde …, mostrar» también permite vincular campos y catálogos ya creados, sin ciclos.
Mantener la pregunta como Sí/No. Traslado local autorizado agregó Trámites municipales294 y
Reportes ciudadanos22 de Tlalnepantla/plaza8, conservando Prueba y los originales. No se
guardó/publicó Atención ciudadana.15 pruebas web, regresión backend y prueba visual aislada
aprobadas. [Contrato, uso y evidencia](../../ser0_android/docs/CATALOGOS_CONFIGURABLES.md).

## Rediseño de catálogos y respuesta del editor — 8/12/2026

Configuración/Columnas/Elementos separados, captura de elementos mediante diálogo y nombres
de plazas autorizadas. Confirmaciones distintas al crear/actualizar. Sin copia de catálogos
anteriores ni Configurar selectores en la UI; nuevos formularios usan motor3. Optimización de
clonación y renderizado de campos cerrados, manteniendo reglas/captura al reabrir.12 pruebas
web y ESLint del alcance aprobados; prueba visual aislada con40 campos, creación/captura y
confirmación aprobada. Build candidato optimizado aprobado, sin desplegar. Uso, evidencia y
compatibilidad en [guía compartida](../../ser0_android/docs/CATALOGOS_CONFIGURABLES.md).

## Catálogos genéricos y Cancelar — 7/12/2026

Nuevo módulo MANAGER → Catálogos de formularios: columnas y elementos configurables,
activación y alcance. El editor vincula selectores a un catálogo activo con condiciones y
cardinalidad. Conserva compatibilidad con trámites/reportes anteriores y Cancelar. SQL nuevo
aplicado sólo localmente con autorización; sin formularios reales publicados ni despliegue.
Uso, contrato motor3/v8, pruebas y límites en
[CATALOGOS_CONFIGURABLES.md](../../ser0_android/docs/CATALOGOS_CONFIGURABLES.md).

## Confirmación del cierre remoto — 7/12/2026

El usuario confirmó el punto de cierre remoto web presentado en el chat: publicación con URLs
públicas y acceso de Antonio al editor de formularios. Supera las reservas anteriores sobre esos
dos puntos. Es confirmación funcional del usuario, sin nueva inspección remota del agente.
El usuario pospuso el módulo de corrección de ubicación de gestiones y el reporte de cuentas
con domicilio verificado para priorizar el desarrollo de la app móvil. V011 de plaza queda
pendiente de comprobación/aplicación al retomar esos trabajos; corresponde al módulo de
ubicaciones. WhatsApp producción continúa pendiente por decisión del usuario.

> Entrada vigente (5/12/2026): [CONTEXTO_ACTUAL.md](CONTEXTO_ACTUAL.md). Guía técnica e historial del editor. Para cierre de sesión y pendientes actuales consultar el resumen; no leer toda la bitácora por defecto.

## Estado consolidado para continuar — 4 de diciembre de 2026

Este resumen prevalece sobre los apartados históricos siguientes.

- SQL local `ser0-sql2025:1434`, base `sero_central`, actualizado selectivamente a V018,
  incluida V010. Restauración temporal y ensayo previos, respaldos recuperables en
  `resguardos-locales/20261204` desde la raíz del proyecto. Asistencias y otros registros
  operativos ajenos no se importaron; datos locales, formularios, gestiones y fotos conservados.
- Menús visibles confirmados por usuario. Publicación concedida individualmente al usuario18,
  sin ampliar roles. Atención Ciudadana (proceso17, form11) publicado, versión2;24 campos y2
  fotos conservados. No repetir scripts históricos de integración/concesión sobre la activa.
- Editor web adaptable revisado por usuario. Android refresca estados y bloquea confirmaciones
  repetidas del mismo aviso. Envío manual real y estado Leído confirmados por usuario y eventos
  correlacionados en SQL. Esto no acredita por separado doble toque, offline/reconexión ni
  autorización al finalizar: esas comprobaciones siguen pendientes.
- GREEN-API vinculado; proveedor habilitado exclusivamente para prueba con plaza8 y el único
  destinatario acordado mediante `allowedRecipients`. Credenciales y configuración privadas
  fuera de Git. Cambiar de plan no elimina esa restricción del backend: ampliarla requiere
  acuerdo explícito. No iniciar nuevos envíos por continuar este contexto.
- Webhook usa conexión HTTPS TEMPORAL al filtro local3002, que reenvía sólo la ruta autenticada
  a3001. No asumir que el túnel sobreviva a un reinicio. Antes de cerrarlo restaurar los cuatro
  ajustes anteriores del proveedor y verificar restauración; procedimiento y resguardos en la
  continuidad central. En este cierre no se cambió su configuración ni se detuvo la sesión.
- Próxima etapa: preparar despliegue del backend actualizado y SQL remoto con respaldo/ensayo;
  después configurar y verificar webhook HTTPS permanente y URL Android correspondiente.
  `https://seroapi.store/sero-web/` aún devolvía404 para rutas móviles en la revisión previa;
  no hubo despliegue remoto. Compilación/Sync/Run Android siguen a cargo del usuario.
- Validación disponible:84 pruebas backend, integración SQL limitada con rollback,5 pruebas
  SQLite WhatsApp, revisión XML, ESLint del editor y build web sin minificación. Build web
  optimizado tuvo límite de memoria; no atribuirle validación de producción. No se ejecutó
  Gradle por el agente. Consultar el cierre de validaciones web para el lint global.

Detalle principal: `sero_web_backend/docs/CONTINUIDAD_BACKUP_WHATSAPP.md` desde la raíz.
Las notas de abajo son historia del proceso y pueden describir estados ya superados.

## Cierre de validaciones web — 4 de diciembre de 2026

`npm run lint` global ejecutado antes del commit: falla con4196 incidencias (4046 errores y150
advertencias) en el código existente. No se aplicó arreglo masivo. ESLint del archivo modificado
`src/scenes/mobile-forms/index.jsx --max-warnings 0` pasa; `git diff --check` pasa.
Build sin minificación previamente completado con3072MiB de heap, salida fuera del repo en
`/tmp/sero-frontend-redesign-final-build`. El build optimizado previo agotó memoria. Estos
límites quedan registrados; no equivalen a un build optimizado aprobado para producción.

## Rediseño adaptable y borrador de Atención Ciudadana — 4 de diciembre de 2026

Usuario confirmó login y menús y eligió Atención Ciudadana (proceso17, form11) para la prueba.
Su cuenta tiene concesión individual de publicación; el recurso V010 ya está asociado.

Se mejoró sólo la presentación del editor MUI en src/scenes/mobile-forms/index.jsx y
mobileForms.css, sin dependencias nuevas ni cambios en el armazón global:

- Se corrige el mínimo intrínseco de fieldset y se acotan contenedores/selectores, sin ocultar
  contenido con overflow horizontal. Cuadrículas de dos columnas pasan a una en móvil.
- Tres secciones: Campos, Fotografías y WhatsApp. Sus paneles permanecen montados al alternar,
  conservando las ediciones y el JSON avanzado aún no aplicado.
- Campos plegables numerados, con obligatoriedad, clave y controles accesibles de posición.
  El primero abre inicialmente. Se mantienen todos los controles y condiciones existentes.
- Encabezado/contexto de proceso, estados vacíos, tarjetas de fotos/avisos y ayuda para elegir
  un campo Teléfono como destinatario. Barra de guardado visible con acciones separadas.
- Confirmación de publicación y protección de cambios sin guardar conservadas.

Se avisaron los cambios concretos antes de preparar el borrador de Atención Ciudadana.
Guardado mediante ActionStore.save con revisión optimista0→1 y publish=false. Conserva24
campos, sus IDs/orden/obligatoriedad, capacidades y dos tipos de foto. Cambios específicos:
numero_whatsapp pasa de number a tel; se quita sólo la condición inalcanzable «No tiene» de
contacto, porque esa respuesta no existe entre sus opciones (WhatsApp/Email) y el validador
rechazaba el formulario. No se añaden/quitan respuestas. Se añade un aviso manual, anclado al
mismo teléfono, país52 y sin dependencias extra, con texto:

«Mensaje de prueba de Atención Ciudadana. Confirma con el gestor la información de tu atención.»

Estado verificado: draft_version1, revision publicadaNULL,0 versiones publicadas y0 avisos SQL.
El catálogo heredado no se modificó. Los borradores Android existentes conservan su copia;
no se ejecutó Gradle ni se cambiaron fotos. GREEN-API continúa false. Antes de publicar se
revisa este borrador con el usuario; publicar afectaría nuevas descargas/nuevos borradores.

Verificación: ESLint del editor y Prettier aprobados; build completo sin minificación y heap3GB
aprobado (persisten avisos anteriores de claves duplicadas/dependencias del legado). No se
atribuye build optimizado ni despliegue. Comparación AST confirma intactas las seis funciones
newField/messageVariables/change/load/save/addAction. Navegador con el componente real,
definición del catálogo y API en memoria: cinco anchos360/390/768/1024/1366 sin desbordamiento
del documento o del panel; edición, cambio de sección, fotos, condiciones, guardado y diálogo
de publicación revisados. Esta vista de comprobación no usó una sesión real ni escribió SQL.
El borrador real se guardó aparte con el almacén del backend y se leyó de vuelta validado.

Resguardos privados en erpp-ser0/resguardos-locales/20261204:
atencion-ciudadana-before-draft.json, atencion-ciudadana-proposed-draft.json y
atencion-ciudadana-draft-result.json. No guardar secretos ni registros de ciudadanos allí.

Estado al cierre del3/12/2026: usuario confirmó login después de corregir SQL del backend a
127.0.0.1:1434. Backend recibió la actualización remota y ya tiene /me/menu; la restauración
local aún no tiene estructura/funciones V010, por eso menús siguen pendientes. No implementar
fallback a menús públicos ni conceder permisos para compensarlo. El siguiente chat recibirá
la ruta del backup actualizado y debe leer
[CONTINUIDAD_BACKUP_WHATSAPP.md](../../sero_web_backend/docs/CONTINUIDAD_BACKUP_WHATSAPP.md).
Después: comprobar menús/permisos, publicación de prueba y recorrido Android. Usuario ya
tiene cuenta/número GREEN-API, vinculación sin verificar; envíos reales aún deshabilitados.
Este estado supera las notas históricas de arranque y «sin instancia» siguientes.

Arranque local corregido el3/12/2026: se creó .env.local ignorado, con API
http://localhost:3001/sero-web/api y WebSocket ws://localhost:3001/ws; Vite tomó la URL nueva.
Se detuvo la API móvil reducida del agente que ocupaba3001 y no tenía login web. El puerto
quedó libre para npm run dev del backend completo a cargo del usuario. No se cambiaron JWT,
contraseñas ni SQL; login real queda por comprobar con la sesión del usuario. Ver el apartado
de traspaso del servidor en el contrato del backend antes de combinar web/móvil (SQL1433/1434).

Módulo nuevo `/formularios-moviles`, con acceso por permiso dentro del menú MANAGER
(reubicado desde la barra superior por solicitud del usuario el7/12/2026). Requiere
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


## Herramientas opcionales — 4/12/2026

El editor incorpora un acordeón con cinco controles independientes: domicilio, verificación,
cambio de tarea sólo proceso6, sello y firma. Habilitarlos no los vuelve obligatorios. Se conservan
otras capacidades/acciones. Backend rechaza cambio de tarea fuera de Ejecución fiscal. Ningún
formulario real fue guardado/publicado durante el cambio. ESLint del archivo y build sin
minificación aprobados, con avisos heredados; no acredita build optimizado de producción.
Detalle contractual en ../../sero_web_backend/docs/MOBILE_VISIT_TOOLS.md.


## Confirmación visible de guardado/publicación — 4/12/2026

A petición del usuario, publicar correctamente abre un diálogo centrado con nombre de formulario,
versión confirmada por servidor y botón Entendido. Indica Inicio → Actualizar cuentas en Android
y conservación de la versión anterior para gestiones abiertas. Guardar borrador muestra aviso
flotante inferior durante8 segundos, cerrable, aclarando que aún no está publicado. Se mantiene
el aviso superior y el estado junto a los botones de guardado. Los avisos previos se limpian al
editar/cambiar de proceso/iniciar guardado; el éxito sólo aparece tras respuesta exitosa.
Sin cambios de captura, validación o contrato, publicaciones reales ni datos SQL. ESLint del
archivo y transformación JSX con esbuild aprobados; sin prueba visual autenticada ni build
completo nuevo (el build sin minificación anterior corresponde al incremento de herramientas).


## Azul Ser0 y catálogo activo — 4/12/2026

Usuario solicita eliminar textos/botones verdes del módulo y mostrar sólo procesos activos.
Tema local derivado de seroTheme: primary y success usan la paleta azul del logo (#254061),
incluidos botones, textos, selección, iconos y avisos/dialogos de éxito. Borde de tarjetas de
avisos también azul. El tema compartido y las demás pantallas permanecen sin cambios.
El catálogo backend admin/mobile-forms filtra dbo.proceso por activo=1; sus rutas de apertura
y guardado ya validan pertenencia a ese catálogo. Sin escrituras SQL, publicaciones ni cambios
a los formularios existentes. ESLint y transformación JSX aprobados; sin nueva prueba visual
autenticada ni build completo.


## Cierre aceptado y commits solicitados — 4/12/2026

El usuario confirmó «listo está perfecto» después de mover las herramientas al final de captura
y alinear domicilio verificado/sello, y solicitó los commits. Se registra aceptación funcional
general de los ajustes; no acredita por separado pruebas Kotlin/Gradle, finalización/envío
integral, reconexión ni todas las combinaciones de captura. Evidencia técnica y pendientes
conservados en la documentación. Sin push, despliegue, publicaciones o mensajes nuevos.


## Preparación de URLs de producción — 4/12/2026

Usuario autorizó preparación de producción y commits. Se versiona .env.production con API
https://seroapi.store/sero-web/api, WS wss://seroapi.store/sero-web/ws y REST externo previsto
en plantilla. Guardia del build rechaza destinos locales/sin TLS/credenciales. Se sustituyen
localhost incrustados de permisos/búsqueda/historial/fotos por rutas del cliente Axios común.
Desarrollo conserva su .env.local. SQL remoto pendiente de consultas de sólo lectura que
ejecutará el usuario; sin push, publicación, despliegue o cambios de configuración remota.
Guía: ../../sero_web_backend/docs/PRODUCTION_MOBILE_PREPARATION.md.

Build candidato optimizado de producción aprobado (minificación predeterminada), con las
tres URLs públicas verificadas en el bundle. Tres pruebas de configuración y ESLint del
alcance nuevo aprobados. Avisos heredados de tamaño/JSX/lottie conservados, sin despliegue.


## Pull divergente de frontend resuelto — 5/12/2026

Usuario solicitó repetir la integración realizada en backend. Rama master tenía cuatro commits
locales y un remoto (origin/master99b50e6). Árbol inicialmente limpio. Resguardo en
backup/pre-merge-20261205-ea907ae y merge4c67910 sin rebase/conflictos. App.jsx y BarraSuperior
conservan ruta/acceso a formularios móviles y agregan control de ubicaciones de Operación.
Se conserva el tema azul local del editor, avisos, herramientas y .env.production.
Configuración sólo de este repositorio: pull.rebase=false, sin preferencias globales.

Pruebas de configuración de producción3/3 y fotos de pagos válidos16/16 aprobadas; ESLint
del editor y configuración de producción aprobado. Build candidato optimizado aprobado (minificación predeterminada), salida aislada en
/tmp/ser0-production-post-merge-20261205; las tres URLs de producción verificadas en bundle.
Avisos heredados de tamaño de chunks/JSX/lottie conservados. Sin push, hosting o SQL remoto.
La funcionalidad de ubicaciones remota necesita backend correspondiente y estructura V011
de plaza; no la sustituye la migración de cuatro tablas centrales ya aplicada por el usuario.
La integración Git/pruebas no acreditan validación funcional remota de esos flujos.

## Firebase publicaba un dist anterior — 5/12/2026

Usuario reporta backend desplegado y peticiones web a localhost tras build/deploy. Inspección
local: dist/index.html seguía fechado el 4/12 a las 20:32; bundle index-3c632875.js contenía
http://localhost:3001/sero-web/api y ws://localhost:3001/ws. Los builds candidatos anteriores
se habían generado en /tmp, no en dist. No se verificó remotamente qué archivo sirve Firebase
ni se dispone del log del build que ejecutó el usuario.

Firebase Hosting ahora ejecuta npm run build -- --mode production en predeploy: regenera dist
y aborta el despliegue si falla el build o la validación existente de URLs. npm run build
reserva hasta 4096 MiB de heap para Vite, como en los builds candidatos aprobados. Desarrollo
conserva su configuración local. Desde este repositorio basta firebase deploy --only hosting;
no hace falta compilar por separado.

Build optimizado real en dist aprobado (1m33s), bundle index-9df71055.js con las tres URLs
públicas verificadas y sin destinos locales de API/WS anteriores. Pruebas de configuración
3/3 y git diff --check aprobados. Avisos heredados de JSX/lottie/tamaño conservados. Pendiente
que el usuario publique Hosting y confirme las peticiones remotas; el agente no desplegó.
