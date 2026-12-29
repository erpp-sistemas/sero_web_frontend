// S21: imágenes de la ayuda de Mi cuenta. Datos INVENTADOS: equipos, direcciones y fechas que no existen.
import { comunes, PERSONA, PLAZA } from './comun.mjs'

const sesion = (id, dispositivo, actual, uso) => ({ id_sesion: id, dispositivo, ip: '192.0.2.' + id, entro_en: '2027-01-11T08:00:00', ultimo_uso: uso, actual })

export const respuestas = {
	...comunes(['mi_cuenta.read']),
	'GET /mi-cuenta/datos': { nombre: PERSONA.nombre ?? 'Persona de ejemplo', foto: '', usuario: 'persona@ejemplo.com', correo: 'persona@ejemplo.com', puesto: null, rol: 'Superadmin', jefe: null, app: false, todas_las_plazas: true, plazas: [] },
	'GET /mi-cuenta/preferencias': { tema: 'claro', plaza: null, plaza_disponible: true },
	'GET /mi-cuenta/dias': { opciones: [60, 90, 120], minimo: 1, maximo: 730, lineas: [{ id_plaza: PLAZA.id_plaza, id_servicio: 1, plaza: 'Plaza de ejemplo', servicio: 'Predial', dias: 60 }] },
	'GET /mi-cuenta/sesiones': { disponible: true, sesiones: [sesion(1, 'Chrome en Windows', true, '2027-01-13T10:10:00'), sesion(2, 'Safari en iPhone', false, '2027-01-12T19:40:00'), sesion(3, 'Edge en Windows', false, '2027-01-08T12:05:00')] },
	'GET /mi-cuenta/entradas': { entradas: [] },
}

export const tomas = [
	{
		nombre: 'mi-cuenta-preferencias', ruta: '/mi-cuenta?ver=preferencias', ancho: 1140, listo: { marca: 'mi-cuenta-contenido' },
		recorte: [{ seccion: 'Tema' }, { seccion: 'Días para contar un pago como válido' }], arriba: true,
		marcas: [{ n: 2, en: { seccion: 'Tema' } }, { n: 3, en: { seccion: 'Plaza al entrar' } }, { n: 3, en: { seccion: 'Días para contar un pago como válido' } }],
	},
	{
		nombre: 'mi-cuenta-sesiones', ruta: '/mi-cuenta?ver=seguridad', ancho: 1140, listo: { boton: 'Cerrar las demás' },
		recorte: [{ seccion: 'Dónde está abierta tu cuenta' }], arriba: true,
		marcas: [{ n: 2, en: { texto: 'Safari en iPhone' } }, { n: 3, en: { css: 'button[aria-label="Cerrar la sesión de Safari en iPhone"]' } }, { n: 3, en: { boton: 'Cerrar las demás' } }],
	},
]
