// S13: ÚNICO archivo con colores, tamaños y esquinas de la web (docs/sprints/S13-tema-y-barra-lateral-plan.md, 2.5).
// Las pantallas usan los NOMBRES de ./nombres.js; gráficas y mapas, los valores reales de ./useColores.js.
// `npm run check:tema` falla si una pantalla rehecha escribe un color, tamaño o esquina a mano.

// Tema claro de nuestras pantallas. Etapa 1a: los valores de siempre; los nuevos llegan en la 1b.
const claro = {
	colores: {
		// Interfaz: texto, líneas y superficies
		tinta: '#0F2340',
		texto2: '#50617A',
		texto3: '#58687F',
		deshabilitado: '#9AA8BD',
		linea: '#E5EDF5',
		borde: '#C9D6E8',
		lienzo: '#FFFFFF', // fondo de la página
		tarjeta: '#FFFFFF', // tarjetas, campos, menús y diálogos
		banda: '#F8FAFD', // encabezados de tabla y fila bajo el mouse
		seleccion: '#EAF0F8',
		resalte: '#F1F5FA', // opción del menú bajo el mouse
		// Acción: el marino de las letras del logo (contrastes en docs/DESIGN.md)
		marino: '#254061', // texto, bordes y marcas
		accion: '#254061', // enlaces, pestaña activa, foco
		accionRelleno: '#254061', // fondo con letra sobreAccion encima (botón principal)
		accionHover: '#1B324F',
		accionPresionado: '#0F2340',
		accionSuave: '#EAF0F8',
		accionSuaveHover: '#DCE5F1',
		accionDeshabilitadaFondo: '#EEF2F7',
		accionDeshabilitadaTexto: '#58687F',
		sobreAccion: '#FFFFFF', // letra sobre accionRelleno, error y los números sobre un color de dato
		apagado: '#7D8DA3', // apagador en "no": 3.4:1 sobre blanco
		// Verde limón: SOLO logo y acento de éxito. Nunca texto sobre blanco (1.65:1) ni fondo de botón
		verde: '#17E85D',
		// Estados
		exito: '#1E7A47',
		exitoFondo: '#E8FBEF',
		aviso: '#9A5B00',
		avisoFondo: '#FFF4DE',
		avisoLinea: '#F3D9A8',
		error: '#B42318',
		errorFondo: '#FEECEB',
		errorLinea: '#F3C5C1',
		errorHover: '#912018',
		errorPresionado: '#8F1C13',
		// Fotos: siempre con fondo oscuro, en los dos temas
		oscuro: '#0F2340',
		sobreOscuro: '#FFFFFF',
		sobreOscuro2: '#C9D6E8',
		velo: 'rgba(255,255,255,.92)', // botón encima de una miniatura
		veloFoto: 'rgba(15,35,64,.5)', // botón encima de la foto grande
		// Datos: gráficas y mapas
		datoPrincipal: '#254061',
		datoComparar: '#C9D6E8', // "nosotros vs. resto", periodo anterior
		datoNeutro: '#9AA8BD', // en espera, terminó, ubicación original
		datoDorado: '#C9A227',
		datoGris: '#A9B8CC',
		datoReportada: '#4A90C2',
		aroSemaforo: '#50617A', // para que blanco, amarillo y verde se distingan del fondo
	},
	// Tamaños de letra, en px. Los "Mas" son medios tamaños que ya existían: se unifican en la etapa 1b.
	letra: {
		punto: 8,
		minima: 10,
		minimaMas: 10.5,
		chica: 11,
		chicaMas: 11.5,
		nota: 12,
		notaMas: 12.5,
		apoyo: 13,
		apoyoMas: 13.5,
		cuerpo: 14,
		lectura: 15,
		destacado: 16,
		subtitulo: 18,
		seccion: 20,
		seccionGrande: 22,
		cifraChica: 28,
		cifra: 30,
		cifraMedia: 32,
		cifraGrande: 36,
		cifraMayor: 40,
		portada: 'clamp(36px, 4vw, 56px)',
	},
	pesos: { titulo: 300 }, // títulos y cifras grandes
	iconos: { mini: 14, chico: 16, medio: 18, normal: 20, grande: 22, mayor: 24, aviso: 32 },
	// Esquinas, en px
	esquinas: { minima: 2, marca: 3, tarjeta: 4, control: 4, miniatura: 4, avance: 8, pildora: 9999 },
	sombras: {
		foto: '0 1px 3px rgba(0,0,0,.35)',
		perilla: '0 1px 2px rgba(15,35,64,.25)',
		lista: '0 8px 24px rgba(15,35,64,.16)',
		menu: '0 8px 24px rgba(15,35,64,.12)',
		calendario: '0 8px 24px rgba(15,35,64,.10)',
		buscador: '0 16px 48px rgba(15,35,64,.18)',
	},
	fuentes: {
		texto: "'Inter Tight', ui-sans-serif, system-ui, sans-serif",
		mono: "'JetBrains Mono', ui-monospace, monospace",
	},
	mapa: 'mapbox://styles/mapbox/light-v11',
}

