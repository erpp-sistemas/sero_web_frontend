// S21: imágenes de la ayuda de Descargar gestiones. Datos INVENTADOS (ver comun.mjs y operacion.mjs).
import { comunes } from './comun.mjs'
import { hora } from './operacion.mjs'

const campo = (clave, grupo, nombre, ayuda = '') => ({ clave, grupo, nombre, ayuda, disponible_pct: 100 })
const CAMPOS = [
	campo('cuenta', 'visita', 'Cuenta'), campo('fecha', 'visita', 'Fecha', 'Día y hora de la visita'), campo('gestor', 'visita', 'Gestor'), campo('estatus', 'visita', 'Estatus del predio'),
	campo('estado', 'visita', 'Estado de la visita', 'Completa o incompleta'), campo('tarea', 'visita', 'Tarea'), campo('colonia', 'domicilio', 'Colonia'), campo('calle', 'domicilio', 'Calle y número'),
]
const basico = ['cuenta', 'fecha', 'gestor', 'estatus', 'estado', 'colonia'].map((clave) => ({ clave }))

export const respuestas = {
	...comunes(['operacion.read', 'operacion.export']),
	'GET /operacion/descargas': {
		descargas: [], espacio: { usado_mb: 12, limite_mb: 2048, pct: 1, libre_disco_mb: 90000, minimo_libre_mb: 2048, horas_conservar: 24, estado: 'ok' },
	},
	'GET /operacion/descargas/catalogo': {
		grupos: [{ clave: 'visita', nombre: 'Datos de la visita', permitido: true }, { clave: 'domicilio', nombre: 'Domicilio', permitido: true }],
		campos: CAMPOS, basico, plantillas: [], ultima: basico, disponibilidad_calculada_en: hora('06:00'), max_columnas: 60,
	},
}

export const tomas = [
	{
		nombre: 'descargas-columnas', ruta: '/operacion/descargas', ancho: 1140, listo: { marca: 'descargas-columnas' },
		antes: [{ clic: { boton: 'Datos de la visita · 5 de 6' } }],
		recorte: [{ marca: 'descargas-columnas' }, { boton: 'Preparar descarga' }], arriba: true,
		marcas: [{ n: 2, en: { css: 'input[aria-label="Cuenta"]' } }, { n: 3, en: { css: 'button[aria-label="Bajar Cuenta"]' } }, { n: 4, en: { boton: 'Preparar descarga' } }],
	},
]
