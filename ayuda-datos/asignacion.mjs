// S21-b: imágenes de la ayuda de Asignación. Datos INVENTADOS (ver comun.mjs) y los pasos para llegar a cada foto.
// La forma de cada respuesta es la del servidor; se compara con `npm run ayuda:imagenes -- asignacion --forma`.
import { PERSONA, PLAZA, comunes } from './comun.mjs'

const GESTOR = (id, nombre, datos) => ({
	id_usuario: id, nombre, estado: null, app: true, asignadas: 0, vencidas: 0, sin_gestion: 0, sin_tocar: 0, hoy: 0, en_app: 0,
	visitas_por_dia: null, dias_con_visitas: 0, alcanza_dias: null, ...datos,
})
const gestores = [
	GESTOR(9102, 'Carla Medina Ortiz', { asignadas: 240, vencidas: 38, sin_tocar: 21, en_app: 240, visitas_por_dia: 12, dias_con_visitas: 18, alcanza_dias: 20 }),
	GESTOR(9101, 'Alma Robles Duarte', { asignadas: 182, vencidas: 12, sin_tocar: 4, en_app: 182, visitas_por_dia: 16.4, dias_con_visitas: 20, alcanza_dias: 12 }),
	GESTOR(9106, 'Fabián Quiroz Salas', { asignadas: 130, vencidas: 9, sin_tocar: 6, en_app: 130, visitas_por_dia: 13.1, dias_con_visitas: 19, alcanza_dias: 10 }),
	GESTOR(9103, 'Bruno Cisneros Lara', { asignadas: 64, en_app: 64, visitas_por_dia: 14.2, dias_con_visitas: 20, alcanza_dias: 5 }),
	GESTOR(9104, 'Daniel Ponce Rivas', { asignadas: 6, vencidas: 2, en_app: 6, visitas_por_dia: 15, dias_con_visitas: 17, alcanza_dias: 1 }),
	GESTOR(9105, 'Elisa Tapia Moreno', {}),
]
const suma = (campo) => gestores.reduce((s, g) => s + g[campo], 0)
const TAREA = { id_tarea: 1, nombre: 'Entrega de carta invitación', id_proceso: PLAZA.id_proceso, proceso: PLAZA.nombre_proceso }

// Las cuentas de Daniel: las que se ven al tocar su nombre.
const CUENTA = (n, datos) => ({
	cuenta: `99000${n}`, id_usuario: 9104, tarea: TAREA.nombre, asignada: '2027-01-08T09:10', color: 'verde', quedan: null, ultima_visita: null, sin_tocar: 5,
	visitada_despues: false, en_app: true, colonia: 'Colonia Ejemplo', domicilio: `Calle Muestra ${n * 2}`, ...datos,
})
const cuentas = [
	CUENTA(1, { asignada: '2026-11-03T09:00', color: 'gris', sin_tocar: 71 }),
	CUENTA(2, { asignada: '2026-11-03T09:00', color: 'gris', sin_tocar: 71 }),
	CUENTA(3, {}),
	CUENTA(4, {}),
	CUENTA(5, { color: 'azul', colonia: 'Colonia Prueba' }),
	CUENTA(6, { color: 'negro', colonia: 'Colonia Prueba' }),
]

const sinNada = { n: 0, motivos: [] }
const lote = (datos) => ({
	id: 42, operacion: 'asignar', origen: 'lista', archivo: null, detalle: null, estado: 'vista_previa', filas: 5, creado_en: '2027-01-13T10:15', aplicado_en: null, deshecho_en: null,
	quien: PERSONA.nombre, es_suyo: true, cambian: { cuentas: 4, nuevas: 3, de_gestor: 1, renuevan: 0, en_app: 4, asignadas_hoy: 0 },
	para: [{ id_usuario: 9105, nombre: 'Elisa Tapia Moreno', n: 4, estado: null, app: true }],
	de: [{ id_usuario: 9103, nombre: 'Bruno Cisneros Lara', n: 1, estado: null, app: true }], de_hoy: [],
	rechazadas: { n: 1, motivos: [{ codigo: 'no_existe', texto: 'La cuenta no existe en el padrón', n: 1 }] }, repetidas: 0, saltadas: sinNada, no_deshechas: sinNada,
	aplicadas: null, deshechas: null, adeudo_app: { mes: '2027-01', falta: null }, ...datos,
})

