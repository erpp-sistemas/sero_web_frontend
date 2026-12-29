// S21: fotos DIBUJADAS para las imágenes de la ayuda. No son de ningún lugar ni de nadie: una casa de caricatura y una hoja en la puerta.
const svg = (cuerpo) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">${cuerpo}<text x="160" y="232" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#475569">Foto de ejemplo</text></svg>`)}`

const casa = (muro, puerta) => svg(`<rect width="320" height="240" fill="#CBDCE8"/><rect y="180" width="320" height="60" fill="#B9B4A8"/><rect x="60" y="80" width="200" height="120" fill="${muro}"/><polygon points="48,84 160,30 272,84" fill="#8C5A45"/><rect x="140" y="130" width="40" height="70" fill="${puerta}"/><rect x="82" y="112" width="40" height="36" fill="#E8F1F6" stroke="#6B7280" stroke-width="3"/><rect x="198" y="112" width="40" height="36" fill="#E8F1F6" stroke="#6B7280" stroke-width="3"/>`)
const hoja = (puerta) => svg(`<rect width="320" height="240" fill="${puerta}"/><rect x="24" y="12" width="272" height="216" fill="none" stroke="#00000022" stroke-width="10"/><rect x="100" y="42" width="120" height="156" fill="#FFFFFF"/>${[64, 82, 96, 110, 124, 138, 152].map((y) => `<rect x="114" y="${y}" width="${y % 28 ? 92 : 70}" height="6" fill="#94A3B8"/>`).join('')}<circle cx="262" cy="124" r="9" fill="#D4A017"/>`)

export const FACHADA = casa('#E7C9A0', '#5B4636')
export const FACHADA2 = casa('#C7D7B5', '#33475B')
export const EVIDENCIA = hoja('#7A5A48')
export const EVIDENCIA2 = hoja('#4B6478')
