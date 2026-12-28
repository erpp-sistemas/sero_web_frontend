import assert from 'node:assert/strict'
import test from 'node:test'
import {
	checadaEnFrase, comparacionAnterior, conQuienHablar, conclusionDistribucion, diaTexto, distanciaEnPalabras, fraseEspera, frasesDelDia, notasEspera, periodoTexto,
	resumenDeDias, ritmoCorto, diasConVisitasEnFrase,
} from '../src/scenes/operacion/componentes/desempeno.js'

test('fechas y periodos en palabras', () => {
	assert.equal(diaTexto('2026-11-10'), 'Martes 10 de noviembre')
	assert.equal(periodoTexto('2026-11-01', '2026-11-18'), 'Del 1 al 18 de noviembre de 2026')
	assert.equal(periodoTexto('2026-10-19', '2026-11-18'), 'Del 19 de octubre al 18 de noviembre de 2026')
})

test('distancias y comparación sin símbolos', () => {
	assert.equal(distanciaEnPalabras(40), 'unos 40 metros')
	assert.equal(distanciaEnPalabras(1640), 'unos 1.6 kilómetros')
	assert.equal(comparacionAnterior(117, 100), '17% más que en el periodo anterior, que tuvo 100.')
	assert.equal(comparacionAnterior(5, 0), 'En el periodo anterior no hubo visitas.')
})

test('ritmo en frase', () => {
	assert.equal(ritmoCorto({ gestiones: 100, prom_entre_seg: 300 }), 'Tarda 5 minutos entre visitas.')
	assert.equal(ritmoCorto({ gestiones: 1, prom_entre_seg: null }), 'Nunca hizo dos visitas el mismo día.')
	assert.equal(ritmoCorto({ gestiones: 0 }), 'No hizo visitas.')
})

test('una espera dice de qué hora a qué hora, si comió y si la hora es de la foto', () => {
	const e = {
		desde: '2026-11-10T11:49:00', hasta: '2026-11-10T12:58:00', segundos: 4140,
		comida: { inicio: '2026-11-10T12:00:00', fin: '2026-11-10T12:40:00' },
		antes: { hora: '2026-11-10T11:49:00', guardada: null }, despues: { hora: '2026-11-10T12:58:00', guardada: '2026-11-10T17:18:00' },
	}
	assert.equal(fraseEspera(e), 'Dejó de visitar a las 11:49 y volvió a las 12:58 (1 hora y 9 minutos).')
	assert.deepEqual(notasEspera(e), ['Checó comida de las 12:00 a las 12:40.', 'La visita de las 12:58 se guardó a las 17:18, pero su foto es de las 12:58: se usa la de la foto.'])
})

test('con quién hablar: primero quien tiene más visitas con problema', () => {
	const g = (nombre, motivos) => ({ nombre, motivos })
	const lista = conQuienHablar([
		g('Ana', [{ clave: 'checada', casos: 9 }]),
		g('Beto', [{ clave: 'incompletas', casos: 40 }]),
		g('Carla', []),
		g('Dora', [{ clave: 'sin_fachada', casos: 90 }]),
	])
	assert.deepEqual(lista.map((x) => x.nombre), ['Dora', 'Beto', 'Ana'])
})

test('el periodo de una persona se suma de sus días', () => {
	const dia = (extra) => ({ visitas: 10, completas: 8, incompletas: 2, localizados: 7, esperas: 1, horas_movidas: 0, por_sincronizar: 0, prom_entre_seg: 300, minutos_entre_primera_ultima: 120, ...extra })
	const r = resumenDeDias([dia({ fecha: '2026-11-10' }), dia({ fecha: '2026-11-11', visitas: 30, prom_entre_seg: 100, incompletas: 0 }), { fecha: '2026-11-12', visitas: 0 }])
	assert.equal(r.dias_trabajados, 2)
	assert.equal(r.gestiones, 40)
	assert.equal(r.prom_entre_seg, 150)
	assert.equal(r.horas_promedio, 2)
	assert.equal(r.huecos_45, 2)
	assert.deepEqual(r.incompletas_por_dia, [{ fecha: '2026-11-10', n: 2 }])
})

test('lo de un día en frases', () => {
	const frases = frasesDelDia({
		visitas: 5, localizados: 4, entrada: '2026-11-10T08:00:00', salida: null, minutos_entrada_primera: 25, metros_entrada_primera: 40,
		prom_entre_seg: 300, max_entre_seg: 3600, bateria_primera: 80, bateria_ultima: 20, por_sincronizar: 0, horas_movidas: 0,
	})
	assert.equal(frases[0], 'Su primera visita fue 25 minutos después de checar entrada, a unos 40 metros de donde checó.')
	assert.equal(frases[1], 'Tardó 5 minutos entre visitas; la espera más larga fue de 1 hora.')
	assert.equal(frases[2], 'El teléfono tenía 80% de batería en la primera visita y 20% en la última.')
})

test('el título de la distribución es la conclusión', () => {
	assert.equal(conclusionDistribucion([{ valor: 'Predio localizado', n: 3 }, { valor: 'Baldío', n: 1 }], 'estatus del predio'), 'El estatus del predio más anotado fue "Predio localizado": 75% de las veces')
})

test('la checada en frase, también con un solo día', () => {
	assert.equal(checadaEnFrase(1, 1, 'trabajó'), 'Checó entrada el día que trabajó')
	assert.equal(checadaEnFrase(0, 10, 'trabajó'), 'No checó entrada ninguno de los 10 días que trabajó')
	assert.equal(checadaEnFrase(8, 11, 'le tocaba'), 'Checó entrada 8 de los 11 días que le tocaba')
})

test('los días que no eran de trabajo se dicen aparte', () => {
	assert.equal(diasConVisitasEnFrase({ dias_con_visitas: 11, dias_habiles: 12, dias_extra: 2 }), 'Hubo visitas en 11 de los 12 días de trabajo y en 2 días que no lo eran.')
	assert.equal(diasConVisitasEnFrase({ dias_con_visitas: 1, dias_habiles: 1, dias_extra: 0 }), 'Hubo visitas en el único día de trabajo.')
	assert.equal(diasConVisitasEnFrase({ dias_con_visitas: 0, dias_habiles: 0, dias_extra: 1 }), 'No hubo días de trabajo en el periodo. Hubo visitas en 1 día que no lo era.')
	assert.equal(diasConVisitasEnFrase({ dias_con_visitas: 0, dias_habiles: 12, dias_extra: 0 }), 'No hubo visitas en los 12 días de trabajo.')
})