const movimiento = (id, datos) => ({
	id, operacion: 'asignar', origen: 'excel', archivo: 'asignacion-de-ejemplo.xlsx', detalle: null, estado: 'aplicada', aplicadas: 120, saltadas: 0, deshechas: null, no_deshechas: null,
	id_lote_deshecho: null, aplicado_en: '2027-01-12T17:40', quien: PERSONA.nombre, es_suyo: true, para: [], de: [], ...datos,
})
const persona = (id_usuario, n) => ({ id_usuario, nombre: gestores.find((g) => g.id_usuario === id_usuario).nombre, n, estado: null, app: true })
const movimientos = [
	movimiento(41, { para: [persona(9101, 60), persona(9106, 60)] }),
	movimiento(40, { operacion: 'reasignar', origen: 'gestor', archivo: null, aplicadas: 18, aplicado_en: '2027-01-11T09:05', para: [persona(9103, 18)], de: [persona(9102, 18)] }),
	movimiento(39, { operacion: 'quitar', origen: 'gestor', archivo: null, aplicadas: 3, aplicado_en: '2027-01-08T13:22', de: [persona(9104, 3)] }),
]

// La lista que sale debajo de "Qué va a cambiar".
const fila = (n, datos) => ({ fila: n, cuenta: `99001${n}`, para: 'Elisa Tapia Moreno', tarea: TAREA.nombre, tenia: null, asignada: null, asignada_hoy: false, en_app: true, estado: 'valida', motivo: null, cuenta_probable: null, usuario: 'ejemplo.9105', ...datos })
const filas = { total: 4, pagina: 1, por_pagina: 50, filas: [fila(1, {}), fila(2, {}), fila(3, {}), fila(4, { tenia: 'Bruno Cisneros Lara', asignada: '2027-01-08T09:10' })] }

// Por colonia y repartir. Colonias que no existen y cuentas sin posición: el mapa se dibuja con el plano inventado.
const COLORES = ['negro', 'gris', 'rojo', 'naranja', 'amarillo', 'verde', 'azul', 'blanco']
const COLONIA = (colonia, cuentas_, con_gestor, negro, gris, azul) => ({
	colonia, cuentas: cuentas_, con_gestor, sin_adeudo: 0, por_visitar: negro + gris, libres: negro + gris - con_gestor, sin_posicion: 0,
	...Object.fromEntries(COLORES.map((k) => [k, 0])), negro, gris, azul, lat: 0, lon: 0,
})
const colonias = [
	COLONIA('Colonia Ejemplo', 214, 6, 38, 142, 34), COLONIA('Colonia Prueba', 168, 0, 12, 118, 38), COLONIA('Colonia Muestra', 131, 22, 20, 64, 47),
	COLONIA('Colonia Modelo', 96, 0, 9, 41, 46), COLONIA('Colonia Imaginaria', 72, 4, 3, 30, 39),
]
const COLOR = (libres, con_gestor = 0) => ({ libres, con_gestor })
const grupo = {
	dias: 60, total: 382, sueltas: 0, sin_adeudo: 0, sin_posicion: 0, maximo: 60000,
	colores: { ...Object.fromEntries(COLORES.map((k) => [k, COLOR(0)])), negro: COLOR(48, 2), gris: COLOR(256, 4), azul: COLOR(72) },
}
const PARTE = (id, n, alcanzaria_dias, principales) => {
	const g = gestores.find((x) => x.id_usuario === id)
	return {
		id_usuario: id, nombre: g.nombre, app: true, n, tiene: g.asignadas, tendria: g.asignadas + n, visitas_por_dia: g.visitas_por_dia, alcanza_dias: g.alcanza_dias, alcanzaria_dias,
		colonias: principales.length, principales, cuentas: Array.from({ length: n }, (_, i) => [`99${id}${i}`, 0, 0]), resto: [],
	}
}
const reparto = {
	total: 304, no_asignables: 0, cuantas: 'cabe', juntar: 'calle', partidas: 0, ritmo_normal: 14, sin_posicion: 0, id_tarea: TAREA.id_tarea, tarea: TAREA.nombre,
	personas: [PARTE(9103, 118, 13, [{ colonia: 'Colonia Prueba', n: 118 }]), PARTE(9104, 186, 13, [{ colonia: 'Colonia Ejemplo', n: 174 }, { colonia: 'Colonia Prueba', n: 12 }])],
}
// [izquierda %, arriba %, tamaño]: las de la persona elegida en azul y las demás en gris, como en la pantalla.
const DE_ELLA = [[20, 34, 21], [31, 52, 34], [24, 70, 12], [39, 30, 18], [44, 62, 23], [35, 80, 10]]
const DE_OTRO = [[62, 28, 26], [71, 48, 31], [80, 33, 17], [66, 70, 38], [84, 66, 22]]
const plano = [...DE_ELLA.map((p) => [...p, '#254061', '#FFFFFF']), ...DE_OTRO.map((p) => [...p, '#C3C9D1', '#1C1917'])].map(([x, y, n, relleno, tinta]) => ({ x, y, n, relleno, tinta }))

