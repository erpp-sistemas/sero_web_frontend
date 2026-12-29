// S21: imágenes de la ayuda de Fotos de las visitas. Datos INVENTADOS (ver comun.mjs y operacion.mjs).
import { comunes } from './comun.mjs'
import { CONTEXTO, FOTO, GESTORES, MOTIVOS, PUEDE_FOTOS, hora } from './operacion.mjs'

const [DIA, GESTOR] = ['2027-01-12', GESTORES.alma]
const visita = (id, h, datos = {}) => ({ id_gestion: id, dia: DIA, hora: h, gestor: GESTOR[1], proceso: '1ra carta', ...datos })
// Lo que "encuentra" el servidor para cada archivo, según su nombre.
const POR_NOMBRE = {
	'990011 F 12-01.jpg': { cuenta: '990011', tipo: 'fachada', estado: 'ok', incluir: true, se_puede_subir: true, visita: visita(70001, '09:10') },
	'990012 F 12-01.jpg': { cuenta: '990012', tipo: 'fachada', estado: 'ok', incluir: true, se_puede_subir: true, visita: visita(70002, '10:24') },
	'99O013 E 12-01.jpg': { cuenta: '99O013', tipo: 'evidencia', estado: 'cuenta_no_existe', incluir: false, se_puede_subir: false, mensaje: 'No hay una cuenta 99O013.', sugerencias: ['990013'] },
}
const resolver = ({ archivos = [] }) => ({ archivos: archivos.map((a) => ({ i: a.i, fecha: DIA, fecha_origen: 'nombre', mensaje: '', sugerencias: [], opciones: [], ...(POR_NOMBRE[a.nombre] ?? { estado: 'sin_cuenta', incluir: false, se_puede_subir: false }) })) })

const foto = (tipo, h) => FOTO(tipo, h, { id: `f${tipo}${h}`, id_foto: 1, clase_original: tipo, hora: hora(h, DIA), fecha: hora(h, DIA), subida_en: null, subida_por: null, aprobada_por: null, aprobada_en: null, reemplazada: false })
const VISITA_CUENTA = {
	id: 70002, cuenta: '990012', dia: DIA, hora: hora('10:24', DIA), id_gestor: GESTOR[0], gestor: GESTOR[1], id_proceso: CONTEXTO.id_proceso, proceso: '1ra carta', estatus_predio: 'Predio localizado',
	estado: 'incompleta', faltan: ['Falta la foto de fachada'], sin_fachada: true, sin_evidencia: false, es_de_hoy: false, fotos: [foto('evidencia', '10:26')], cambios: [], puede_fecha: { ok: true, pide_comentario: false }, comparten_fotos: 0,
}
const carga = (id, creado, forma, total, extra = {}) => ({
	id, motivo: 'La foto no subió desde el teléfono', forma, estado: 'terminada', total, creado_en: hora(creado, DIA), terminado_en: hora(creado, DIA), subidas: total, por_subir: 0, canceladas: 0, por_aprobar: 0,
	aplicadas: total, deshechas: 0, quitadas: 0, rechazadas: 0, estado_real: 'aplicada', estado_texto: 'Aplicada', quitadas_o_deshechas: 0, puede_deshacer: true, ...extra,
})

export const respuestas = {
	...comunes(['operacion.read', 'operacion_fotos.read', 'operacion_fotos.create', 'operacion_fotos.update', 'operacion_fotos.deactivate']),
	'GET /operacion/fotos/gestores': { gestores: [GESTORES.alma, GESTORES.bruno, GESTORES.carla].map(([id, nombre]) => ({ id, nombre })) },
	'GET /operacion/fotos/cargas': {
		max_por_lote: 500, max_en_curso: 5, reglas: PUEDE_FOTOS.reglas, motivo_por_forma: { una: 'no_subio', nombre: 'no_subio', captura: 'no_subio' }, motivos: MOTIVOS,
		lotes: [carga(41, '18:05', 'nombre', 14), carga(40, '12:30', 'captura', 6), carga(39, '09:15', 'una', 2, { aplicadas: 0, deshechas: 2, estado_real: 'deshecha', estado_texto: 'Deshecha', puede_deshacer: false })],
	},
	'GET /operacion/fotos/cuentas': { cuentas: [] },
	'GET /operacion/fotos/cuenta/990012': {
		cuenta: '990012', direccion: 'Calle Muestra 8, Colonia Ejemplo', existe: true, visitas: [VISITA_CUENTA], mas_visitas: 0, ajenas: [], puede_fotos: PUEDE_FOTOS, motivos: MOTIVOS,
	},
	'POST /operacion/fotos/resolver': resolver,
}

export const tomas = [
	{
		nombre: 'fotos-nombre', ruta: '/operacion/fotos?pestana=archivos', ancho: 1140, listo: { marca: 'fotos-elegir' },
		antes: [{ archivos: 'input[aria-label="Fotos o ZIP con nombre"]', nombres: Object.keys(POR_NOMBRE) }, { esperar: { boton: 'Subir 2 fotos' } }],
		recorte: [{ css: '[aria-label="Fotos elegidas"]' }, { boton: 'Subir 2 fotos' }],
		marcas: [{ n: 3, en: { css: '[aria-label="Filtrar fotos"]' } }, { n: 4, en: { boton: 'Corregir ›' } }, { n: 5, en: { boton: 'Subir 2 fotos' } }],
		arriba: true,
	},
	{
		nombre: 'fotos-captura', ruta: '/operacion/fotos?pestana=captura', ancho: 1140, listo: { marca: 'fotos-captura' },
		antes: [{ archivos: 'input[aria-label="Fotos para captura rápida"]', nombres: ['990012 F 12-01.jpg'] }, { esperar: { boton: 'Guardar y seguir (Enter)' } }],
		recorte: [{ css: '[aria-label="Capturar las fotos"]' }], arriba: true,
		marcas: [{ n: 2, en: { css: '#captura-cuenta' } }, { n: 3, en: { texto: 'Fachada (F)' } }, { n: 3, en: { boton: 'Guardar y seguir (Enter)' } }],
	},
	{
		nombre: 'fotos-una', ruta: '/operacion/fotos?pestana=una&cuenta=990012', ancho: 1140, listo: { marca: 'fotos-buscar' },
		antes: [{ esperar: { boton: 'Agregar' } }],
		recorte: [{ marca: 'fotos-buscar' }, { css: 'article[aria-label^="Visita del"]' }], arriba: true,
		marcas: [{ n: 1, en: { marca: 'fotos-buscar' } }, { n: 2, en: { boton: 'Agregar' } }],
	},
	{
		nombre: 'fotos-cargas', ruta: '/operacion/fotos?pestana=cargas', ancho: 1140, listo: { marca: 'fotos-cargas' },
		antes: [{ esperar: { boton: 'Deshacer carga' } }],
		recorte: [{ marca: 'fotos-cargas' }], arriba: true,
		marcas: [{ n: 2, en: { boton: 'Deshacer carga' } }],
	},
]
