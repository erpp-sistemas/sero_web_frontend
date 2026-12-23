// S08 Textos de la comisión estimada: de qué porcentaje sale o por qué no hay cifra.
import { nombreMes } from '../gerente/comun'

// p = una plaza con su servicio. falla = no se pudo leer lo capturado (no es que falte).
export const textoSinPorcentaje = (p, falla) => (falla ? 'No se pudo leer el porcentaje' : `Sin porcentaje capturado${p?.comision_desde ? ` antes de ${nombreMes(p.comision_desde, true)}` : ''}`)
export const porcentajes = (c) => c.tramos.map((t) => `${t.porcentaje}\u00a0%`).join(' y ')
export const mesesSinPorcentaje = (c) => (c?.sin_meses.length ? `No incluye ${c.sin_meses.map((m) => nombreMes(m, true)).join(', ')}: sin porcentaje capturado.` : '')