export const respuestas = {
	...comunes(['asignacion_beta.read', 'asignacion_beta.create', 'asignacion_beta.update', 'asignacion_beta.export']),
	'GET /pagos-dias': { dias: 60, recordado: true, opciones: [60, 90, 120], minimo: 1, maximo: 730 },
	'GET /asignacion-beta/gestores': {
		gestores, sin_tocar_dias: 30, dias: 60, ritmo: { desde: '2026-12-11', hasta: '2027-01-12' }, adeudo_app: { mes: '2027-01', falta: null }, solo_equipo: false,
		total: { asignadas: suma('asignadas'), vencidas: suma('vencidas'), sin_gestion: 1, sin_tocar: suma('sin_tocar'), hoy: 0, en_app: suma('en_app'), no_vigentes: 0 },
	},
	'GET /asignacion-beta/opciones': {
		gestores: [...gestores].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((g) => ({ id_usuario: g.id_usuario, nombre: g.nombre, usuario: `ejemplo.${g.id_usuario}`, app: true, procesos: [PLAZA.id_proceso] })),
		tareas: [TAREA],
	},
	'GET /asignacion-beta/cuentas': {
		hoy: '2027-01-13', dias: 60, personas: gestores.filter((g) => g.id_usuario === 9104).map((g) => ({ id_usuario: g.id_usuario, nombre: g.nombre, estado: null, app: true })), cuentas,
	},
	'POST /asignacion-beta/lista': lote({}),
	'GET /asignacion-beta/colonias': { dias: 60, mes_adeudo: '2027-01', colonias },
	'POST /asignacion-beta/grupo': grupo,
	'POST /asignacion-beta/repartir': reparto,
	'GET /asignacion-beta/movimientos/42/cuentas': filas,
	'GET /asignacion-beta/movimientos': { total: movimientos.length, pagina: 1, por_pagina: 20, movimientos },
	'GET /asignacion-beta/movimientos/41': lote({
		id: 41, origen: 'excel', archivo: 'asignacion-de-ejemplo.xlsx', estado: 'aplicada', filas: 120, aplicado_en: '2027-01-12T17:40', aplicadas: 120,
		cambian: { cuentas: 120, nuevas: 120, de_gestor: 0, renuevan: 0, en_app: 120, asignadas_hoy: 0 }, para: [persona(9101, 60), persona(9106, 60)], de: [], rechazadas: sinNada,
	}),
	'GET /asignacion-beta/movimientos/41/cuentas': { ...filas, total: 120, filas: filas.filas.map((f) => ({ ...f, estado: 'aplicada', para: 'Alma Robles Duarte', tenia: null, asignada: null })) },
	'GET /asignacion-beta/movimientos/41/deshacer': { se_deshacen: 118, visitadas: 2, movidas: 0, regresan: [] },
}

