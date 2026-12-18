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

## Filtros y botón de herramientas — 17/12/2026

El usuario reportó que, tras aplicar/quitar filtros, el acceso a herramientas se veía
bloqueado hasta hacer clic en el mapa. `isStyleLoaded()` cambia temporalmente al actualizar
fuentes; evaluarlo como prop disabled durante el render dejaba esa prop desactualizada al
terminar la carga, sin un nuevo estado React. Tools ahora conserva qué instancia terminó
su inicialización, sincroniza eventos load/idle y retira sus listeners al cambiar de mapa
o desmontarse. Una actualización de datos no vuelve a deshabilitar el acceso ya listo;
un mapa inexistente/nuevo aún no inicializado sigue protegido.

Los valores múltiples nativos podían perder el resaltado al cambiar de foco, aunque el
estado de filtros conservara su selección. Se sustituyeron por Autocomplete MUI múltiple
con casillas y etiquetas persistentes; cada campo mantiene sus valores por separado,
permite buscar opciones, elegir sin Ctrl y quitar un valor individual o vaciar sólo ese
campo. En esta etapa se limitaban a100 las opciones coincidentes; ese límite quedó
superado el18/12 por la corrección documentada abajo. Las etiquetas se conservan. Actualizaciones funcionales de estado evitan
sobrescribir campos anteriores. La selección de campos ahora usa aria-pressed y color
calculado desde estado, sin modificar elementos DOM por ID; limpiar selección retira
los valores anteriores. Se conserva combinación OR dentro de un campo y AND entre campos,
y restauración de los datos originales al quitar filtros. CSS nuevo aislado a los selectores
de filtros, sin diseño global, backend, SQL, otros módulos, commits ni despliegue.

Comprobaciones: lint de Filtros/Tools sin errores ni avisos; runtime aprobado. Integración
con componentes/Redux reales, API/Mapbox simulados y CSS de utilidades: selección de dos
campos conservada al cambiar el foco, varios valores sin Ctrl, retiro individual sin alterar
el otro campo y filtros combinados correctos. Fuente simulada invalida temporalmente
isStyleLoaded al hacer setData; acceso a herramientas permanece habilitado y abre al primer
clic tras aplicar/quitar, sin clic previo en mapa. Se restaura el conjunto original al quitar.
Regresiones de borradores/plazas, búsqueda, proyectos, exportación y navegación aprobadas;
sin errores React. Revisión visual a1280px/375px sin desbordamiento del formulario.
No acredita validación funcional en producción ni usa datos/envíos reales.

Cierre de comprobaciones:11 entradas de la suite web aprobadas (`tests/*.test.mjs`),
compilación optimizada final aprobada en2min, salida temporal `/tmp/space-filter-ux-build`.
Conserva los avisos heredados de Browserslist, claves JSX duplicadas, Lottie, importación
mixta de ExcelJS y chunks. Diff check aprobado. Sin nuevos commits.

Cierre para commit de filtros (17/12): usuario autorizó registrar estas correcciones.
Filtros/Tools vuelven a pasar lint sin incidencias; se conserva build/integración/suite web
aprobados. Lint global repetido:4073 incidencias heredadas (3926 errores/147 avisos),
sin variación respecto al cierre anterior; no aprobado y sin cambios fuera del alcance.
Sin push, ejecución SQL ni despliegue.

## Valores completos y servicio activo — 18/12/2026

Usuario reportó opciones faltantes al filtrar colonia de Recaudación predial vencida y
otros campos. El catálogo de valores se construía completo desde `sourceData`, pero
`createFilterOptions({ limit: 100 })` recortaba el desplegable a las primeras100 opciones
coincidentes. Se retiró ese límite: todos los valores únicos de los datos originales
cargados están disponibles para recorrer/seleccionar, y la búsqueda sigue actuando sobre
el catálogo completo. El texto de ayuda muestra seleccionados/total disponible. No se
cambian consultas GeoServer, fechas, maxFeatures del catálogo ni protecciones; esto no
promete valores de entidades que no forman parte de la capa cargada.

Servicio activo: fondo marino e icono blanco con borde marino, hover más oscuro y
aria-pressed para expresar selección. Los inactivos conservan fondo blanco e icono gris.
Se sustituyó la modificación manual del color del icono por presentación derivada de
`idServicioActivo`; la selección inicial de Cartografía también registra ese estado.
Al contraer/abrir el panel se conserva el servicio vigente. No cambian servicios ni capas
asignados, visibilidad propia de geometrías, permisos, backend u otros módulos.

Comprobaciones:11 pruebas web aprobadas; Filtros sin incidencias ESLint y SidebarMap con
0 errores/1 aviso heredado de hooks. Integración de componentes/Redux reales con API/mapa
simulados:251 opciones de colonia y251 de cuenta, selección de la última opción, búsqueda
sin perder el otro campo, opciones completas incluso con fuente filtrada y restauración
al quitar filtro. Servicio inicial marcado, cambio de activo y contraste del hover
comprobados; sin errores React. No acredita recorrido con datos productivos. Sin SQL,
envíos, commits ni despliegue.

Compilación final aprobada en2m17s, salida temporal `/tmp/space-all-values-build`, después
de una primera compilación interrumpida con SIGTERM143 (sin afirmar causa). Evidencia final:
`/tmp/space-all-values-build-retry.log`. Conserva avisos heredados de Browserslist, claves
JSX duplicadas, Lottie, ExcelJS mixto y chunks. Diff check aprobado.

Cierre para commit (18/12): usuario autorizó registrar valores completos de filtros y
servicio activo. Se conservan build, integración y11 pruebas aprobadas. Lint del alcance
repetido:0 errores,1 aviso heredado en SidebarMap; global:4073 incidencias heredadas
(3926 errores/147 avisos), sin variación respecto al cierre anterior y no aprobado.
Backend sin cambios pendientes; no requiere nuevo commit. Sin push ni despliegue.
