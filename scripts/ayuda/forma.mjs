/* eslint-env node */
// S21-b: ¿los datos inventados tienen la misma forma que lo que contesta el servidor? Solo compara nombres de campo y tipos; no guarda
// ni muestra ningún dato real. Solo contra un servidor de esta computadora y solo lee (GET), salvo el inicio de sesión.
// Variables: AYUDA_USUARIO y AYUDA_CLAVE (una cuenta de pruebas local); AYUDA_API, AYUDA_PLAZA y AYUDA_SERVICIO si no son las de siempre.
// AYUDA_MES (AAAA-MM): para los tableros, un mes que tenga visitas y pagos en la copia local.
const LOCALES = ['localhost', '127.0.0.1', '[::1]']

const tipo = (v) => (v === null ? 'null' : Array.isArray(v) ? 'lista' : typeof v)
const esObjeto = (v) => tipo(v) === 'object'

// Junta los elementos de una lista: un campo vale si alguno lo trae.
const juntar = (lista) => {
	if (!lista.every(esObjeto)) return lista.find((x) => x !== null)
	const todo = {}
	for (const x of lista) for (const [k, v] of Object.entries(x)) if (todo[k] === undefined || todo[k] === null || (Array.isArray(todo[k]) && !todo[k].length)) todo[k] = v
	return todo
}

export const diferencias = (inventado, real, ruta, salida) => {
	const [a, b] = [tipo(inventado), tipo(real)]
	if (a === 'null' || b === 'null') return
	if (a !== b) { salida.distintos.push(`${ruta}: aquí es ${a} y el servidor manda ${b}`); return }
	if (a === 'lista') {
		if (!inventado.length) return
		if (!real.length) { salida.sinDatos.push(`${ruta}[]`); return }
		diferencias(juntar(inventado), juntar(real), `${ruta}[]`, salida)
		return
	}
	// Un objeto vacío en los datos inventados es un diccionario (p. ej. acciones): no se compara por dentro.
	if (a !== 'object' || !Object.keys(inventado).length) return
	for (const k of Object.keys(inventado)) if (!(k in real)) salida.distintos.push(`${ruta}.${k}: el servidor no lo manda`)
	for (const k of Object.keys(real)) if (!(k in inventado)) salida.distintos.push(`${ruta}.${k}: lo manda el servidor y no está en los datos inventados`)
	for (const k of Object.keys(inventado)) if (k in real) diferencias(inventado[k], real[k], `${ruta}.${k}`, salida)
}

export const compararForma = async (respuestas) => {
	const { AYUDA_API: API = 'http://localhost:3001/sero-web/api', AYUDA_USUARIO, AYUDA_CLAVE, AYUDA_PLAZA = '10', AYUDA_SERVICIO = '2', AYUDA_MES } = process.env // en la copia local: Morelia, predial
	if (!LOCALES.includes(new URL(API).hostname)) throw new Error(`--forma solo se corre contra un servidor de esta computadora, no contra ${new URL(API).host}.`)
	if (!AYUDA_USUARIO || !AYUDA_CLAVE) throw new Error('--forma necesita las variables AYUDA_USUARIO y AYUDA_CLAVE (una cuenta de pruebas local).')

	const pedir = async (ruta, opciones) => {
		const r = await fetch(`${API}${ruta}`, { redirect: 'error', ...opciones })
		if (!r.ok) throw new Error(`${ruta.split('?')[0]} contestó ${r.status}: ${(await r.json().catch(() => ({}))).message ?? 'sin mensaje'}`)
		return r.json()
	}
	const { token } = await pedir('/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: AYUDA_USUARIO, password: AYUDA_CLAVE }) })
	if (!token) throw new Error('No se pudo iniciar sesión en el servidor local.')
	// Plaza y servicio van solo donde la web los manda: otras rutas rechazan parámetros de más.
	const CON_CONTEXTO = /^\/(asignacion-beta|pagos-dias|inicio|tablero\/gerente)\b/
	const leer = (ruta) => pedir(CON_CONTEXTO.test(ruta) ? `${ruta}${ruta.includes('?') ? '&' : '?'}place_id=${AYUDA_PLAZA}&service_id=${AYUDA_SERVICIO}` : ruta, { headers: { authorization: `Bearer ${token}` } })

	// Los números de las direcciones inventadas se cambian por uno que exista: un movimiento aplicado y un gestor con cuentas.
	const movimientos = respuestas['GET /asignacion-beta/movimientos'] ? (await leer('/asignacion-beta/movimientos?pagina=1')).movimientos : []
	const movimiento = (movimientos.find((m) => m.estado === 'aplicada') ?? movimientos[0])?.id
	const gestores = respuestas['GET /asignacion-beta/cuentas'] ? (await leer('/asignacion-beta/gestores?dias=60&sin_tocar=30')).gestores : []
	const gestor = gestores.find((g) => g.asignadas > 0)?.id_usuario
	const PARAMETROS = { '/asignacion-beta/gestores': '?dias=60&sin_tocar=30', '/asignacion-beta/cuentas': `?dias=60&id_usuario=${gestor}`, '/asignacion-beta/movimientos': '?pagina=1', '/inicio/tu-dia': '?dia=gerente' }
	// Los tableros, con el mes pedido; las cuentas y el mapa, además, con la primera colonia que exista.
	const periodo = `?dias=90${AYUDA_MES ? `&desde=${AYUDA_MES}&hasta=${AYUDA_MES}` : ''}`
	for (const clave of Object.keys(respuestas)) {
		const ruta = clave.split(' ')[1]
		if (/^\/tablero\/(gerente\/|direccion$)/.test(ruta)) PARAMETROS[ruta] = periodo
	}
	if (respuestas['GET /tablero/gerente/territorio/cuentas']) {
		const colonia = encodeURIComponent((await leer(`/tablero/gerente/territorio${periodo}`)).colonias[0]?.colonia ?? '')
		PARAMETROS['/tablero/gerente/territorio/cuentas'] = `${periodo}&colonia=${colonia}&pagina=1`
		PARAMETROS['/tablero/gerente/territorio/puntos'] = `${periodo}&colonia=${colonia}`
	}

	const salida = { distintos: [], sinDatos: [], noSePiden: [] }
	let comparadas = 0
	for (const [clave, inventado] of Object.entries(respuestas)) {
		const [metodo, ruta] = clave.split(' ')
		if (metodo !== 'GET') { salida.noSePiden.push(clave); continue }
		const conId = /\/movimientos\/\d+/.test(ruta)
		if ((conId && !movimiento) || (ruta === '/asignacion-beta/cuentas' && !gestor)) { salida.sinDatos.push(clave); continue }
		const pedida = conId ? ruta.replace(/\/movimientos\/\d+/, `/movimientos/${movimiento}`) : `${ruta}${PARAMETROS[ruta] ?? ''}`
		try {
			diferencias(inventado, await leer(pedida), clave, salida)
			comparadas += 1
		} catch (error) {
			salida.sinDatos.push(`${clave} (${error.message})`)
		}
	}

	console.log(`\nForma: ${comparadas} respuestas comparadas con ${new URL(API).host}.`)
	if (salida.sinDatos.length) console.log(`Sin datos reales para comparar:\n  ${salida.sinDatos.join('\n  ')}`)
	if (salida.noSePiden.length) console.log(`No se piden porque guardan algo: ${salida.noSePiden.join(', ')}`)
	if (salida.distintos.length) {
		console.error(`Diferencias:\n  ${[...new Set(salida.distintos)].join('\n  ')}`)
		process.exitCode = 1
	} else console.log('Sin diferencias de forma.')
}
