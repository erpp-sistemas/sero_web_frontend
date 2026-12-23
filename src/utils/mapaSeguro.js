// Mapas de Mapbox sin romper la pantalla ni dejar contextos WebGL abiertos.
// El navegador permite pocos contextos WebGL a la vez (Chrome ~16) y, si se pierden muchos, bloquea WebGL para el sitio
// hasta que se cierra la ventana ("Failed to initialize WebGL" aunque se recargue). Por eso:
//   - todo mapa se quita con quitarMapa() al salir (map.remove() libera su contexto con WEBGL_lose_context);
//   - la revisión de WebGL libera de inmediato el contexto de prueba;
//   - si el mapa no puede iniciar o pierde el contexto, se avisa con onFalla y la pantalla muestra un aviso con
//     "Reintentar", en lugar de quedarse congelada.
import mapboxgl from 'mapbox-gl'

export const DETALLE_WEBGL = 'El navegador no pudo iniciar los gráficos del mapa (WebGL). Reintenta; si sigue igual, cierra esta ventana del navegador y abre una nueva. El resto de la pantalla funciona.'

// ¿El navegador puede crear un contexto WebGL ahora? (se libera en seguida para no gastar uno)
export const webglDisponible = () => {
	try {
		const lienzo = document.createElement('canvas')
		const gl = lienzo.getContext('webgl2') || lienzo.getContext('webgl') || lienzo.getContext('experimental-webgl')
		if (!gl) return false
		gl.getExtension('WEBGL_lose_context')?.loseContext()
		return true
	} catch {
		return false
	}
}

// Mapas quitados a propósito: al quitarlos sueltan su contexto y el navegador avisa un momento después; ese aviso no es una
// falla. Sin esto, al cambiar de tema el mapa nuevo se cambiaba por "El mapa dejó de responder" (S13-3).
const quitados = new WeakSet()

export const quitarMapa = (mapa) => {
	if (!mapa) return
	quitados.add(mapa)
	try {
		mapa.remove()
	} catch {
		// Si el contexto ya se perdió, remove() puede fallar; no debe romper la pantalla al salir.
	}
}

// Crea el mapa o devuelve null (y llama onFalla('webgl')) si el navegador no puede dibujarlo.
// onFalla('perdido') si después pierde el contexto WebGL (mapa congelado).
export const crearMapa = (opciones, { onFalla }) => {
	if (!webglDisponible()) {
		onFalla('webgl')
		return null
	}
	let mapa
	try {
		mapa = new mapboxgl.Map(opciones)
	} catch {
		// Mapbox crea el lienzo (y a veces su contexto WebGL) antes de fallar: se libera ese contexto y se limpia el
		// contenedor para el siguiente intento.
		const contenedor = opciones.container
		contenedor?.querySelectorAll?.('canvas').forEach((lienzo) => {
			try {
				const gl = lienzo.getContext('webgl2') || lienzo.getContext('webgl')
				gl?.getExtension('WEBGL_lose_context')?.loseContext()
			} catch {
				// nada que liberar
			}
		})
		if (contenedor?.replaceChildren) contenedor.replaceChildren()
		onFalla('webgl')
		return null
	}
	mapa.on('error', (e) => {
		const mensaje = String(e?.error?.message ?? '')
		if (/webgl/i.test(mensaje) && !quitados.has(mapa)) onFalla('webgl')
	})
	mapa.getCanvas().addEventListener('webglcontextlost', () => { if (!quitados.has(mapa)) onFalla('perdido') }, { once: true })
	return mapa
}
