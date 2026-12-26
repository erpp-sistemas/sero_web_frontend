// S21: pone el token de Mapbox antes de crear un mapa. Antes lo hacía main.jsx, y por eso la librería de mapas viajaba en el
// primer archivo. Lo importa cada archivo que crea un mapa sin poner el token (lo revisa tests/carga.test.mjs).
import mapboxgl from 'mapbox-gl'
import { MAPBOX_TOKEN } from './mapbox'

mapboxgl.accessToken = MAPBOX_TOKEN
