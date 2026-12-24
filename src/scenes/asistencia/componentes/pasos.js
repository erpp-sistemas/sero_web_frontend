// S14-a1: lo que hace el encargado o RH con una corrección.
import { anularCorreccionRequest, cancelarCorreccionRequest, decidirCorreccionRequest } from '../../../api/asistencia'

export const hacerPaso = (paso, c, comentario) =>
	paso === 'anulada' ? anularCorreccionRequest(c.id, comentario) : paso === 'cancelada' ? cancelarCorreccionRequest(c.id) : decidirCorreccionRequest(c.id, paso, comentario || null)
