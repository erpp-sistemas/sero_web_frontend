// Lo abierto es de una plaza: la dirección lo anota y, si el selector dice otra, no se carga. Y el aviso antes de cambiar.
//   node --test tests/plaza-abierta.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { conSuPlaza, esDeOtra } from '../src/hooks/useDeLaPlaza.js'
import { anotarAviso, avisoPendiente } from '../src/hooks/useAlCambiarPlaza.js'

const morelia = { idPlaza: 10, idServicio: 1 }
const otra = { idPlaza: 5, idServicio: 2 }

test('anota de qué plaza es lo abierto, sin tocar lo demás de la dirección', () => {
	assert.equal(conSuPlaza('?vista=asignar&lote=5', morelia), '?vista=asignar&lote=5&de=10-1')
	assert.equal(conSuPlaza('', morelia), null) // sin nada abierto no hay que anotar
	assert.equal(conSuPlaza('', morelia, true), '?de=10-1') // la ficha de una cuenta siempre
	assert.equal(conSuPlaza('?lote=5&de=10-1', otra), null) // nunca se cambia la plaza anotada
	assert.equal(conSuPlaza('?lote=5', null), null) // todavía no se sabe la plaza
})

test('lo de otra plaza u otro servicio no se carga', () => {
	assert.equal(esDeOtra('10-1', morelia), false)
	assert.equal(esDeOtra('10-1', otra), true)
	assert.equal(esDeOtra('10-1', { idPlaza: 10, idServicio: 2 }), true)
	assert.equal(esDeOtra(null, otra), false) // un enlace sin plaza anotada no es "de otra"
	assert.equal(esDeOtra('10-1', null), false)
})

test('el aviso solo está mientras la pantalla tiene algo sin terminar', () => {
	assert.equal(avisoPendiente(), null)
	const quitarUno = anotarAviso({ texto: 'uno', accion: 'a' })
	const quitarDos = anotarAviso({ texto: 'dos', accion: 'b' })
	assert.equal(avisoPendiente().texto, 'dos')
	quitarDos()
	assert.equal(avisoPendiente().texto, 'uno')
	quitarUno()
	assert.equal(avisoPendiente(), null)
})
