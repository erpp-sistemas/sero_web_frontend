# Correcciones de lógica de Ser0 Space

Fecha:17/12/2026. Alcance autorizado: corregir por etapas sin cambiar el diseño actual
ni afectar otros módulos. Este documento sucede a la revisión sólo visual del visor.

## Etapa 1: backend

Sesión/usuario activo/plaza asignada en las rutas del mapa, propiedad y edición compartida
de proyectos, SQL parametrizado, límites de entradas y protección de GeoServer. Usuarios
y destinatarios por plaza; el servidor decide IDs push y registra el historial. Se conserva
el proveedor, el bucket anterior y la configuración privada, sin envíos reales.
[Contrato, pruebas y límites backend](../../sero_web_backend/docs/MAPAS_WEB.md#correcciones-por-etapas--17122026).

## Etapa 2: mapa, datos y aislamiento

- Se quitaron Seguimiento de gestores y Ruta de gestor de Tools/ListTools. Sus componentes
  heredados quedan como referencia sin uso en el visor; el módulo del otro sidebar,
  sus endpoints y Android no se modifican.
- Todas las lecturas GeoServer del visor pasan por su API protegida. Los periodos incluyen
  completo el último día y la actualización conserva el rango original. Errores no se
  presentan como carga exitosa ni borran los datos anteriores; hay aviso y cierre de carga.
- `space-runtime.js` mantiene originales y filtros por instancia/fuente. Ampliar/quitar un
  filtro usa el original completo, incluso después de cambiar de herramienta. Actualizar
  otra capa no aplica filtros ajenos. Se retiraron las consultas directas desde Filtros.
- Sesión del visor por usuario/plaza, cancelación de respuestas tardías y recursos Mapbox
  liberados al salir. Borradores de polígonos/proyecto y rutas se conservan en memoria bajo
  su propietario/plaza, con recuperación de dibujo y marcadores; no se muestran en otra
  plaza. Esto conserva trabajo en la sesión abierta, no promete persistencia tras recargar
  el navegador. Guardados anteriores en SQL no se eliminan.
- No dibujar sobre cero o varias capas de puntos: se rechaza el nuevo dibujo o se recupera
  su geometría anterior al editar. Deduplicación por identidad/entidad, sin colapsar puntos
  que no tienen cuenta. Se conserva metadata al editar o renombrar y se sincroniza el
  almacén de polígonos con Redux. Los datos congelados no se mutan al rehabilitar puntos.
- Selección segura de geometrías propias, validación de coordenadas y JSON de propiedades
  tolerante a valores inválidos. Fallos WebGL tienen aviso/reintento sin romper los controles.

## Etapa 3: herramientas y proyectos

- Notificación valida antes de activar carga, selecciona con el evento recibido y siempre
  finaliza carga ante errores. Envío masivo limitado a usuarios activos de la plaza actual;
  selección individual por IDs resueltos por servidor. No hay registro duplicado desde web.
- Guardado/edición valida identidad y mantiene formulario y campos si falla; el nombre y
  estado guardado sólo se actualizan con respuesta exitosa. Se serializa una copia para
  conservar puntos/marcadores locales. Descripciones/nombres respetan columnas existentes.
- Carga de proyectos por plaza, JSON/arreglos comprobados antes de dibujar, paginación
  acotada al filtrar y recuperación de fallos de consulta. Compartir usa destinatarios de
  la plaza y sólo el propietario puede conceder edición de su proyecto.
- Calor valida capa, mantiene su referencia propia al cambiar de herramienta, conserva
  puntos aislados y elimina recursos parciales si falla. Quitar restaura la capa original.
- Buscar usa la cuenta completa y coincidencia exacta, sólo al presionar Buscar o Enter.
  No recorre datos al escribir; procesa por bloques al confirmar y permite hasta100
  resultados de la capa visible con selección en el mapa. Exportar proyecto descarga
  GeoJSON local; ya no ejecuta Guardar ni escribe SQL.

## Aislamiento y comprobaciones

No se modifican armazón, tema, CSS del visor, reducers globales, rutas/controladores de
Seguimiento, SOS, Soporte, Android, formularios dinámicos, GPS de gestiones ni domicilios.
Las guardias nuevas van en rutas exactas de Space y no interceptan otros módulos.

- 113 pruebas backend aprobadas con mocks, incluidas las regresiones de los otros módulos.
- 73 pruebas web aprobadas, incluidos12 escenarios de runtime de Space.
- Compilación final optimizada aprobada en2m18s, heap3072MiB, salida temporal
  `/tmp/space-corrections-reviewed-build`. Conserva avisos heredados de Browserslist,
  claves JSX duplicadas, Lottie, importación mixta de ExcelJS y tamaño de chunks.
  El build no publica ni sustituye el despliegue del usuario.
- Integración de componentes reales y Redux con API/Mapbox simulados: cargar capa,
  contar puntos sin cuenta, cambiar de plaza sin mezclar polígonos, recuperar borrador,
  retirar las dos herramientas, aplicar/quitar filtro tras desmontaje, rechazar notificación
  incompleta sin enviar/bloquear, Buscar, error de guardado con campos conservados,
  reintento sin mutar puntos y exportación sin guardar. Sin errores de React.
- Los nuevos helpers/cliente API pasan ESLint sin incidencias. Los componentes heredados
  modificados quedan sin errores y con8 avisos de dependencias de hooks, sin silenciarlos.
  No equivale a aprobar lint global. Formato backend del alcance y git diff check aprobados.

## Límite remoto y publicación

El destino antiguo de Morelia respondió CERT_HAS_EXPIRED. El usuario aportó después
`https://geo.erpp.shop`: las70 URLs del catálogo SQL local se ajustaron únicamente en su
origen, con respaldo y sin cambiar frontend ni protecciones. Capabilities confirma64 capas
y una consulta limitada real de Morelia pasa por el proxy con TLS estricto. Quedan seis
capas no publicadas en GeoServer; [IDs, evidencia y alcance local](../../sero_web_backend/docs/MAPAS_WEB.md#destino-https-del-catálogo-actualizado--17122026).
No se acreditan recepción de notificaciones ni recorrido completo autenticado; producción
no se modificó.

Backend y web deben publicarse coordinados por el usuario: el envío nuevo requiere plaza y
el historial se guarda en servidor. No se necesitan migraciones para el cambio. No se hizo
push, despliegue, grants ni envíos reales durante estas correcciones.

Cierre para commits (17/12): usuario autorizó commits separados de backend y frontend
con estas correcciones, pruebas y documentación. Comprobaciones de diferencias aprobadas;
se conserva la evidencia de validación anterior, sin repetir el build al registrar los commits.

## Ajuste de topbar y búsqueda por cuenta — 17/12/2026

Antes de los commits del paquete SQL, el usuario solicitó quitar la franja inferior del
encabezado y evitar que Buscar procese mientras escribe. El mapa usaba un inicio fijo de64px
frente a los56px reales del topbar, que además conservaba margen inferior. El visor ahora
usa `medidas.barra` y el encabezado elimina el margen únicamente cuando está en el mapa;
las otras pantallas conservan el margen anterior.

Buscar conserva la cuenta como texto (incluidos ceros iniciales), compara exactamente el
campo `cuenta` y se ejecuta mediante botón o Enter. Al editar o cambiar de capa se limpian
resultados anteriores; una búsqueda en curso se invalida también al desmontar o cambiar de
fuente/mapa. El recorrido cede al navegador cada2000 entidades y termina a los100 resultados,
sin recorrer todos los campos ni buscar durante cada render. La selección conserva la
información lateral y el acercamiento al punto. No cambian backend, SQL, filtros ni permisos.

Comprobaciones del ajuste: integración con componentes/Redux reales y API/Mapbox simulados
aprobada. Se comprobó cero lecturas de cuentas al teclear, coincidencia exacta con ceros
iniciales (sin aceptar prefijos), envío con Buscar y Enter, limpieza al editar, selección
del punto y ausencia de errores React. Encabezado termina en56px y mapa inicia en56px,
con margen0. Revisión visual a1280px/375px sin desbordamiento del formulario; las regresiones
de filtros, proyectos y exportación del mismo recorrido siguen pasando. Runtime de Space
aprobado; ESLint de Buscar/topbar sin incidencias y visor con0 errores/2 avisos heredados
de hooks. Sin consultas GeoServer reales, envíos ni SQL. No se hicieron nuevos commits.

Compilación optimizada del ajuste aprobada en2m43s, salida temporal
`/tmp/space-search-topbar-build`; conserva los avisos heredados de Browserslist, claves JSX
duplicadas, Lottie, importación mixta de ExcelJS y tamaño de chunks. Diff check aprobado.

## Regreso a Ser0 Space — 17/12/2026

Botón «Volver a Ser0 Space» en el topbar antes del título del mapa, movido desde el
panel lateral por indicación posterior del usuario. Flecha y enlace interno a `/map-list`,
con texto en escritorio y sólo flecha en pantallas pequeñas; nombre accesible y título
conservados, altura mínima40px. No aparece en otros módulos ni se duplica en el sidebar.
Disponible aunque el catálogo esté cargando o falle. Usa navegación
React Router y la limpieza/recuperación de borradores existente; no recarga toda la web ni
cambia el resto de módulos. Sin backend, SQL, commits ni despliegue.

Validación: integración local con API/Mapbox simulados para regreso desde panel expandido
y contraído, liberación del mapa y recuperación del borrador. Contraste marino conservado,
sin errores React; capturas a1280px/375px. ESLint:0 errores y1 aviso previo de hooks.

Compilación optimizada final aprobada, salida temporal `/tmp/space-return-button-build`;
persisten los avisos heredados de compilación ya documentados. Diff check aprobado.

Tras mover el botón al topbar: integración simulada y revisión visual en escritorio/móvil
aprobadas; botón único dentro de header, antes del título, con regreso correcto a la lista.
Compilación optimizada aprobada en `/tmp/space-topbar-return-build`, con los avisos heredados
ya documentados. Lint sin errores nuevos y diff check aprobado; sin nuevos commits.

Cierre para commit (17/12): usuario autorizó registrar estos ajustes y el paquete SQL
en commits separados. Build e integración finales aprobados; lint de Buscar/topbar sin
incidencias, visor con2 avisos heredados. `npm run lint` global repetido:4073 incidencias
(3926 errores y147 avisos); no aprobado, sin ampliar cambios a módulos ajenos.
Se conserva esa deuda, sin aplicar fixes globales. Sin push, despliegue ni ejecución SQL.
