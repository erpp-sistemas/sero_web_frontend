// DESIGN.md › "Dinero siempre completo" (2026-12-17): todo monto de dinero se muestra completo, con separador de miles y 2
// decimales ($2,773,163.00). Nunca abreviado ($2.77 M, $45 k, $812 mil). Los conteos que no son dinero sí pueden abreviarse.
const formato = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const pesos = (monto) => (monto === null || monto === undefined || Number.isNaN(Number(monto)) ? '—' : formato.format(Number(monto)))
