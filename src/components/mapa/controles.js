// S13-3: botones + y − de los mapas de Operación, Tableros y Pagos válidos (beta). index.css los oculta en toda la web
// (`.mapboxgl-ctrl-group`) y esa regla no se cambia: también la usan Fichas y pantallas viejas. `controlesVisibles` va en la
// caja del mapa que sí los muestra; `TEXTOS_MAPA`, en las opciones del mapa (`locale`), para que digan qué hacen en español.
export const controlesVisibles = { '& .mapboxgl-ctrl-group': { display: 'block', left: 0, top: 0 } }
export const TEXTOS_MAPA = {
	'NavigationControl.ZoomIn': 'Acercar',
	'NavigationControl.ZoomOut': 'Alejar',
	'ScrollZoomBlocker.CtrlMessage': 'Usa Ctrl + rueda para acercar el mapa',
	'ScrollZoomBlocker.CmdMessage': 'Usa ⌘ + rueda para acercar el mapa',
	'TouchPanBlocker.Message': 'Usa dos dedos para mover el mapa',
}
