// S13: los valores REALES del tema de la hoja, para lo que no entiende variables de CSS: ECharts y Mapbox.
// En lo demás se usan los nombres de ./nombres.js. `letra` va en px (número) y `mapa` es el estilo de Mapbox.
import { useHoja } from './hojas'
import { temas } from './tokens'

const reales = (t) => ({ ...t.colores, letra: t.letra, esquinas: t.esquinas, fuente: t.fuentes.texto, mapa: t.mapa })
const VALORES = { claro: reales(temas.claro), oscuro: reales(temas.oscuro), anterior: reales(temas.anterior) }

const useColores = () => VALORES[useHoja()] ?? VALORES.claro

export default useColores
