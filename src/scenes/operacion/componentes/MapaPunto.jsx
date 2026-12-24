// S05-H5.9: mapa pequeño para corregir la ubicación de una visita. Muestra la ubicación original (círculo gris con
// número "O"), la de hoy de la visita ("V", S05-H5.17), el domicilio de la cuenta (cuadro marino "D") y el punto nuevo (verde con borde tinta). Si `alHacerClic`
// existe, un clic en el mapa marca el punto nuevo. Forma y letra además del color (DESIGN.md: nunca solo color).
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MAPBOX_TOKEN } from '../../../config/mapbox'
import { colores, esquinas } from '../../../tema/nombres'
import useColores from '../../../tema/useColores'
import { DETALLE_WEBGL, crearMapa, quitarMapa } from '../../../utils/mapaSeguro'
import { AvisoMapa } from '../../../components/mapa/LimiteMapa'
import { TEXTOS_MAPA, controlesVisibles } from '../../../components/mapa/controles'

const marca = (texto, { fondo, borde, color, forma }, c) => {
	const el = document.createElement('div')
	el.textContent = texto
	Object.assign(el.style, {
		width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: `${c.letra.chica}px`, fontWeight: '500',
		background: fondo, border: `2px solid ${borde}`, color, borderRadius: forma === 'cuadro' ? `${c.esquinas.marca}px` : '50%', fontFamily: c.fuente,
	})
	return el
}

const MapaPunto = ({ original, actual, domicilio, sugerencia, nuevo, alHacerClic, alto = 300, etiquetaMapa = 'Mapa para marcar la ubicación' }) => {
	const c = useColores()
	const contenedor = useRef(null)
	const mapa = useRef(null)
	const marcas = useRef([])
	const cargado = useRef(false) // el mapa de ahora ya cargó (`listo` sigue en verdadero un momento al cambiar de tema)
	const camara = useRef(null) // S13-3: al cambiar de tema el mapa se vuelve a crear donde estaba
	const clic = useRef(alHacerClic)
	clic.current = alHacerClic
	const [falla, setFalla] = useState(MAPBOX_TOKEN ? null : 'token')
	const [intento, setIntento] = useState(0)
	const [listo, setListo] = useState(false)

	useEffect(() => {
		if (!MAPBOX_TOKEN || !contenedor.current) return undefined
		mapboxgl.accessToken = MAPBOX_TOKEN
		const centro = nuevo ?? actual ?? original ?? domicilio ?? sugerencia ?? { lat: 19.7, lon: -101.19 }
		const m = crearMapa({ container: contenedor.current, style: c.mapa, locale: TEXTOS_MAPA, center: camara.current?.center ?? [centro.lon, centro.lat], zoom: camara.current?.zoom ?? 16 }, { onFalla: setFalla })
		if (!m) return undefined
		mapa.current = m
		m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
		m.on('click', (e) => clic.current?.({ lat: Math.round(e.lngLat.lat * 1e7) / 1e7, lon: Math.round(e.lngLat.lng * 1e7) / 1e7 }))
		cargado.current = false
		m.on('load', () => { cargado.current = true; setListo(true) })
		return () => {
			if (cargado.current) camara.current = { center: m.getCenter(), zoom: m.getZoom() }
			setListo(false)
			marcas.current.forEach((x) => x.remove())
			marcas.current = []
			quitarMapa(m)
			mapa.current = null
		}
	}, [intento, c]) // eslint-disable-line react-hooks/exhaustive-deps

	useEffect(() => {
		if (!falla || !mapa.current) return
		quitarMapa(mapa.current)
		mapa.current = null
	}, [falla])

	// Marcas y encuadre.
	useEffect(() => {
		const m = mapa.current
		if (!m || !listo || !cargado.current) return
		marcas.current.forEach((x) => x.remove())
		marcas.current = []
		const puntos = []
		const poner = (p, el, arrastrable = false) => {
			if (!p) return
			const mk = new mapboxgl.Marker({ element: el, draggable: arrastrable }).setLngLat([p.lon, p.lat]).addTo(m)
			// S05-H5.14: el punto nuevo también se puede arrastrar.
			if (arrastrable) mk.on('dragend', () => { const ll = mk.getLngLat(); clic.current?.({ lat: Math.round(ll.lat * 1e7) / 1e7, lon: Math.round(ll.lng * 1e7) / 1e7 }) })
			marcas.current.push(mk)
			puntos.push([p.lon, p.lat])
		}
		poner(domicilio, marca('D', { fondo: c.seleccion, borde: c.marino, color: c.marino, forma: 'cuadro' }, c))
		// S05-H5.14: sugerencia de visitas ("S", predio_ubicacion de H5.12).
		poner(sugerencia, marca('S', { fondo: c.tarjeta, borde: c.texto3, color: c.texto2, forma: 'circulo' }, c))
		poner(original, marca('O', { fondo: c.tarjeta, borde: c.datoNeutro, color: c.texto2, forma: 'circulo' }, c))
		poner(actual, marca('V', { fondo: c.tarjeta, borde: c.marino, color: c.marino, forma: 'circulo' }, c))
		poner(nuevo, marca('N', { fondo: c.accionRelleno, borde: c.tinta, color: c.sobreAccion, forma: 'circulo' }, c), Boolean(clic.current))
		if (m.getCanvas()) m.getCanvas().style.cursor = clic.current ? 'crosshair' : ''
		if (camara.current) camara.current = null
		else if (puntos.length > 1) {
			const limites = new mapboxgl.LngLatBounds()
			puntos.forEach((p) => limites.extend(p))
			m.fitBounds(limites, { padding: 50, maxZoom: 18, duration: 0 })
		} else if (puntos.length === 1) {
			m.jumpTo({ center: puntos[0], zoom: Math.max(m.getZoom(), 16) })
		}
	}, [listo, original, actual, domicilio, sugerencia, nuevo, c])

	if (falla) {
		return (
			<AvisoMapa
				alto={alto}
				detalle={falla === 'token' ? 'El mapa no tiene llave de Mapbox configurada.' : DETALLE_WEBGL}
				onReintentar={falla === 'token' ? undefined : () => { setFalla(null); setIntento((x) => x + 1) }}
			/>
		)
	}
	return <Box ref={contenedor} role="application" aria-label={etiquetaMapa} sx={{ width: '100%', height: alto, borderRadius: esquinas.tarjeta, border: `1px solid ${colores.linea}`, overflow: 'hidden', ...controlesVisibles }} />
}

const puntoProp = PropTypes.shape({ lat: PropTypes.number, lon: PropTypes.number })
MapaPunto.propTypes = { original: puntoProp, actual: puntoProp, domicilio: puntoProp, sugerencia: puntoProp, nuevo: puntoProp, alHacerClic: PropTypes.func, alto: PropTypes.number, etiquetaMapa: PropTypes.string }

export default MapaPunto
