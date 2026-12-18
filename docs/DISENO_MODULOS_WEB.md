# Diseño de módulos web

Revisión: 12/12/2026. Referencia única de esta revisión:
[DESIGN.md de la raíz de erpp-ser0](../../DESIGN.md).

Alcance exclusivamente visual de Formularios móviles, SOS, Soporte, Seguimiento,
Servicios Públicos y Dispositivos. `TemaModulosSero` deriva del tema SERO y se aplica
localmente, incluidos diálogos y menús. No altera el tema del legado o de la campana.

## Correcciones

| Módulo | Ajustes de presentación |
| --- | --- |
| Formularios móviles | Título 30/300, secciones ligeras, radios de 4px, bordes de la paleta y eliminación de sombras de tarjetas y barra de guardado. Éxito vuelve al verde de texto accesible. |
| SOS | Encabezado tinta con etiqueta de módulo; atención como acción de texto en las filas; selección con fondo marino suave y línea lateral; acciones adaptables y folio en mono. Se conserva el rojo semántico de emergencia. |
| Soporte | Radios de 4px, peso máximo 500, superficies de la paleta, folios en mono y conversación como acción de texto. Jerarquía del botón superior según sección para que el envío o alta sea la acción destacada. |
| Seguimiento | Etiqueta de módulo, ancho y filtros adaptables, tabla delimitada; puntos marinos o verde de éxito con borde tinta y selección de mayor tamaño. La lista conserva la descripción textual de cada estado. |
| Servicios Públicos | Etiqueta de módulo, ancho máximo 1320px, folios en mono y colores semánticos de estados, también en diálogos. |
| Dispositivos | Título y sección con jerarquía SERO, etiqueta de módulo, descripción secundaria, tabla delimitada, identificadores en mono y acciones destructivas de texto rojo. |

Común: Inter Tight, cifras tabulares, controles de al menos 40px, tarjetas sin
sombras, encabezados de tabla ligeros y estados con texto y fondos suaves.

## Límite del cambio

Se conservan captura, validaciones, guardado, publicación, permisos, solicitudes,
filtros, actualización automática, UUID, borradores, fotos e historial. Los selectores
de contexto actuales permanecen en su sitio: trasladarlos al armazón y convertir
filtros manuales a automáticos implicaría cambios de comportamiento fuera del alcance
autorizado. No se sustituyeron los flujos actuales del editor por otra estructura.

No se ejecutó Gradle, SQL ni despliegue. La revisión visual autenticada y la aceptación
funcional del usuario no se deducen de las comprobaciones de código.

## Comprobaciones

- ESLint de las seis pantallas, mapa de Seguimiento y tema compartido: aprobado sin avisos.
- Cinco archivos de regresión existentes (formularios/catálogos, Soporte, SOS,
  Seguimiento y Servicios Públicos): aprobados.
- Comparación de sintaxis de las seis pantallas frente a HEAD: manejadores de eventos
  y llamadas a useEffect/useCallback/useMemo conservados. El mapa sólo añade datos
  de selección para su representación visual.
- Build optimizado aprobado en 3m8s con heap de 3072MiB, salida candidata en
  `/tmp/sero-six-modules-design-build`; no sustituye `dist` ni publica.
  Persisten avisos heredados de claves duplicadas, Lottie, Browserslist,
  importación mixta de ExcelJS y tamaño de chunks. No acredita lint global.
- `git diff --check`: aprobado. Sin recorrido visual autenticado nuevo.

El usuario aceptó los ajustes y solicitó el commit el 12/12/2026. Antes del commit
se ejecutó lint global: 4194 incidencias (4044 errores y 150 avisos) en el legado,
sin incidencias en los archivos de este cambio. No se corrigieron módulos ajenos.
Esta aceptación general no acredita un recorrido autenticado adicional ni despliegue.


## Visor de mapa de plaza — 17/12/2026

