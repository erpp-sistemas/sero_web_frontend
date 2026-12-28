import assert from 'node:assert/strict'
import test from 'node:test'
import { avisoDeFiltro, comparacionEnFrase, cuanto, estadoEnPalabras, notasHoraFoto, ordenar, pintarAlertas, queLeFalta, ritmoEnFrase, rutaCompletar, siguienteOrden, tipoDeEstado, ultimaVisita } from '../src/scenes/operacion/componentes/hoy.js'

test('duraciones sin abreviaturas', () => {
	assert.equal(cuanto(1), '1 minuto')
	assert.equal(cuanto(65), '1 hora y 5 minutos')
	assert.equal(cuanto(120), '2 horas')
})

test('última visita: hace cuánto durante el día, la hora al cierre', () => {
	const g = { ultima_visita: '2026-11-18T10:05:00', minutos_desde_ultima_visita: 21 }
	assert.equal(ultimaVisita(g), 'Hace 21 minutos')
	assert.equal(ultimaVisita(g, true), '10:05')
	assert.equal(ultimaVisita({ ultima_visita: null }), 'Ninguna hoy')
	assert.equal(ultimaVisita({ ...g, minutos_desde_ultima_visita: 0 }), 'Hace un momento')
})

test('qué le falta', () => {
	const textos = (g, anterior) => queLeFalta(g, anterior).map((x) => x.texto)
	assert.deepEqual(textos({ incompletas: 0, por_sincronizar: 19, sin_sincronizar_anterior: 0 }), ['Subir las fotos de 19 visitas'])
	assert.deepEqual(textos({ incompletas: 0, por_sincronizar: 15, sin_sincronizar_anterior: 1 }), ['Subir las fotos de 15 visitas y de 1 de ayer'])
	assert.deepEqual(textos({ incompletas: 3, por_sincronizar: 0, sin_sincronizar_anterior: 1 }), ['Completar 3 visitas', 'Subir las fotos de 1 visita de ayer'])
	assert.deepEqual(textos({ incompletas: 99, por_sincronizar: 0, sin_sincronizar_anterior: 2 }, ''), ['Completar 97 visitas', 'Subir las fotos de 2 visitas'])
	assert.deepEqual(textos({ incompletas: 0, por_sincronizar: 0, sin_sincronizar_anterior: 0 }), [])
})

test('ritmo en una frase', () => {
	assert.equal(ritmoEnFrase({ visitas: 0 }), 'Todavía no hace visitas.')
	assert.equal(ritmoEnFrase({ visitas: 1, prom_entre_seg: null }), 'Solo lleva una visita.')
	assert.equal(ritmoEnFrase({ visitas: 20, prom_entre_seg: 360, max_entre_seg: 1260 }), 'Tarda 6 minutos entre visitas; la espera más larga fue de 21 minutos.')
	assert.equal(
		ritmoEnFrase({ visitas: 2, prom_entre_seg: 40, max_entre_seg: 4920, hueco_largo: true, espera_mayor: { desde: '2026-11-18T12:18:00', hasta: '2026-11-18T13:40:00' } }, true),
		'Tardó menos de un minuto entre visitas; la espera más larga fue de 1 hora y 22 minutos, de las 12:18 a las 13:40.',
	)
})

test('hora de la foto (D11)', () => {
	assert.deepEqual(notasHoraFoto([]), [])
	const notas = notasHoraFoto([{ cuenta: '1-2', guardada: '2026-11-17T17:18:00', foto: '2026-11-17T12:18:00' }])
	assert.equal(notas[0], 'La visita de la cuenta 1-2 se guardó a las 17:18, pero su foto es de las 12:18.')
	assert.equal(notas.length, 2)
})

test('estado y color', () => {
	assert.equal(estadoEnPalabras({ estado: 'sin_actividad', minutos_sin_actividad: 302 }), 'Sin visitas desde hace 5 horas y 2 minutos')
	assert.equal(estadoEnPalabras({ estado: 'termino' }, true), 'Trabajó')
	assert.equal(estadoEnPalabras({ estado: 'termino' }), 'Terminó su día')
	assert.equal(tipoDeEstado({ estado: 'termino' }), 'neutro')
	assert.equal(pintarAlertas([{ estado: 'sin_actividad' }, { estado: 'trabajando' }]), true)
	assert.equal(pintarAlertas([{ estado: 'sin_actividad' }, { estado: 'sin_actividad' }, { estado: 'trabajando' }]), false)
})

test('orden por encabezado', () => {
	const g = [{ nombre: 'Beto', visitas: 2, ultima_visita: 'b' }, { nombre: 'Ana', visitas: 9, ultima_visita: null }]
	assert.equal(ordenar(g, null), g)
	assert.deepEqual(ordenar(g, { campo: 'nombre', sentido: 'asc' }).map((x) => x.nombre), ['Ana', 'Beto'])
	assert.deepEqual(ordenar(g, siguienteOrden(null, 'visitas')).map((x) => x.visitas), [9, 2])
	assert.deepEqual(ordenar(g, siguienteOrden(null, 'ultima')).map((x) => x.nombre), ['Ana', 'Beto'])
	assert.deepEqual(siguienteOrden({ campo: 'visitas', sentido: 'desc' }, 'visitas'), { campo: 'visitas', sentido: 'asc' })
	assert.equal(siguienteOrden({ campo: 'visitas', sentido: 'desc' }, 'estado'), null)
})

test('comparación con lo normal', () => {
	assert.equal(comparacionEnFrase({ visitas: 329, normal: 164 }), ', el doble de lo normal a esta hora')
	assert.equal(comparacionEnFrase({ visitas: 321, normal: 327.6 }), ', lo normal a esta hora')
	assert.equal(comparacionEnFrase({ visitas: 645, normal: 746.2 }), ', 14% menos que lo normal a esta hora')
	assert.equal(comparacionEnFrase({ visitas: 1045, normal: 936.6, alCierre: true }), ', 12% más que lo normal')
	assert.equal(comparacionEnFrase({ visitas: 0, normal: 6.8 }), '; lo normal a esta hora son 7')
	assert.equal(comparacionEnFrase({ visitas: 500, normal: 100 }), ', 5 veces lo normal a esta hora')
	assert.equal(comparacionEnFrase({ visitas: 5, normal: null }), '')
})

test('enlaces', () => {
	assert.equal(rutaCompletar({ dia: '2026-11-17' }), '/operacion/completar?dia=2026-11-17')
	assert.equal(rutaCompletar({ dia: '2026-11-17', gestor: 189, llegando: '1' }), '/operacion/completar?dia=2026-11-17&gestor=189&llegando=1')
	assert.equal(avisoDeFiltro('sin_evidencia'), 'incompletas_hoy')
	assert.equal(avisoDeFiltro('huecos'), 'huecos')
	assert.equal(avisoDeFiltro(null), null)
})
