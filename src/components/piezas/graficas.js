// S13-3: lo que toda gráfica de ECharts necesita para verse bien en claro y en oscuro. `c` son los valores de useColores().

// Cuadro que aparece al pasar el mouse: ECharts lo dibuja blanco si no se le dice.
export const ayudaDeGrafica = (c) => ({
	backgroundColor: c.flotante,
	borderColor: c.borde,
	borderWidth: 1,
	textStyle: { color: c.tinta, fontSize: c.letra.apoyo, fontFamily: c.fuente },
})
