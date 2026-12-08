export const estadosSos = { new: 'Nueva', attention: 'En atención', closed: 'Cerrada' }
export const avisosSos = { queued: 'Pendiente de envío', sending: 'En proceso', accepted: 'Aceptado por WhatsApp (entrega no confirmada)', sent: 'Enviado (entrega no confirmada)', delivered: 'Entregado (lectura no confirmada)', read: 'Leído', failed: 'Envío fallido', uncertain: 'Envío sin confirmar; no se reenvía automáticamente', expired: 'Aviso vencido', cancelled: 'Cancelado por cierre' }
export const razonesSos = { selected: 'Destinatarios seleccionados', delayed: 'Alerta recibida con demora; no se enviaron avisos antiguos', no_reliable_origin: 'Sin ubicación reciente y confiable para elegir gestores cercanos', no_candidates: 'No hay gestores elegibles con ubicación reciente y teléfono laboral' }
export function ubicacionSos(a, now = Date.now()) {
  if (a.latitude == null || a.longitude == null) return 'Sin ubicación disponible'
  if (a.mocked) return 'Ubicación simulada; requiere verificación'
  const age = now - Date.parse(a.acquiredAt)
  if (!Number.isFinite(age) || age > 180000 || age < -120000) return 'Última ubicación conocida; no es actual'
  if (a.accuracy > 100) return 'Ubicación de precisión limitada'
  return 'Ubicación reciente'
}