// Las tomas. Cada marca lleva el número del paso de la ayuda al que corresponde. Cómo se señala algo en la pantalla:
//   { marca }  data-ayuda     { boton }  botón o pestaña por su texto   { campo }  campo por su etiqueta
//   { encabezado }  columna de una tabla    { texto }  la línea que empieza así    { css }
// Dos colonias marcadas, dos personas y la tarea.
const REPARTO = [
	{ clic: { css: '[aria-label="Elegir Colonia Ejemplo"]' } }, { clic: { css: '[aria-label="Elegir Colonia Prueba"]' } }, { esperar: { texto: 'Se asignarían 304' } },
	{ elegir: { css: '#gestor-lista' }, opcion: 'Bruno Cisneros Lara' }, { elegir: { css: '#gestor-lista' }, opcion: 'Daniel Ponce Rivas' }, { elegir: { css: '#tarea-lista' }, opcion: TAREA.nombre },
	{ clic: { css: 'input[type="radio"][value="cabe"]' } },
]
export const tomas = [
	{
		nombre: 'asignar-lista', ruta: '/asignacion?vista=asignar&modo=lista', listo: { boton: 'Ver qué va a cambiar' },
		antes: [
			{ escribir: { css: '#cuentas-lista' }, texto: '990011\n990012\n990013\n990014\n990015' },
			{ elegir: { css: '#gestor-lista' }, opcion: 'Elisa Tapia Moreno' },
			{ elegir: { css: '#tarea-lista' }, opcion: TAREA.nombre },
		],
		recorte: [{ marca: 'asignacion-elegir' }],
		marcas: [{ n: 2, en: { boton: 'Lista' }, lado: 'derecha' }, { n: 3, en: { boton: 'Excel' } }, { n: 4, en: { boton: 'Ver qué va a cambiar' } }],
	},
	{
		nombre: 'asignar-cambio', ruta: '/asignacion?vista=asignar&modo=lista', listo: { boton: 'Ver qué va a cambiar' },
		antes: [
			{ escribir: { css: '#cuentas-lista' }, texto: '990011\n990012\n990013\n990014\n990015' },
			{ elegir: { css: '#gestor-lista' }, opcion: 'Elisa Tapia Moreno' },
			{ elegir: { css: '#tarea-lista' }, opcion: TAREA.nombre },
			{ clic: { boton: 'Ver qué va a cambiar' } },
			{ esperar: { boton: 'Asignar 4 cuentas' } },
		],
		recorte: [{ seccion: 'Qué va a cambiar' }],
		marcas: [{ n: 5, en: { texto: 'No se asigna' } }, { n: 6, en: { boton: 'Asignar 4 cuentas' } }],
	},
	{
		nombre: 'repartir-colonias', ancho: 1000, ruta: '/asignacion?vista=asignar', listo: { css: '[data-ayuda="asignacion-colonias"] table' },
		antes: REPARTO.slice(0, 3), arriba: true,
		recorte: [{ marca: 'asignacion-elegir' }], alto: 700,
		marcas: [
			{ n: 1, en: { boton: 'Colonia' } }, { n: 1, en: { boton: 'Mapa' }, lado: 'derecha' }, { n: 2, en: { css: '[data-ayuda="asignacion-colonias"] tbody tr:nth-child(1) input' } },
			{ n: 3, en: { css: '[aria-label="Cuáles tomar"]' } },
		],
	},
	{
		nombre: 'repartir-entre', ruta: '/asignacion?vista=asignar', listo: { css: '[data-ayuda="asignacion-colonias"] table' },
		antes: [...REPARTO, { esperar: { boton: 'Ver cómo se reparte' } }],
		recorte: [{ css: '#a-quien' }],
		marcas: [{ n: 4, en: { css: '.MuiAutocomplete-root' } }, { n: 5, en: { marca: 'asignacion-repartir' } }, { n: 5, en: { boton: 'Ver cómo se reparte' } }],
	},
	{
		nombre: 'repartir-propuesta', ruta: '/asignacion?vista=asignar', listo: { css: '[data-ayuda="asignacion-colonias"] table' },
		antes: [...REPARTO, { clic: { boton: 'Ver cómo se reparte' } }, { esperar: { texto: 'Mapa no disponible' } }, { plano }],
		recorte: [{ marca: 'asignacion-reparto' }], orilla: 0,
		marcas: [{ n: 6, en: { encabezado: 'Le tocan' } }, { n: 6, en: { css: '[data-plano]' } }, { n: 6, en: { boton: 'Ver qué va a cambiar' } }],
	},
	{
		nombre: 'reasignar', ruta: '/asignacion?gestor=9104', listo: { texto: 'Seleccionar las' },
		antes: [
			{ clic: { boton: 'Vencidas', prefijo: true } },
			{ clic: { css: '[role="dialog"] input[type="checkbox"]' } },
			{ elegir: { campo: 'Reasignar a…' }, opcion: 'Elisa Tapia Moreno' },
		],
		recorte: [{ css: '[role="dialog"]' }], orilla: 0, alto: 470,
		marcas: [{ n: 2, en: { css: '[role="dialog"] input[type="checkbox"]' } }, { n: 3, en: { campo: 'Reasignar a…' } }, { n: 4, en: { boton: 'Reasignar' } }],
	},
	{
		nombre: 'quitar', ruta: '/asignacion?gestor=9104', listo: { texto: 'Seleccionar las' },
		antes: [{ clic: { css: '[role="dialog"] tbody tr:nth-child(1) input[type="checkbox"]' } }, { clic: { css: '[role="dialog"] tbody tr:nth-child(2) input[type="checkbox"]' } }],
		recorte: [{ css: '[role="dialog"]' }], orilla: 0, alto: 470,
		marcas: [{ n: 2, en: { css: '[role="dialog"] tbody tr:nth-child(1) input[type="checkbox"]' } }, { n: 3, en: { boton: 'Dejar sin gestor' } }],
	},
	{
		nombre: 'quien-tiene-lugar', ancho: 760, ruta: '/asignacion?orden=alcanza_dias.asc', listo: { encabezado: 'Le alcanza para' },
		antes: [{ deslizar: { marca: 'asignacion-gestores' } }],
		recorte: [{ marca: 'asignacion-gestores' }],
		marcas: [{ n: 1, en: { encabezado: 'Le alcanza para' }, lado: 'derecha' }, { n: 2, en: { css: '[data-ayuda="asignacion-gestores"] tbody tr:nth-child(2) td:nth-child(2)' } }, { n: 3, en: { encabezado: 'Vencidas' } }],
	},
	{
		nombre: 'deshacer-lista', ancho: 780, ruta: '/asignacion?vista=movimientos', listo: { marca: 'asignacion-lista-movimientos' },
		recorte: [{ marca: 'asignacion-lista-movimientos' }],
		marcas: [{ n: 1, en: { css: '[data-ayuda="asignacion-lista-movimientos"] button' } }],
	},
	{
		nombre: 'deshacer-confirmar', ruta: '/asignacion?vista=movimientos&movimiento=41', listo: { boton: 'Deshacer…' },
		recorte: [{ css: '[role="dialog"]' }], orilla: 0, alto: 420,
		marcas: [{ n: 2, en: { boton: 'Deshacer…' } }],
	},
	{
		nombre: 'deshacer-dialogo', ruta: '/asignacion?vista=movimientos&movimiento=41', listo: { boton: 'Deshacer…' },
		antes: [{ clic: { boton: 'Deshacer…' } }, { esperar: { boton: 'Deshacer 118' } }],
		recorte: [{ css: '.MuiDialog-paper' }], orilla: 0,
		marcas: [{ n: 3, en: { boton: 'Deshacer 118' } }],
	},
]
