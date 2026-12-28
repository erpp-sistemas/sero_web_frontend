// S22-c: lógica de Gestiones por completar.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cambioHecho, claveVisita, conHechas, contar, destinoDeAlerta, filtrarPorFalta, pideComentarioFoto, textoFalta, visitaDeDetalle } from '../src/scenes/operacion/componentes/porCompletar.js'

const v = (hora, cuenta, falta, llegando = false) => ({ hora: `2026-11-17T${hora}:00`, cuenta, falta, llegando })
const gestores = [
	{ id_usuario: 1, nombre: 'Ana', visitas: [v('10:00', 'a', ['evidencia'])] },
	{ id_usuario: 2, nombre: 'Beto', visitas: [v('09:00', 'b', ['fachada', 'evidencia']), v('11:00', 'c', ['ubicacion']), v('12:00', 'd', ['evidencia'], true)] },
]

test('lo que falta se dice en una frase', () => {
	assert.equal(textoFalta(['evidencia']), 'Falta la foto de evidencia')
	assert.equal(textoFalta(['fachada', 'evidencia']), 'Falta la foto de fachada y la foto de evidencia')
	assert.equal(textoFalta(['fachada', 'evidencia', 'ubicacion']), 'Falta la foto de fachada, la foto de evidencia y la ubicación')
})

test('quien más tiene va primero y los contadores no cuentan lo que aún puede llegar', () => {
	const grupos = conHechas(gestores)
	assert.deepEqual(grupos.map((g) => g.nombre), ['Beto', 'Ana'])
	assert.equal(grupos[0].visitas[0].hora, '09:00')
	assert.deepEqual(contar(grupos), { todas: 3, fachada: 1, evidencia: 2, ubicacion: 1 })
	assert.deepEqual(filtrarPorFalta(grupos[0].visitas, 'ubicacion').map((x) => x.cuenta), ['c'])
})

test('lo completado queda como Lista y sale de los contadores', () => {
	const clave = claveVisita(1, gestores[0].visitas[0])
	const fila = conHechas(gestores)[1].visitas[0]
	assert.equal(fila.clave, clave)
	const despues = conHechas([gestores[1]], { [clave]: { fila, idUsuario: 1, nombre: 'Ana' } })
	const ana = despues.find((g) => g.id_usuario === 1)
	assert.equal(ana.visitas[0].lista, true)
	assert.equal(contar(despues).todas, 2)
})

test('una visita a medias sigue pendiente con lo que le falta', () => {
	const antes = conHechas(gestores)[0].visitas[0]
	const despues = conHechas([{ ...gestores[1], visitas: [v('09:00', 'b', ['evidencia'])] }], { [antes.clave]: { fila: antes, idUsuario: 2, nombre: 'Beto' } })
	assert.equal(despues[0].visitas.length, 1)
	assert.equal(despues[0].visitas[0].lista, undefined)
	assert.deepEqual(despues[0].visitas[0].falta, ['evidencia'])
})

test('la visita del detalle y el cambio recién hecho', () => {
	const fila = conHechas(gestores)[1].visitas[0]
	const visita = visitaDeDetalle([
		{ cuenta: 'a', hora: '2026-11-17T08:00:00' },
		{ cuenta: 'a', hora: '2026-11-17T10:00:00', cambios: [{ id_cambio: 3, tipo: 'ubicacion', vigente: true, puede_deshacer: true }, { id_cambio: 2, tipo: 'foto', vigente: true, puede_deshacer: true }] },
	], fila)
	assert.equal(visita.hora, '2026-11-17T10:00:00')
	assert.equal(cambioHecho(visita, 'foto').id_cambio, 2)
	assert.equal(cambioHecho({ cambios: [{ tipo: 'foto', vigente: false, puede_deshacer: true }] }, 'foto'), null)
	assert.equal(visitaDeDetalle([], fila), null)
})

test('comentario obligatorio solo pasados los días máximos', () => {
	const d = (fecha) => ({ fecha, generado_en: '2026-11-18T10:30:00', puede_fotos: { reglas: { dias_maximo: 90 } } })
	assert.equal(pideComentarioFoto(d('2026-11-17')), false)
	assert.equal(pideComentarioFoto(d('2026-07-01')), true)
	assert.equal(pideComentarioFoto(undefined), false)
})

test('cada aviso de Hoy llega con su día y su filtro', () => {
	const d = (tipo, extra) => destinoDeAlerta({ tipo, ...extra }, '2026-11-18')?.ruta
	assert.equal(d('sin_evidencia'), '/operacion/completar?dia=2026-11-18&falta=evidencia')
	assert.equal(d('incompletas_316'), '/operacion/completar?dia=2026-11-18&gestor=316')
	assert.equal(d('incompletas_altas'), '/operacion/completar?dia=2026-11-18')
	assert.equal(d('sin_sincronizar_anterior', { fecha: '2026-11-17' }), '/operacion/completar?dia=2026-11-17&llegando=1')
	assert.equal(d('sin_entrada'), undefined)
})
