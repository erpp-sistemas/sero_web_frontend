// S05-H5.1: mapa con la ÚLTIMA VISITA de hoy de cada gestor (no es su posición actual: la app ya no manda recorrido
// porque la app no hace seguimiento de ubicación). Trabajando: verde con borde tinta; sin actividad: ámbar y más grande;
// terminó: círculo hueco gris (color, tamaño y forma distintos).
// Los datos se cambian sin volver a crear el mapa (sin parpadeo); el encuadre solo se ajusta la primera vez o al
// cambiar de proceso.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MAPBOX_TOKEN } from '../../../config/mapbox'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { Tarjeta } from '../../../components/piezas'
import useColores from '../../../tema/useColores'
import { DETALLE_WEBGL, crearMapa, quitarMapa } from '../../../utils/mapaSeguro'
import { AvisoMapa } from '../../../components/mapa/LimiteMapa'
import { TEXTOS_MAPA, controlesVisibles } from '../../../components/mapa/controles'
import { estiloPor, hora, textoEstado } from './utilidades'

const FUENTE = 'ultimas-visitas'

const geojson = (puntos, c) => ({
	type: 'FeatureCollection',
	features: puntos.map((p) => ({
		type: 'Feature',
		geometry: { type: 'Point', coordinates: [p.longitud, p.latitud] },
		properties: {
			id: p.id_usuario,
			nombre: p.nombre,
			estado: p.estado,
			relleno: estiloPor(p.estado, c).relleno,
			borde: estiloPor(p.estado, c).borde,
			radio: estiloPor(p.estado, c).radio,
			grosor: estiloPor(p.estado, c).grosor,
			opacidad: estiloPor(p.estado, c).opacidad,
			ultima: hora(p.ultima_visita),
			textoEstado: textoEstado(p),
			resaltado: p.resaltado ? 1 : 0,
		},
	})),
})

const encuadrar = (mapa, puntos) => {
	if (!puntos.length) return
	const limites = new mapboxgl.LngLatBounds()
	puntos.forEach((p) => limites.extend([p.longitud, p.latitud]))
	mapa.fitBounds(limites, { padding: 48, maxZoom: 15, duration: 0 })
}

const Leyenda = ({ estado, texto }) => {
	const e = estiloPor(estado, useColores())
	const lado = e.radio * 2
	return (
		<Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, fontSize: letra.nota, color: colores.texto2 }}>
			<Box component="span" aria-hidden sx={{ width: lado, height: lado, borderRadius: '50%', bgcolor: e.opacidad ? e.relleno : 'transparent', border: `${e.grosor}px solid ${e.borde}`, boxSizing: 'border-box' }} />
			{texto}
		</Box>
	)
}
Leyenda.propTypes = { estado: PropTypes.string, texto: PropTypes.string }