Por instrucción del usuario, esta revisión se limita a presentación, sin cambios de
lógica. Alcance: SidebarMap, InformacionSidebar, escena map, Tools y ListTools, con
estilos locales en `src/scenes/map/mapa-plaza.css` y TemaModulosSero alrededor del
visor/panel. No se modifica el armazón de otras pantallas.

- Panel lateral en banda clara, secciones blancas con bordes finos y títulos ligeros.
- Servicios con iconos marinos y nombre accesible; Layers se presenta como Capas.
- Botones de capas legibles, foco visible y selección en marino suave.
- Información alineada a la izquierda, con texto que admite nombres/valores largos.
- Controles flotantes blancos sin sombras, iconos marinos y peligro rojo semántico.
- Diálogo de herramientas claro, con opciones de 3 columnas en escritorio y 2 en móvil.
- Tipografía Inter Tight con respaldo del sistema, pesos 300/400/500 y radios de 4px.

Se conservan manejadores, estados, efectos, cargas, fechas, filtros, geometrías,
exportación, guardado y permisos. Los cambios dentro de manejadores son únicamente
referencias de color para iconos, resaltado de botones y marcador seleccionado.
Los colores del catálogo, mapa base, polígonos de dibujo y mapa de calor no cambian,
para preservar su significado actual. No se reestructura la lógica de los diálogos
ni se alteran sus formularios. Sin backend, SQL, configuración privada o despliegue.

Comprobaciones:

- Comparación de AST de los cinco componentes contra HEAD: cuerpos anteriores al
  JSX retornado idénticos, normalizando sólo tokens de color y lecturas del tema
  retiradas de presentación. Los 18 manejadores de eventos del JSX son idénticos.
- Lint comparado contra HEAD: 16 incidencias actuales frente a 17 previas, sin nuevas
  reglas infringidas. SidebarMap conserva 3 avisos (el del marcador ya no menciona
  colors); map 5, Tools 6, ListTools 1 e InformacionSidebar 1. Son deuda heredada;
  no se declara lint del alcance aprobado ni se silencian reglas.
- Revisión visual sintética con panel, información y herramientas reales, datos
  simulados y sin servicios geográficos externos: fondo claro, tarjetas sin sombras,
  resaltado de capa, herramientas en 3/2 columnas y diálogo sin desbordamiento a 375px.
  Sin errores de React. Capturas en `/tmp/ser0-map-design-desktop.png`,
  `/tmp/ser0-map-design-tools.png` y `/tmp/ser0-map-design-mobile-tools.png`.
- Build optimizado aprobado en 2m28s, heap de 3072MiB y salida temporal en
  `/tmp/ser0-map-visual-design-build`. Persisten los avisos heredados de Browserslist,
  claves JSX duplicadas, Lottie, importación mixta de ExcelJS y tamaño de chunks.
  `git diff --check` aprobado. Sin despliegue.

La revisión simulada no acredita el recorrido autenticado ni la carga real de
geometrías/GeoServer. No se ejecutan nuevas validaciones físicas ni se modifica
el funcionamiento actual por incidencias ajenas de los componentes heredados.


Cierre para commit (17/12): el usuario aceptó la mejora visual y solicitó el commit.
`npm run lint` global ejecutado: 4194 incidencias (4044 errores y 150 avisos).
No aprobado; se conserva la comparación del alcance descrita arriba. No se modifican
módulos ajenos ni se silencian reglas para resolver deuda global.


## Ventanas de herramientas del mapa — 17/12/2026

Por instrucción del usuario, se ajustan sólo colores y presentación de las ventanas
internas. Estilos en `src/components/map/css/tool-windows.css`, importados desde el
CSS local del visor. Continúa aplicándose TemaModulosSero del mapa.

- Rutas, seguimiento, notificación y filtros: campos blancos con bordes legibles,
  tipografía común, grupos adaptables y acciones principales marinas. Cancelar se
  muestra como secundaria y las acciones de retiro/detención conservan rojo semántico.
- Cambio de color y mapa de calor: presentación de selector/paleta y acciones;
  colores disponibles, colores de geometrías y cálculo de calor sin cambios.
