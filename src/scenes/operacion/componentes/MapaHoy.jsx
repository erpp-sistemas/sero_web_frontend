// S05-H5.1: mapa con la ÚLTIMA VISITA de hoy de cada gestor (no es su posición actual: la app ya no manda recorrido
// desde diciembre de 2025). Verde trabajando; ámbar y más grande sin actividad; marino terminó.
// Los datos se cambian sin volver a crear el mapa (sin parpadeo); el encuadre solo se ajusta la primera vez o al
// cambiar de proceso.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import MapOutlinedIcon from '@mui/icons-material/MapOutlined'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MAPBOX_TOKEN } from '../../../config/mapbox'
import { colores } from '../../../tema/seroTheme'
import { colorEstado, hora, textoEstado } from './utilidades'

const FUENTE = 'ultimas-visitas'

const geojson = (puntos) => ({
	type: 'FeatureCollection',
	features: puntos.map((p) => ({
		type: 'Feature',
		geometry: { type: 'Point', coordinates: [p.longitud, p.latitud] },
		properties: {
			id: p.id_usuario,
			nombre: p.nombre,
			estado: p.estado,
			color: colorEstado[p.estado] ?? colores.marino,
			radio: p.estado === 'sin_actividad' ? 9 : 6,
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

const Leyenda = ({ color, grande, texto }) => (
	<Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, fontSize: 12, color: colores.texto2 }}>
		<Box component="span" aria-hidden sx={{ width: grande ? 14 : 10, height: grande ? 14 : 10, borderRadius: '50%', bgcolor: color, border: '1.5px solid #fff', boxShadow: `0 0 0 1px ${colores.borde}` }} />
		{texto}
	</Box>
)
Leyenda.propTypes = { color: PropTypes.string, grande: PropTypes.bool, texto: PropTypes.string }

const MapaHoy = ({ puntos, claveEncuadre }) => {
	const contenedor = useRef(null)
	const mapa = useRef(null)
	const listo = useRef(false)
	const ultimoEncuadre = useRef(null)
	const puntosRef = useRef(puntos)
	const [falla, setFalla] = useState(!MAPBOX_TOKEN)
	puntosRef.current = puntos

	useEffect(() => {
		if (!MAPBOX_TOKEN || !contenedor.current) return undefined
		let m
		try {
			mapboxgl.accessToken = MAPBOX_TOKEN
			m = new mapboxgl.Map({
				container: contenedor.current,
				style: 'mapbox://styles/mapbox/light-v11',
				center: [-101.19, 19.70],
				zoom: 11,
				attributionControl: true,
			})
		} catch {
			setFalla(true)
			return undefined
		}
		mapa.current = m
		m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
		m.on('error', (e) => {
			if (e?.error?.status === 401 || e?.error?.status === 403) setFalla(true)
		})
		m.on('load', () => {
			m.addSource(FUENTE, { type: 'geojson', data: geojson(puntosRef.current) })
			m.addLayer({
				id: FUENTE,
				type: 'circle',
				source: FUENTE,
				paint: {
					'circle-color': ['get', 'color'],
					'circle-radius': ['get', 'radio'],
					'circle-stroke-color': ['case', ['==', ['get', 'resaltado'], 1], colores.tinta, '#FFFFFF'],
					'circle-stroke-width': ['case', ['==', ['get', 'resaltado'], 1], 2.5, 1.5],
				},
			})
			m.on('click', FUENTE, (e) => {
				const p = e.features?.[0]?.properties
				if (!p) return
				const nodo = document.createElement('div')
				nodo.style.font = "13px 'Inter Tight', sans-serif"
				nodo.style.color = colores.tinta
				const nombre = document.createElement('strong')
				nombre.style.fontWeight = '500'
				nombre.textContent = p.nombre
				const detalle = document.createElement('div')
				detalle.style.color = colores.texto2
				detalle.textContent = `Última visita (${p.ultima}) · ${p.textoEstado}`
				nodo.append(nombre, detalle)
				new mapboxgl.Popup({ closeButton: false, offset: 10 }).setLngLat(e.lngLat).setDOMContent(nodo).addTo(m)
			})
			m.on('mouseenter', FUENTE, () => { m.getCanvas().style.cursor = 'pointer' })
			m.on('mouseleave', FUENTE, () => { m.getCanvas().style.cursor = '' })
			listo.current = true
			encuadrar(m, puntosRef.current)
		})
		return () => {
			listo.current = false
			m.remove()
			mapa.current = null
		}
	}, [])

	// Datos nuevos: se reemplaza la fuente; el encuadre solo cambia con el proceso.
	useEffect(() => {
		const m = mapa.current
		if (!m || !listo.current) return
		m.getSource(FUENTE)?.setData(geojson(puntos))
		if (ultimoEncuadre.current !== claveEncuadre) {
			ultimoEncuadre.current = claveEncuadre
			encuadrar(m, puntos)
		}
	}, [puntos, claveEncuadre])

	return (
		<Box component="section" aria-labelledby="titulo-mapa" sx={{ minWidth: 0 }}>
			<Typography id="titulo-mapa" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 0.5 }}>
				Última visita de cada gestor
			</Typography>
			<Typography sx={{ fontSize: 13, color: colores.texto3, mb: 1.5 }}>
				Cada punto es dónde registró su última visita de hoy, no dónde está ahora.
			</Typography>
			{falla ? (
				<Box sx={{ height: 360, border: `1px solid ${colores.linea}`, borderRadius: '4px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: colores.banda }}>
					<MapOutlinedIcon sx={{ fontSize: 32, color: colores.deshabilitado }} />
					<Typography sx={{ color: colores.texto2, mt: 1 }}>Mapa no disponible</Typography>
				</Box>
			) : (
				<Box ref={contenedor} role="region" aria-label="Mapa de la última visita de cada gestor" sx={{ height: 360, border: `1px solid ${colores.linea}`, borderRadius: '4px', overflow: 'hidden' }} />
			)}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 1 }}>
				<Leyenda color={colorEstado.trabajando} texto="Trabajando" />
				<Leyenda color={colorEstado.sin_actividad} grande texto="Sin actividad" />
				<Leyenda color={colorEstado.termino} texto="Terminó" />
				{puntos.length === 0 && <Typography component="span" sx={{ fontSize: 12, color: colores.texto3 }}>Aún no hay visitas hoy.</Typography>}
			</Box>
		</Box>
	)
}

MapaHoy.propTypes = {
	puntos: PropTypes.array.isRequired,
	claveEncuadre: PropTypes.string,
}

export default MapaHoy
