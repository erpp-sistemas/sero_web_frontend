// S13: ÚNICO archivo con colores, tamaños y esquinas de la web (docs/sprints/S13-tema-y-barra-lateral-plan.md, 2.5).
// Las pantallas usan los NOMBRES de ./nombres.js; gráficas y mapas, los valores reales de ./useColores.js.
// `npm run check:tema` falla si una pantalla rehecha escribe un color, tamaño o esquina a mano.

// Medidas y letra del diseño nuevo (etapa 1b): las mismas en claro y en oscuro.
const comun = {
	// Tamaños de letra, en px. Los nombres "…Mas" y los de cifras se conservan porque en el tema anterior valen distinto.
	letra: {
		punto: 8,
		minima: 10,
		minimaMas: 11,
		chica: 11,
		chicaMas: 12,
		nota: 12,
		notaMas: 12,
		apoyo: 13,
		apoyoMas: 13,
		cuerpo: 14,
		tituloTarjeta: 14,
		lectura: 15,
		destacado: 16,
		subtitulo: 18,
		seccion: 18,
		seccionGrande: 18,
		pagina: 24,
		cifraChica: 24,
		cifra: 30,
		cifraMedia: 28,
		cifraGrande: 30,
		cifraMayor: 30,
		portada: 'clamp(34px, 3.6vw, 52px)',
	},
	pesos: { titulo: 600 }, // títulos y cifras grandes
	iconos: { mini: 14, chico: 16, medio: 18, normal: 20, grande: 22, mayor: 24, aviso: 32 },
	// Esquinas, en px: 12 tarjetas y diálogos, 8 botones y campos, píldora solo en chips
	esquinas: { minima: 2, marca: 3, tarjeta: 12, control: 8, miniatura: 8, avance: 8, pildora: 9999 },
	// Alto de botones y campos, en px (con pantalla táctil: `tactil`, ver VariablesTema.jsx)
	altos: { control: 36 },
	fuentes: {
		texto: "'Geist', ui-sans-serif, system-ui, sans-serif",
		mono: "'JetBrains Mono', ui-monospace, monospace",
	},
}
const TACTIL = { control: 40 }

