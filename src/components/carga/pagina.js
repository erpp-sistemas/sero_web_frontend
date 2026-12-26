// S21: una pantalla que se descarga hasta que se abre. Si su parte no llega (sin conexión, o se publicó una versión nueva con la
// pestaña abierta), el error sale marcado para que LimiteDeCarga ofrezca recargar en lugar de dejar la pantalla en blanco.
import { lazy } from 'react'

export class FalloDeCarga extends Error {
	constructor(causa) {
		super('No se pudo descargar esta parte de la web')
		this.name = 'FalloDeCarga'
		this.cause = causa
	}
}

export const pagina = (cargar) => lazy(() => cargar().catch((causa) => { throw new FalloDeCarga(causa) }))