const MapaHoy = ({ puntos, claveEncuadre, subtitulo = 'Cada punto es dónde registró su última visita de hoy, no dónde está ahora.' }) => {
	const contenedor = useRef(null)
	const mapa = useRef(null)
	const listo = useRef(false)
	const ultimoEncuadre = useRef(null)
	const puntosRef = useRef(puntos)
	const camara = useRef(null) // S13-3: al cambiar de tema el mapa se vuelve a crear donde estaba
	const c = useColores()
	// falla: null | 'token' (sin llave o rechazada) | 'webgl' (el navegador no pudo iniciarlo) | 'perdido' (perdió el contexto)
	const [falla, setFalla] = useState(MAPBOX_TOKEN ? null : 'token')
	const [intento, setIntento] = useState(0)
	puntosRef.current = puntos

	useEffect(() => {
		if (!MAPBOX_TOKEN || !contenedor.current) return undefined
		mapboxgl.accessToken = MAPBOX_TOKEN
		const m = crearMapa({
			container: contenedor.current,
			style: c.mapa, locale: TEXTOS_MAPA,
			center: camara.current?.center ?? [-101.19, 19.70],
			zoom: camara.current?.zoom ?? 11,
			attributionControl: true,
		}, { onFalla: setFalla })
		if (!m) return undefined
		mapa.current = m
		// Si algo falla al prepararlo, se quita aquí (React no corre la limpieza de un efecto que falló).
		try {
			m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
			m.on('error', (e) => {
				if (e?.error?.status === 401 || e?.error?.status === 403) setFalla('token')
			})
			m.on('load', () => {
				m.addSource(FUENTE, { type: 'geojson', data: geojson(puntosRef.current, c) })
				m.addLayer({
					id: FUENTE,
					type: 'circle',
					source: FUENTE,
					layout: { 'circle-sort-key': ['get', 'radio'] }, // los grandes (sin actividad) encima
					paint: {
						'circle-color': ['get', 'relleno'],
						'circle-opacity': ['get', 'opacidad'],
						'circle-radius': ['case', ['==', ['get', 'resaltado'], 1], ['+', ['get', 'radio'], 2], ['get', 'radio']],
						'circle-stroke-color': ['get', 'borde'],
						'circle-stroke-width': ['case', ['==', ['get', 'resaltado'], 1], ['+', ['get', 'grosor'], 1.5], ['get', 'grosor']],
					},
				})
				m.on('click', FUENTE, (e) => {
					const p = e.features?.[0]?.properties
					if (!p) return
					const nodo = document.createElement('div')
					nodo.style.font = `${c.letra.apoyo}px ${c.fuente}`
					nodo.style.color = c.tinta
					const nombre = document.createElement('strong')
					nombre.style.fontWeight = '500'
					nombre.textContent = p.nombre
					const detalle = document.createElement('div')
					detalle.style.color = c.texto2
					detalle.textContent = `Última visita (${p.ultima}) · ${p.textoEstado}`
					nodo.append(nombre, detalle)
					new mapboxgl.Popup({ closeButton: false, offset: 10 }).setLngLat(e.lngLat).setDOMContent(nodo).addTo(m)
				})
				m.on('mouseenter', FUENTE, () => { m.getCanvas().style.cursor = 'pointer' })
				m.on('mouseleave', FUENTE, () => { m.getCanvas().style.cursor = '' })
				listo.current = true
				if (!camara.current) encuadrar(m, puntosRef.current)
				camara.current = null
			})
		} catch (error) {
			quitarMapa(m)
			mapa.current = null
			throw error
		}
		return () => {
			if (listo.current) camara.current = { center: m.getCenter(), zoom: m.getZoom() }
			listo.current = false
			quitarMapa(m)
			mapa.current = null
		}
	}, [intento, c])

	// Si falla, el mapa se quita de inmediato (libera su contexto WebGL); "Reintentar" lo vuelve a crear.
	useEffect(() => {
		if (!falla || !mapa.current) return
		listo.current = false
		quitarMapa(mapa.current)
		mapa.current = null
	}, [falla])

	// Datos nuevos: se reemplaza la fuente; el encuadre solo cambia con el proceso.
	useEffect(() => {
		const m = mapa.current
		if (!m || !listo.current) return
		m.getSource(FUENTE)?.setData(geojson(puntos, c))
		if (ultimoEncuadre.current !== claveEncuadre) {
			ultimoEncuadre.current = claveEncuadre
			encuadrar(m, puntos)
		}
	}, [puntos, claveEncuadre, c])

	return (
		<Tarjeta id="titulo-mapa" titulo="Última visita de cada gestor" descripcion={subtitulo} sx={{ height: '100%' }}>
			{falla === 'token' ? (
				<AvisoMapa alto={360} titulo="Mapa no disponible" />
			) : falla ? (
				<AvisoMapa
					alto={360}
					titulo={falla === 'perdido' ? 'El mapa dejó de responder' : 'No se pudo cargar el mapa en este navegador'}
					detalle={DETALLE_WEBGL}
					onReintentar={() => { setFalla(null); setIntento((i) => i + 1) }}
				/>
			) : (
				<Box ref={contenedor} role="region" aria-label="Mapa de la última visita de cada gestor" sx={{ height: 360, border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, overflow: 'hidden', ...controlesVisibles }} />
			)}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 1.5 }}>
				<Leyenda estado="trabajando" texto="Trabajando" />
				<Leyenda estado="sin_actividad" texto="Sin actividad" />
				<Leyenda estado="termino" texto="Terminó" />
				{puntos.length === 0 && <Typography component="span" sx={{ fontSize: letra.nota, color: colores.texto3 }}>Aún no hay visitas hoy.</Typography>}
			</Box>
		</Tarjeta>
	)
}

MapaHoy.propTypes = {
	puntos: PropTypes.array.isRequired,
	claveEncuadre: PropTypes.string,
	subtitulo: PropTypes.string,
}

export default MapaHoy