// Tema claro (plan, 2.3). Una sola tinta neutra en intensidades: 100, 70, 62 y 40 %.
const claro = {
	...comun,
	altosTactil: TACTIL,
	colores: {
		// Interfaz: texto, líneas y superficies
		tinta: '#0A0A0A',
		texto2: 'rgba(10,10,10,.7)',
		texto3: 'rgba(10,10,10,.62)',
		deshabilitado: 'rgba(10,10,10,.4)',
		linea: '#E5E5E5',
		borde: '#D4D4D4',
		lienzo: '#F5F5F5', // fondo de la página
		menuLateral: '#FAFAFA',
		tarjeta: '#FFFFFF', // tarjetas y campos
		flotante: '#FFFFFF', // menús, listas y diálogos
		banda: '#FAFAFA', // encabezados de tabla y fila bajo el mouse
		seleccion: '#E9EEF5',
		resalte: '#F0F0F0', // opción del menú bajo el mouse
		barraDesplazar: '#C4C4C4',
		// Acción: el marino de las letras del logo (contrastes en docs/DESIGN.md)
		marino: '#254061', // texto, bordes y marcas
		accion: '#254061', // enlaces, pestaña activa, foco
		accionRelleno: '#254061', // fondo con letra sobreAccion encima (botón principal)
		accionHover: '#1B324F',
		accionPresionado: '#0F2340',
		accionSuave: '#E9EEF5', // botón secundario
		accionSuaveHover: '#DAE3EE',
		accionDeshabilitadaFondo: '#EBEBEB',
		accionDeshabilitadaTexto: 'rgba(10,10,10,.62)',
		sobreAccion: '#FFFFFF', // letra sobre accionRelleno, errorRelleno y los números sobre un color de dato
		apagado: '#8A8A8A', // apagador en "no": 3.4:1 sobre blanco
		// Verde limón: SOLO logo y acento de éxito. Nunca texto sobre blanco (1.65:1) ni fondo de botón
		verde: '#17E85D',
		// Estados
		exito: '#1E7A47',
		exitoFondo: '#E8F6EE',
		aviso: '#8A5200',
		avisoFondo: '#FDF3E0',
		avisoLinea: '#F3D9A8',
		error: '#B42318',
		errorFondo: '#FDECEA',
		errorLinea: '#F3C5C1',
		errorRelleno: '#B42318', // botón de una acción que no se deshace
		errorHover: '#912018',
		errorPresionado: '#8F1C13',
		// Fotos: siempre con fondo oscuro, en los dos temas
		oscuro: '#0F2340',
		sobreOscuro: '#FFFFFF',
		sobreOscuro2: '#C9D6E8',
		velo: 'rgba(255,255,255,.92)', // botón encima de una miniatura
		veloFoto: 'rgba(15,35,64,.5)', // botón encima de la foto grande
		veloRecorrido: 'rgba(10,10,10,.55)', // lo que no se señala en un recorrido de ayuda (S21)
		// Datos: gráficas y mapas. Dorado y gris: 3.3:1 sobre blanco y 3:1 sobre el lienzo (ajuste 2 del plan)
		datoPrincipal: '#254061',
		datoComparar: '#C9D6E8', // "nosotros vs. resto", periodo anterior
		datoNeutro: '#9AA8BD', // en espera, terminó, ubicación original
		datoDorado: '#AF8900',
		datoGris: '#818FA2',
		datoReportada: '#4A90C2',
		// Puntos con número dentro (ruta de visitas y línea de tiempo): el número se lee a 4.5:1 sobre verde, ámbar y gris
		puntoEspera: '#64738A',
		sobrePunto: '#FFFFFF',
		aroSemaforo: '#50617A', // para que blanco, amarillo y verde se distingan del fondo
	},
	sombras: {
		tarjeta: '0 1px 2px rgba(0,0,0,.05)',
		foto: '0 1px 3px rgba(0,0,0,.35)',
		perilla: '0 1px 2px rgba(0,0,0,.25)',
		lista: '0 8px 24px rgba(0,0,0,.12)',
		menu: '0 8px 24px rgba(0,0,0,.10)',
		calendario: '0 8px 24px rgba(0,0,0,.10)',
		buscador: '0 16px 48px rgba(0,0,0,.18)',
	},
	mapa: 'mapbox://styles/mapbox/light-v11',
}