// Tema anterior: CONGELADO el 2026-12-23 (ajuste 1 del plan). Lo usan las pantallas viejas y los módulos del otro
// desarrollador (TemaModulosSero, TemaSeroAzul, seroTheme) hasta que él los revise. No cambiar estos valores.
const anterior = {
	colores: {
		// Interfaz: texto, líneas y superficies
		tinta: '#0F2340',
		texto2: '#50617A',
		texto3: '#58687F',
		deshabilitado: '#9AA8BD',
		linea: '#E5EDF5',
		borde: '#C9D6E8',
		lienzo: '#FFFFFF', // fondo de la página
		tarjeta: '#FFFFFF', // tarjetas, campos, menús y diálogos
		banda: '#F8FAFD', // encabezados de tabla y fila bajo el mouse
		seleccion: '#EAF0F8',
		resalte: '#F1F5FA', // opción del menú bajo el mouse
		// Acción: el marino de las letras del logo (contrastes en docs/DESIGN.md)
		marino: '#254061', // texto, bordes y marcas
		accion: '#254061', // enlaces, pestaña activa, foco
		accionRelleno: '#254061', // fondo con letra sobreAccion encima (botón principal)
		accionHover: '#1B324F',
		accionPresionado: '#0F2340',
		accionSuave: '#EAF0F8',
		accionSuaveHover: '#DCE5F1',
		accionDeshabilitadaFondo: '#EEF2F7',
		accionDeshabilitadaTexto: '#58687F',
		sobreAccion: '#FFFFFF', // letra sobre accionRelleno, error y los números sobre un color de dato
		apagado: '#7D8DA3', // apagador en "no": 3.4:1 sobre blanco
		// Verde limón: SOLO logo y acento de éxito. Nunca texto sobre blanco (1.65:1) ni fondo de botón
		verde: '#17E85D',
		// Estados
		exito: '#1E7A47',
		exitoFondo: '#E8FBEF',
		aviso: '#9A5B00',
		avisoFondo: '#FFF4DE',
		avisoLinea: '#F3D9A8',
		error: '#B42318',
		errorFondo: '#FEECEB',
		errorLinea: '#F3C5C1',
		errorHover: '#912018',
		errorPresionado: '#8F1C13',
		// Fotos: siempre con fondo oscuro, en los dos temas
		oscuro: '#0F2340',
		sobreOscuro: '#FFFFFF',
		sobreOscuro2: '#C9D6E8',
		velo: 'rgba(255,255,255,.92)', // botón encima de una miniatura
		veloFoto: 'rgba(15,35,64,.5)', // botón encima de la foto grande
		// Datos: gráficas y mapas
		datoPrincipal: '#254061',
		datoComparar: '#C9D6E8', // "nosotros vs. resto", periodo anterior
		datoNeutro: '#9AA8BD', // en espera, terminó, ubicación original
		datoDorado: '#C9A227',
		datoGris: '#A9B8CC',
		datoReportada: '#4A90C2',
		aroSemaforo: '#50617A', // para que blanco, amarillo y verde se distingan del fondo
	},
	// Tamaños de letra, en px. Los "Mas" son medios tamaños que ya existían: se unifican en la etapa 1b.
	letra: {
		punto: 8,
		minima: 10,
		minimaMas: 10.5,
		chica: 11,
		chicaMas: 11.5,
		nota: 12,
		notaMas: 12.5,
		apoyo: 13,
		apoyoMas: 13.5,
		cuerpo: 14,
		lectura: 15,
		destacado: 16,
		subtitulo: 18,
		seccion: 20,
		seccionGrande: 22,
		cifraChica: 28,
		cifra: 30,
		cifraMedia: 32,
		cifraGrande: 36,
		cifraMayor: 40,
		portada: 'clamp(36px, 4vw, 56px)',
	},
	pesos: { titulo: 300 }, // títulos y cifras grandes
	iconos: { mini: 14, chico: 16, medio: 18, normal: 20, grande: 22, mayor: 24, aviso: 32 },
	// Esquinas, en px
	esquinas: { minima: 2, marca: 3, tarjeta: 4, control: 4, miniatura: 4, avance: 8, pildora: 9999 },
	sombras: {
		foto: '0 1px 3px rgba(0,0,0,.35)',
		perilla: '0 1px 2px rgba(15,35,64,.25)',
		lista: '0 8px 24px rgba(15,35,64,.16)',
		menu: '0 8px 24px rgba(15,35,64,.12)',
		calendario: '0 8px 24px rgba(15,35,64,.10)',
		buscador: '0 16px 48px rgba(15,35,64,.18)',
	},
	fuentes: {
		texto: "'Inter Tight', ui-sans-serif, system-ui, sans-serif",
		mono: "'JetBrains Mono', ui-monospace, monospace",
	},
	mapa: 'mapbox://styles/mapbox/light-v11',
}

export const temas = { claro, anterior }

// Semáforo de la cartera: los mismos rellenos en todos los temas; el contraste con el fondo lo da aroSemaforo.
// tinta = número legible sobre el color (AA: el más justo es el rojo, 4.75:1).
const TINTA_SEMAFORO = '#0F1B2D'
export const semaforo = {
	negro: { hex: '#333333', tinta: '#FFFFFF' },
	gris: { hex: '#C2C2C2', tinta: TINTA_SEMAFORO },
	rojo: { hex: '#FF3333', tinta: TINTA_SEMAFORO },
	naranja: { hex: '#FF9333', tinta: TINTA_SEMAFORO },
	amarillo: { hex: '#FFF533', tinta: TINTA_SEMAFORO },
	verde: { hex: '#4AFF33', tinta: TINTA_SEMAFORO },
	azul: { hex: '#33D2FF', tinta: TINTA_SEMAFORO },
	blanco: { hex: '#FFFFFF', tinta: TINTA_SEMAFORO },
}

// Medidas del armazón, en px (no cambian con el tema)
export const medidas = {
	menuAbierto: 232,
	menuCerrado: 64,
	barra: 56,
}
