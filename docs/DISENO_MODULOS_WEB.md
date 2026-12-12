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