- Proyectos y compartir: tarjetas claras, acciones de fila de texto y paginación;
  búsqueda, destinatarios, edición, carga y guardado conservan sus reglas actuales.
- Polígonos, guardar proyecto y configuración de gráfica: paneles centrados con
  ancho máximo, bordes finos y contenido desplazable. La tabla conserva desplazamiento
  horizontal en móvil y el AG Grid recibe sólo variables visuales de la paleta.
- Ventanas flotantes de gráficas: marco y encabezado claros; sin cambios de series,
  cálculos, arrastre, tamaño o interacción del gráfico.
- Confirmaciones, selección de fechas y aviso de generación: los tres componentes
  compartidos aceptan únicamente la prop visual opcional className. Los llamadores
  del mapa asignan la clase local; los otros usos conservan sus estilos anteriores.
- Mensajes de estado con fondos suaves y colores semánticos, iconos que heredan el
  color de su acción, foco visible y controles de al menos 40px.

Se conservan estados, efectos, eventos, campos y tipos de control, opciones, valores,
validaciones, publicaciones/envíos, filtros, permisos, datos/recibos y consultas.
No se habilitan herramientas ocultas ni se agrega funcionalidad a opciones existentes.
Las únicas sustituciones antes del JSX son los dos colores de resaltado de campos
en Filtros y las clases de presentación de Message. Sin backend, SQL ni despliegue.

Comprobaciones:

- Comparación AST de 23 componentes contra HEAD: cuerpos de lógica conservados,
  normalizando únicamente los colores de resaltado; las 349 propiedades de
  funcionamiento del JSX permanecen idénticas (eventos, valores, condiciones de
  controles, datos y callbacks). La prop opcional className es sólo de presentación.
- ESLint comparado en los 23 componentes: 258 incidencias previas y actuales,
  sin incidencias nuevas. Se conserva deuda heredada sin silenciar reglas;
  no se declara lint del alcance ni global aprobado.
- Revisión visual sintética de 12 ventanas a 1280px y 375px: paneles claros, formularios
  sin desbordamiento horizontal, tabla desplazable y resaltado de filtros. Componentes
  reales con datos simulados, servicios de escritura/envío bloqueados y sin llamadas
  geográficas reales. No acredita aceptación funcional ni recorrido autenticado.
  Capturas temporales: `/tmp/ser0-tool-{route,notification,projects,dates,polygons}-{1280,375}.png`.
- Verificación de aislamiento aprobada: ModalQuestion sin la clase local conserva
  ancho y tipografía anteriores, y con ella usa el estilo del mapa.
- Build optimizado aprobado en 2m9s, heap de 3072MiB, salida temporal en
  `/tmp/ser0-tool-windows-build`. Persisten avisos heredados de Browserslist, claves
  JSX duplicadas, Lottie, importación mixta de ExcelJS y tamaño de chunks.
- `git diff --check` aprobado. No se repiten pruebas físicas ni validaciones remotas.


Cierre para commit (17/12): el usuario aceptó el diseño de las ventanas y solicitó
el commit. `npm run lint` global ejecutado: 4194 incidencias (4044 errores y 150 avisos).
No aprobado; el alcance conserva las 258 incidencias previas, sin nuevas.
No se modifican módulos ajenos ni se silencian reglas para resolver deuda global.


Las correcciones funcionales posteriores autorizadas por el usuario se documentan en
[SER0_SPACE_CORRECCIONES.md](SER0_SPACE_CORRECCIONES.md). Conservan los estilos de esta
revisión y retiran Seguimiento/Ruta de gestor sólo de las herramientas de Ser0 Space.

Ajuste posterior (17/12): la unión entre topbar y mapa usa la altura compartida de56px,
sin margen inferior en esa ruta; evita la franja de fondo anterior.
[Alcance y comprobaciones](SER0_SPACE_CORRECCIONES.md#ajuste-de-topbar-y-búsqueda-por-cuenta--17122026).
