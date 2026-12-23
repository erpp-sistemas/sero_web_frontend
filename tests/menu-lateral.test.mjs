// S13-2a: íconos del menú lateral y modo compacto por persona.
import test from 'node:test'
import assert from 'node:assert/strict'
import { guardarCompacto, leerCompacto, nombreDeLinea } from '../src/components/armazon/menuPersona.js'

const HAY = new Set(['DashboardOutlined', 'Dashboard', 'AccountBoxOutlined', 'AccountBoxTwoTone', 'PaidOutlined', 'PaidSharp', 'SmartToyOutlined', 'MenuOpenOutlined', 'TodayOutlined', 'SoloRelleno'])
const de = (nombre, recurso) => nombreDeLinea(nombre, recurso, (n) => HAY.has(n))

test('todo ícono se dibuja en su versión de línea', () => {
	assert.deepEqual(
		['Dashboard', 'TodayOutlined', 'AccountBoxTwoTone', 'PaidSharp', 'SmartToyIcon', 'MenuOpen'].map((n) => de(n)),
		['DashboardOutlined', 'TodayOutlined', 'AccountBoxOutlined', 'PaidOutlined', 'SmartToyOutlined', 'MenuOpenOutlined'],
	)
	assert.equal(de('SoloRelleno'), 'SoloRelleno')
	assert.equal(de('NoExiste'), 'LocationOnOutlined')
})

test('solo se completan las secciones sin ícono en la base', () => {
	assert.equal(de(null, 'inventario'), 'Inventory2Outlined')
	assert.equal(de(null, 'geolocalizacion'), 'TravelExploreOutlined')
	assert.equal(de('Dashboard', 'inventario'), 'DashboardOutlined')
	assert.equal(de(null, 'otra'), 'LocationOnOutlined')
})

test('el modo compacto se recuerda por persona y parte del que tenía la computadora', () => {
	const datos = new Map([['sero.menu.cerrado', '1']])
	globalThis.localStorage = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) }
	assert.equal(leerCompacto(7), true)
	guardarCompacto(7, false)
	assert.deepEqual([leerCompacto(7), leerCompacto(8)], [false, true])
	guardarCompacto(8, false)
	guardarCompacto(7, true)
	assert.deepEqual([leerCompacto(7), leerCompacto(8)], [true, false])
	delete globalThis.localStorage
	assert.equal(leerCompacto(7), false)
})
