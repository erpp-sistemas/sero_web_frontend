# Navegación web

Actualizado: 9/12/2026.

## Ser0 Space en el menú lateral

Por solicitud del usuario se retiró de BarraSuperior el botón Apps que desplegaba
Inicio, mapa y WhatsApp. El acceso a /map-list pasa al grupo **Ser0 Space**, opción
**Mapa de plazas**, con icono de mapa. También aparece en el buscador de pantallas,
que recibe las mismas opciones que el menú lateral, y en el panel móvil del menú.

Armazon agrega este grupo junto a los accesos comunes. Conserva el alcance anterior
(el acceso Apps era general para usuarios autenticados) y filtra entradas heredadas
con ruta map-list o /map-list para no mostrar duplicados. No se modificaron rutas,
consultas de plazas, permisos, datos ni la pantalla de mapas.

Implementación en src/components/armazon/Armazon.jsx y BarraSuperior.jsx.
ESLint del alcance, transformación JSX de ambos archivos con esbuild y git diff --check
aprobados. Se intentó build candidato sin minificación con heap limitado a1024MiB para
contener el consumo tras el cierre anterior por memoria: Vite alcanzó ese límite de heap
durante transformación y no terminó. No se aumentó memoria ni se repitió el build completo.
No se declara build global aprobado; pendiente del usuario al disponer de memoria.
Sin despliegue ni aceptación visual del usuario.


## Revisión del pull — 11/12/2026

Merge41bf877 conserva las rutas móviles/web locales y los cambios de navegación al integrar
origin/master89a4b86: campana presente y Apps retirado del topbar. Las rutas nuevas de Operación
se conservaron. Transformación JSX de App/BarraSuperior y del resto de archivos entrantes,
imports relativos y ESLint de BarraSuperior aprobados. No acredita build global, revisión
visual o preparación SQL de los módulos del otro desarrollador. No se modificó código fuente.


## Diseño de Ser0 Space — 17/12/2026

Se rediseña sólo la entrada `/map-list`, en `src/scenes/maps/index.jsx`:
encabezado con jerarquía SERO, contador de plazas, cuadrícula de una/dos/tres
columnas, logotipos contenidos sin recorte y alternativa de inicial cuando falta
la imagen. La tarjeta completa es un enlace con foco visible y nombre accesible;
la acción Abrir mapa usa texto y flecha, sin botones rellenos repetidos.
TemaModulosSero aplica Inter Tight, marino, superficies claras, radios de 4px
y bordes sin sombras. No se añaden filtros de contexto propios.

Se agregan esqueletos de carga, error con reintento, sin acceso (401/403 o sesión
sin usuario) y estado sin plazas. Se utiliza la función existente de `src/api/place`
en lugar del servicio que absorbía errores, para diferenciar estos estados. Se
conservan endpoint, identificador de usuario, orden de respuesta y destino
`/map/:place_id`. Las respuestas de solicitudes anteriores se ignoran al cambiar
de usuario o desmontar; no se muestran plazas de la sesión previa mientras carga.
No cambia el visor de mapas, contratos, permisos, asignaciones ni datos.

ESLint del archivo sin incidencias y `git diff --check` aprobados. Build optimizado aprobado en 2m34s con heap de 3072MiB, salida candidata
en `/tmp/ser0-space-design-build`. Persisten avisos heredados de Browserslist,
claves JSX duplicadas, Lottie, importación mixta de ExcelJS y tamaño de chunks.
No acredita lint global. Sin despliegue ni recorrido visual autenticado; la
aceptación funcional del usuario no se deduce de la revisión de código.


## Lista de plazas y recuperación de errores — 17/12/2026

Por preferencia del usuario, la versión vigente sustituye la cuadrícula anterior por
una lista MUI: logotipo de56px contenido, nombre adaptable, descripción y acción de
texto con flecha. Toda la fila abre la misma ruta y conserva foco visible. En móvil
se omite sólo el texto redundante de la acción; se mantienen flecha y nombre accesible.
Los esqueletos siguen la forma de las filas. Sin filtros de contexto adicionales.

`map.service.js` propaga las fallas de consulta y rechaza respuestas que no sean listas.
SidebarMap conserva arreglos en su estado, captura errores, ofrece reintento y distingue
carga, sin servicios/capas, sin permiso y catálogo no disponible. Se ignoran respuestas
anteriores al cambiar de plaza/desmontar, se limpia el nombre del servicio previo y se
protege la reapertura del menú sin servicio seleccionado. Al fallar o quedar vacío,
el panel se abre también en móvil para hacer visible el aviso. No se cambia la carga
de geometrías, herramientas de mapas ni sus contratos.

La causa de los404 reportados se reprodujo en SQL **local**, sólo con lecturas:
[diagnóstico y límites](../../sero_web_backend/docs/MAPAS_WEB.md). El aviso estructurado
de catálogo requiere el backend corregido; con el404 anterior se muestra el aviso
normal de error y el mapa tampoco debe bloquearse.

Revisión visual sintética aprobada con los componentes reales y respuestas simuladas:
lista vertical de tres plazas, sin desbordamiento a375px,404 heredado sin bloqueo,
503 específico,403,200 vacío, respuesta inválida y recuperación mediante Reintentar.
Sin errores de React. No equivale a recorrido autenticado ni habilitación SQL real.
Capturas temporales en `/tmp/ser0-space-list-desktop.png` y
`/tmp/ser0-space-list-mobile.png`.

Lint comparado contra HEAD: entrada de plazas sin incidencias; map.service conserva
dos errores previos por variables no usadas en guardado de proyectos y SidebarMap
conserva tres advertencias previas de hooks (antes cuatro). Sin incidencias nuevas;
no se declara lint completo del alcance aprobado ni se silencian avisos heredados.
`git diff --check` aprobado en ambos repositorios. Build optimizado aprobado en3m22s con heap de3072MiB, salida temporal en
`/tmp/ser0-space-list-build`; conserva avisos heredados de Browserslist, claves
JSX duplicadas, Lottie, importación mixta de ExcelJS y tamaño de chunks. El ajuste
final de apertura del panel vacío en móvil se verificó después mediante transformación
JSX y el recorrido visual sintético; no se repitió el build global por esa línea.
Sin despliegue ni aceptación funcional nueva.


Restauración posterior autorizada por el usuario (17/12): catálogo SQL local
recuperado desde su backup, con2 servicios y7 capas de Morelia comprobados bajo la
identidad de API. [Evidencia](../../sero_web_backend/docs/MAPAS_WEB.md#restauración-local-autorizada--17122026).
Supera el diagnóstico de catálogo ausente; no equivale a validar GeoServer ni
el recorrido visual autenticado del mapa.


Cierre para commit (17/12): `npm run lint` global ejecutado, con4195 incidencias
(4045 errores y150 avisos). No aprobado; se mantiene la comparación del alcance
sin incidencias nuevas descrita arriba. El usuario solicitó los commits de la mejora;
no se modifican módulos ajenos para resolver deuda global.