// Tema oscuro (plan, 2.3 y 2.4). Solo lo usan el marco y las pantallas de PANTALLAS_OSCURO (hojas.js).
const oscuro = {
	...comun,
	altosTactil: TACTIL,
	colores: {
		tinta: '#FAFAFA',
		texto2: 'rgba(250,250,250,.72)',
		texto3: 'rgba(250,250,250,.62)',
		deshabilitado: 'rgba(250,250,250,.4)',
		linea: '#2E2E32',
		borde: '#45454B',
		lienzo: '#121214', // el mismo valor está en index.html (se pinta antes de cargar la web)
		menuLateral: '#161618',
		tarjeta: '#1C1C1F',
		flotante: '#252529',
		banda: '#222225',
		seleccion: '#22324A',
		resalte: '#262629',
		barraDesplazar: '#4A4A50',
		marino: '#8FB4E3',
		accion: '#8FB4E3',
		accionRelleno: '#3B6A9E',
		accionHover: '#32608F',
		accionPresionado: '#29527E',
		accionSuave: '#22324A',
		accionSuaveHover: '#2A3D5A',
		accionDeshabilitadaFondo: '#2A2A2E',
		accionDeshabilitadaTexto: 'rgba(250,250,250,.62)',
		sobreAccion: '#FFFFFF',
		apagado: '#77777F',
		verde: '#17E85D',
		exito: '#5FCB8C',
		exitoFondo: '#17301F',
		aviso: '#E5A84B',
		avisoFondo: '#35280F',
		avisoLinea: '#5C4620',
		error: '#FF8A80',
		errorFondo: '#3D1B19',
		errorLinea: '#6E332F',
		errorRelleno: '#B93A2E',
		errorHover: '#A33227',
		errorPresionado: '#8F2A20',
		oscuro: '#0F2340',
		sobreOscuro: '#FFFFFF',
		sobreOscuro2: '#C9D6E8',
		velo: 'rgba(28,28,31,.92)',
		veloFoto: 'rgba(15,35,64,.5)',
		veloRecorrido: 'rgba(0,0,0,.68)',
		datoPrincipal: '#5B94D6',
		datoComparar: '#5F6B7C',
		datoNeutro: '#7E8796',
		datoDorado: '#B8901C',
		datoGris: '#7E8796',
		datoReportada: '#E0E0E3',
		puntoEspera: '#8C95A4',
		sobrePunto: '#121214',
		aroSemaforo: '#A6A6AD',
	},
	sombras: {
		tarjeta: 'none',
		foto: '0 1px 3px rgba(0,0,0,.6)',
		perilla: '0 1px 2px rgba(0,0,0,.4)',
		lista: '0 8px 24px rgba(0,0,0,.5)',
		menu: '0 8px 24px rgba(0,0,0,.5)',
		calendario: '0 8px 24px rgba(0,0,0,.5)',
		buscador: '0 16px 48px rgba(0,0,0,.6)',
	},
	mapa: 'mapbox://styles/mapbox/dark-v11',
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
		menuLateral: '#F8FAFD', // nombre nuevo (1b), mismo valor de siempre
		flotante: '#FFFFFF', // nombre nuevo (1b)
		banda: '#F8FAFD', // encabezados de tabla y fila bajo el mouse
		seleccion: '#EAF0F8',
		resalte: '#F1F5FA', // opción del menú bajo el mouse
		barraDesplazar: '#888888', // nombre nuevo (1b)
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
		errorRelleno: '#B42318', // nombre nuevo (1b)
		errorHover: '#912018',
		errorPresionado: '#8F1C13',
		// Fotos: siempre con fondo oscuro, en los dos temas
		oscuro: '#0F2340',
		sobreOscuro: '#FFFFFF',
		sobreOscuro2: '#C9D6E8',
		velo: 'rgba(255,255,255,.92)', // botón encima de una miniatura
		veloFoto: 'rgba(15,35,64,.5)', // botón encima de la foto grande
		veloRecorrido: 'rgba(10,10,10,.55)', // lo que no se señala en un recorrido de ayuda (S21)
		// Datos: gráficas y mapas
		datoPrincipal: '#254061',
		datoComparar: '#C9D6E8', // "nosotros vs. resto", periodo anterior
		datoNeutro: '#9AA8BD', // en espera, terminó, ubicación original
		datoDorado: '#C9A227',
		datoGris: '#A9B8CC',
		datoReportada: '#4A90C2',
		puntoEspera: '#9AA8BD', // nombre nuevo (S13-3)
		sobrePunto: '#FFFFFF', // nombre nuevo (S13-3)
		aroSemaforo: '#50617A', // para que blanco, amarillo y verde se distingan del fondo
	},
	// Tamaños de letra, en px. Los "Mas" son medios tamaños.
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
		tituloTarjeta: 16, // nombre nuevo (1b)
		lectura: 15,
		destacado: 16,
		subtitulo: 18,
		seccion: 20,
		seccionGrande: 22,
		pagina: 30, // nombre nuevo (1b)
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
	altos: { control: 40 }, // nombre nuevo (1b)
	sombras: {
		tarjeta: 'none', // nombre nuevo (1b)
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

export const temas = { claro, oscuro, anterior }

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
	selectorLateral: 72, // tres renglones: plaza, servicio y proceso
}
