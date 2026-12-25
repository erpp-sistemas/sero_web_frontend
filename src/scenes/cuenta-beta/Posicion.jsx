// S16: el predio y sus visitas en el mapa. El punto del predio es el de siempre (la tabla de domicilios); corregir abre Posiciones.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MAPBOX_TOKEN } from '../../config/mapbox'
import { colores, esquinas, letra } from '../../tema/nombres'
import useColores from '../../tema/useColores'
import { DETALLE_WEBGL, crearMapa, quitarMapa } from '../../utils/mapaSeguro'
import LimiteMapa, { AvisoMapa } from '../../components/mapa/LimiteMapa'
import { TEXTOS_MAPA, controlesVisibles } from '../../components/mapa/controles'
import { fecha } from './comun'

const Mapa = ({ predio, visitas }) => {
	const c = useColores()
	const contenedor = useRef(null)
	const [falla, setFalla] = useState(MAPBOX_TOKEN ? null : 'token')
	const [intento, setIntento] = useState(0)

	useEffect(() => {
		if (!MAPBOX_TOKEN || !contenedor.current) return undefined
		mapboxgl.accessToken = MAPBOX_TOKEN
		const puntos = [...(predio ? [predio] : []), ...visitas.map((v) => v.posicion)]
		const centro = puntos[0]
		const m = crearMapa({ container: contenedor.current, style: c.mapa, locale: TEXTOS_MAPA, center: [centro.longitud, centro.latitud], zoom: 16 }, { onFalla: setFalla })
		if (!m) return undefined
		const marcas = []
		try {
			m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
			m.on('error', (e) => { if (e?.error?.status === 401 || e?.error?.status === 403) setFalla('token') })
			const marca = (punto, texto, fondo, lado) => {
				const nodo = document.createElement('div')
				nodo.style.cssText = `width:${lado}px;height:${lado}px;border-radius:50%;background:${fondo};border:2px solid ${c.tarjeta};box-shadow:0 0 0 1px ${c.tinta}`
				nodo.setAttribute('role', 'img')
				nodo.setAttribute('aria-label', texto)
				nodo.title = texto
				marcas.push(new mapboxgl.Marker({ element: nodo }).setLngLat([punto.longitud, punto.latitud]).addTo(m))
			}
			visitas.forEach((v) => marca(v.posicion, `Visita del ${fecha(v.dia)}`, c.datoDorado, 14))
			if (predio) marca(predio, 'Predio', c.marino, 20)
			if (puntos.length > 1) {
				const limites = new mapboxgl.LngLatBounds()
				puntos.forEach((p) => limites.extend([p.longitud, p.latitud]))
				m.fitBounds(limites, { padding: 60, maxZoom: 17, duration: 0 })
			}
		} catch {
			setFalla('webgl')
		}
		return () => {
			marcas.forEach((x) => x.remove())
			quitarMapa(m)
		}
	}, [predio, visitas, intento, c])

	if (falla) return <AvisoMapa detalle={falla === 'token' ? 'Falta la llave del mapa o no se aceptó.' : DETALLE_WEBGL} onReintentar={falla === 'token' ? undefined : () => { setFalla(null); setIntento((n) => n + 1) }} />
	return <Box ref={contenedor} sx={{ height: { xs: 280, md: 420 }, borderRadius: esquinas.tarjeta, overflow: 'hidden', border: `1px solid ${colores.linea}`, ...controlesVisibles }} />
}
Mapa.propTypes = { predio: PropTypes.object, visitas: PropTypes.array.isRequired }

const MapaCuenta = ({ datos }) => {
	const c = useColores()
	const predio = datos.predio?.posicion ?? null
	const [visitas] = useState(() => datos.visitas.filter((v) => v.posicion))
	if (!predio && !visitas.length) return <Typography sx={{ color: colores.texto2 }}>Ni el predio ni sus visitas tienen un punto en el mapa.</Typography>
	const leyenda = [
		predio && { texto: 'Predio', color: c.marino, lado: 14 },
		visitas.length && { texto: 'Dónde se registró cada visita', color: c.datoDorado, lado: 10 },
	].filter(Boolean)
	return (
		<>
			<LimiteMapa>
				<Mapa predio={predio} visitas={visitas} />
			</LimiteMapa>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 1, fontSize: letra.apoyo, color: colores.texto2 }}>
				{leyenda.map((l) => (
					<Box key={l.texto} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
						<Box component="span" aria-hidden sx={{ width: l.lado, height: l.lado, borderRadius: '50%', bgcolor: l.color }} />
						{l.texto}
					</Box>
				))}
			</Box>
		</>
	)
}
MapaCuenta.propTypes = { datos: PropTypes.object.isRequired }

export default MapaCuenta
