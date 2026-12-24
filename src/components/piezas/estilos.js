// S13-3: estilos de la tarjeta y de las tablas que van dentro de una (ver ./index.jsx y docs/DESIGN.md).
import { colores, esquinas, letra, sombras } from '../../tema/nombres'

// Aspecto de toda tarjeta sobre el lienzo.
export const estiloTarjeta = { bgcolor: colores.tarjeta, border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, boxShadow: sombras.tarjeta }
export const RELLENO = { xs: 2, md: 2.5 }
// Márgenes negativos: para que algo dentro de la tarjeta llegue a sus orillas.
export const ORILLA = { xs: -2, md: -2.5 }

// --- Tablas dentro de una Tarjeta: llegan a sus orillas y solo las separa una línea. Cada celda pinta su propia línea
// (`separate`): con las líneas compartidas, una columna fija tapa las de algunas filas.
export const tablaEnTarjeta = { mx: ORILLA, width: 'auto', borderTop: `1px solid ${colores.linea}`, borderBottom: `1px solid ${colores.linea}`, overflowX: 'auto', borderRadius: 0, '& table': { borderCollapse: 'separate', borderSpacing: 0 }, '& tr > :first-of-type': { pl: RELLENO }, '& tr > :last-child': { pr: RELLENO }, '& tbody tr:last-of-type > td': { borderBottom: 'none' } }
// Al lado de otra cosa (una gráfica) queda dentro del margen de la tarjeta; debajo de ella (pantallas angostas), llega a sus orillas.
export const tablaAlLado = { ...tablaEnTarjeta, mx: { ...ORILLA, lg: 0 }, '& tr > :first-of-type': { pl: { ...RELLENO, lg: 1.25 } }, '& tr > :last-child': { pr: { ...RELLENO, lg: 1.25 } } }
// Si es lo último de la tarjeta, sigue su esquina.
export const tablaAlFinal = { ...tablaEnTarjeta, mb: ORILLA, borderBottom: 'none', borderBottomLeftRadius: esquinas.tarjeta, borderBottomRightRadius: esquinas.tarjeta }

// Densidad compacta (fila de 32 px, 13 px); encabezado de 12 px.
export const compacta = { '& td, & th': { height: 32, py: '6px', px: '12px' }, '& th': { fontSize: letra.nota }, '& tbody tr:last-of-type > td': { borderBottom: 'none' } }

// Columnas fijas al desplazar de lado (si la tabla no cabe, la cuenta o el nombre y la acción principal siguen a la vista).
// En teléfono solo se fija la izquierda: las dos juntas taparían toda la tabla.
// La fila lleva `filaSolida`: la celda fija hereda su fondo, también bajo el mouse y elegida, en los dos temas.
export const filaSolida = { bgcolor: colores.tarjeta }
// Con filas de alto fraccionario, el fondo de una celda fija taparía la línea de la fila de arriba: su primer pixel es transparente.
const dejaVerLaLinea = { backgroundClip: 'padding-box', borderTop: '1px solid transparent' }
export const fijaIzquierda = { position: 'sticky', left: 0, zIndex: 1, bgcolor: 'inherit', ...dejaVerLaLinea, boxShadow: `inset -1px 0 0 ${colores.linea}` }
export const fijaDerecha = { position: 'sticky', right: { xs: 'auto', sm: 0 }, zIndex: { xs: 0, sm: 1 }, bgcolor: 'inherit', ...dejaVerLaLinea, boxShadow: { xs: 'none', sm: `inset 1px 0 0 ${colores.linea}` } }
const encabezadoFijo = { zIndex: 3, bgcolor: colores.banda }
export const fijaIzquierdaEncabezado = { ...fijaIzquierda, ...encabezadoFijo }
export const fijaDerechaEncabezado = { ...fijaDerecha, ...encabezadoFijo, zIndex: { xs: 2, sm: 3 } }
