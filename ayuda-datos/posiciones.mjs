// S21: imágenes de la ayuda de Posiciones de predios. Datos INVENTADOS (ver comun.mjs y operacion.mjs).
import { comunes } from './comun.mjs'
import { GESTORES, hora } from './operacion.mjs'

const MOTIVOS = [{ clave: 'visitas_coinciden', texto: 'Las visitas coinciden en ese lugar' }, { clave: 'domicilio', texto: 'Revisé el domicilio' }, { clave: 'otro', texto: 'Otro' }]
const sugerencia = (extra = {}) => ({
	latitud: 19.4126, longitud: -99.1109, origen: 'visitas', origen_texto: 'Visitas', verificada: true, visitas_coinciden: 3, fecha_origen: hora('11:20', '2027-01-08'), id_gestion: 70002,
	gestor: GESTORES.alma[1], texto_origen: '3 visitas completas coinciden en este lugar.', detalle_origen: null, metros: 140, ...extra,
})
const punto = { latitud: 19.4114, longitud: -99.1102 }
const fila = (cuenta, n, extra = {}) => ({ cuenta, id_domicilio: 800 + n, domicilio: `Calle Muestra ${n * 4}`, colonia: 'Colonia Ejemplo', codigo_postal: '00000', posicion: { latitud: 0, longitud: 0 }, posicion_vista: { latitud: 0, longitud: 0 }, cuentas_en_el_punto: 1, metros_al_centro: null, sugerencia: null, ...extra })

export const respuestas = {
	...comunes(['operacion.read', 'predio_posicion.read', 'predio_posicion.update', 'predio_posicion.create', 'predio_posicion.export']),
	'GET /operacion/posiciones/catalogo': { motivos: MOTIVOS },
	'GET /operacion/posiciones/listas': { sin_posicion: { total: 48, con_sugerencia: 6 }, aproximadas: { total: 112, con_sugerencia: 70 }, fuera_del_area: { total: 2, con_sugerencia: 1 } },
	'GET /operacion/posiciones/colonias': { colonias: [{ colonia: 'Colonia Ejemplo' }, { colonia: 'Colonia Prueba' }] },
	'GET /operacion/posiciones/listas/sin_posicion': {
		tipo: 'sin_posicion', pagina: 1, por_pagina: 25, minimo: 0, total: 4, conteos_sugerencia: { todas: 4, confiable: 2, de_una_visita: 1, sin_sugerencia: 1 },
		filas: [
			fila('990011', 1, { sugerencia: sugerencia() }), fila('990012', 2, { sugerencia: sugerencia({ visitas_coinciden: 2, texto_origen: '2 visitas completas coinciden en este lugar.' }) }),
			fila('990013', 3, { sugerencia: sugerencia({ verificada: false, visitas_coinciden: 1, texto_origen: 'Una visita completa estuvo en este lugar.' }) }), fila('990014', 4),
		],
	},
	'GET /operacion/posiciones/cuenta/990012': {
		cuenta: '990012', id_domicilio: 802, domicilio: 'Calle Muestra 8', colonia: 'Colonia Ejemplo', codigo_postal: '00000', posicion: punto, posicion_vista: punto, cuentas_en_el_punto: 1, estado: 'ok',
		metros_al_centro: 900, centro_plaza: punto, sugerencia: sugerencia(), historial: [], id_cambio_deshacible: null,
	},
	'GET /operacion/posiciones/cargas': { cargas: [] },
}

export const tomas = [
	{
		nombre: 'posiciones-corregir', ruta: '/operacion/posiciones?vista=buscar&cuenta=990012', ancho: 1140, listo: { boton: 'Usar sugerencia' },
		antes: [{ clic: { boton: 'Usar sugerencia' } }, { plano: [{ x: 42, y: 55, n: 'N', relleno: '#254061', tinta: '#FFFFFF' }], aviso: 'No se pudo cargar el mapa' }],
		recorte: [{ marca: 'posiciones-buscar' }, { boton: 'Guardar posición' }], arriba: true,
		marcas: [{ n: 3, en: { boton: 'Usar sugerencia' } }, { n: 4, en: { css: 'main .MuiInputBase-root:has(.MuiSelect-select)' } }, { n: 4, en: { boton: 'Guardar posición' } }],
	},
	{
		nombre: 'posiciones-sugerencias', ruta: '/operacion/posiciones?vista=sin_posicion', ancho: 1140, listo: { marca: 'posiciones-lista' },
		antes: [{ clic: { css: 'input[aria-label="Elegir las confiables de esta página"]' } }, { esperar: { boton: 'Usar sugerencia en 2 cuentas' } }],
		recorte: [{ marca: 'posiciones-lista' }], arriba: true,
		marcas: [{ n: 2, en: { css: 'input[aria-label="Elegir las confiables de esta página"]' } }, { n: 3, en: { boton: 'Usar sugerencia en 2 cuentas' } }],
	},
	{
		nombre: 'posiciones-archivo', ruta: '/operacion/posiciones?vista=carga', ancho: 1140, listo: { marca: 'posiciones-archivo' },
		recorte: [{ marca: 'posiciones-archivo' }], arriba: true,
		marcas: [{ n: 1, en: { boton: 'Descargar plantilla completa' } }, { n: 3, en: { boton: 'Revisar archivo' } }],
	},
]
