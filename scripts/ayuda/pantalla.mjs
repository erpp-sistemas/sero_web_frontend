/* eslint-env node, browser */
// S21-b: cómo las tomas encuentran, tocan y señalan las cosas de la pantalla. Se busca como lo haría una persona (por lo que dice el
// botón o el campo), así que si un nombre cambia o desaparece, el comando falla y dice cuál.

const ESPERA = 15000

// Corre en la página. Con un panel abierto, los botones y textos se buscan dentro de él.
const buscarEnPagina = (que) => {
	const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' }
	const texto = (el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim()
	const igual = (el, t) => (que.prefijo ? texto(el).startsWith(t) : texto(el) === t)
	const primero = (sel, en = document) => [...en.querySelectorAll(sel)].find(visible) ?? null
	const panel = [...document.querySelectorAll('[role="dialog"]')].filter(visible).at(-1) ?? document
	if (que.marca) return primero(`[data-ayuda="${que.marca}"]`)
	if (que.css) return primero(que.css)
	if (que.boton) return [...panel.querySelectorAll('button, [role="tab"], a')].find((el) => visible(el) && igual(el, que.boton)) ?? null
	// Un campo, por su etiqueta o por lo que dice vacío.
	if (que.campo) return ([...panel.querySelectorAll('label')].find((el) => visible(el) && texto(el).replace(/\s*\*$/, '') === que.campo)
		?? [...panel.querySelectorAll('input, textarea')].find((el) => visible(el) && el.placeholder === que.campo))?.closest('.MuiFormControl-root') ?? null
	if (que.encabezado) return [...panel.querySelectorAll('th')].find((el) => visible(el) && texto(el).startsWith(que.encabezado)) ?? null
	// El elemento más chico cuya línea empieza así.
	if (que.texto) return [...panel.querySelectorAll('p, span, h1, h2, h3, h4, h5, h6, li, td, div, button')].filter((el) => visible(el) && texto(el).startsWith(que.texto)).sort((a, b) => texto(a).length - texto(b).length || (a.contains(b) ? 1 : -1))[0] ?? null
	// La tarjeta que tiene ese título.
	if (que.seccion) return [...panel.querySelectorAll('h1, h2, h3, h4, h5, h6')].find((el) => visible(el) && texto(el) === que.seccion)?.closest('.MuiPaper-root, section') ?? null
	return null
}

const NOMBRES = { marca: 'la marca', css: 'el elemento', boton: 'el botón', campo: 'el campo', encabezado: 'la columna', texto: 'el texto', seccion: 'la tarjeta' }
const nombrar = (que) => Object.entries(que).filter(([k]) => k !== 'prefijo').map(([k, v]) => `${NOMBRES[k] ?? k} “${v}”`).join(' ')

export const hallar = async (page, que, donde) => {
	try {
		const h = await page.waitForFunction(buscarEnPagina, { timeout: ESPERA, polling: 100 }, que)
		return h.asElement()
	} catch {
		throw new Error(`${donde}: no encontré ${nombrar(que)} en la pantalla`)
	}
}

export const quieta = async (page) => {
	// Una barra con porcentaje es parte de la pantalla (p. ej. el avance de la captura); solo se esperan las de "cargando".
	await page.waitForFunction(() => !document.querySelector('.MuiSkeleton-root, [role="progressbar"]:not([aria-valuenow])') && document.fonts.status === 'loaded', { timeout: ESPERA })
	await new Promise((r) => setTimeout(r, 500))
}

const escribir = (elemento, texto) => elemento.evaluate((el, valor) => {
	const campo = el.matches('input, textarea') ? el : el.querySelector('input, textarea')
	Object.getOwnPropertyDescriptor(campo.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(campo, valor)
	campo.dispatchEvent(new Event('input', { bubbles: true }))
}, texto)

const elegir = async (page, elemento, opcion, donde) => {
	const abridor = await elemento.evaluateHandle((el) => (el.matches('input, select, [role="combobox"], [role="button"]') ? el : el.querySelector('input, select, [role="combobox"], [role="button"]')))
	if (await abridor.evaluate((el) => el.tagName === 'SELECT')) {
		await abridor.evaluate((el, t) => {
			el.value = [...el.options].find((o) => o.textContent.trim().startsWith(t)).value
			el.dispatchEvent(new Event('change', { bubbles: true }))
		}, opcion)
		return
	}
	await abridor.click()
	const li = await hallar(page, { css: '[role="listbox"]' }, donde).then(() => page.waitForFunction((t) => [...document.querySelectorAll('[role="option"]')].find((o) => o.textContent.includes(t)), { timeout: ESPERA }, opcion))
	await li.asElement().click()
	// Donde se eligen varias personas, la lista se queda abierta y taparía lo que sigue. (Escape con la lista ya cerrada cerraría un panel.)
	await quieta(page)
	if (await abridor.evaluate((el) => el.matches('input') && Boolean(document.querySelector('[role="listbox"]')))) await page.keyboard.press('Escape')
}

// El mapa real pide sus calles a un servicio externo, con una llave que aquí no hay: donde sale el aviso se dibuja un plano inventado,
// con los círculos que diga la toma. Calles y manzanas no son de ningún lugar.
const PAPEL = { claro: { fondo: '#EDEFF1', calle: '#FFFFFF', verde: '#DCE9D8', borde: '#FFFFFF' }, oscuro: { fondo: '#1F2328', calle: '#343A42', verde: '#22301F', borde: '#15181C' } }
const dibujarPlano = async (page, puntos, modo, donde, texto = 'Mapa no disponible') => {
	const aviso = await hallar(page, { texto }, donde)
	await aviso.evaluate((el, datos) => {
		const caja = el.closest('[role="status"]')
		const { puntos, papel } = datos
		const ancho = Math.round(caja.clientWidth)
		const alto = Math.round(caja.clientHeight)
		const calle = (d, grosor) => `<path d="${d}" stroke="${papel.calle}" stroke-width="${grosor}" fill="none"/>`
		const calles = [
			...[0.18, 0.43, 0.69, 0.9].map((y, i) => calle(`M0 ${alto * y} L${ancho} ${alto * (y + (i % 2 ? -0.06 : 0.04))}`, i === 1 ? 10 : 5)),
			...[0.1, 0.22, 0.34, 0.51, 0.66, 0.79, 0.93].map((x, i) => calle(`M${ancho * x} 0 L${ancho * (x + (i % 3 ? 0.03 : -0.02))} ${alto}`, i === 3 ? 9 : 4)),
		].join('')
		const circulos = puntos.map((p) => {
			const [x, y, r] = [(ancho * p.x) / 100, (alto * p.y) / 100, 10 + (Math.sqrt(p.n) || 2)]
			return `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.relleno}" fill-opacity="0.9" stroke="${papel.borde}" stroke-width="1.5"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="${p.tinta}">${p.n}</text>`
		}).join('')
		caja.setAttribute('data-plano', '')
		caja.style.padding = '0'
		caja.style.overflow = 'hidden'
		caja.innerHTML = `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" style="display:block;font-family:'Geist Variable',Geist,system-ui,sans-serif"><rect width="${ancho}" height="${alto}" fill="${papel.fondo}"/><rect x="${ancho * 0.54}" y="${alto * 0.46}" width="${ancho * 0.11}" height="${alto * 0.2}" fill="${papel.verde}"/><rect x="${ancho * 0.12}" y="${alto * 0.72}" width="${ancho * 0.09}" height="${alto * 0.16}" fill="${papel.verde}"/>${calles}${circulos}</svg>`
	}, { puntos, papel: PAPEL[modo] })
}

// Elige "archivos" en un campo oculto: son dibujos hechos aquí mismo, con los nombres de la toma.
const elegirArchivos = async (page, selector, nombres, donde) => {
	await page.waitForSelector(selector, { timeout: ESPERA }).catch(() => { throw new Error(`${donde}: no encontré el campo de archivos ${selector}`) })
	await page.$eval(selector, async (input, lista) => {
		const dibujar = async (nombre, i) => {
			const c = document.createElement('canvas')
			c.width = 320; c.height = 240
			const x = c.getContext('2d')
			const esFachada = /\sF\b|^foto/i.test(nombre)
			x.fillStyle = esFachada ? '#CBDCE8' : '#7A5A48'; x.fillRect(0, 0, 320, 240)
			x.fillStyle = esFachada ? ['#E7C9A0', '#C7D7B5', '#D9C2D6'][i % 3] : '#FFFFFF'; x.fillRect(esFachada ? 60 : 100, esFachada ? 90 : 42, esFachada ? 200 : 120, esFachada ? 110 : 156)
			x.fillStyle = '#5B4636'; if (esFachada) x.fillRect(140, 130, 40, 70); else for (let y = 64; y < 180; y += 16) x.fillRect(114, y, 92, 6)
			const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8))
			return new File([blob], nombre, { type: 'image/jpeg', lastModified: 0 })
		}
		const dt = new DataTransfer()
		for (const [i, nombre] of lista.entries()) dt.items.add(await dibujar(nombre, i))
		input.files = dt.files
		input.dispatchEvent(new Event('change', { bubbles: true }))
	}, nombres)
}

export const hacer = async (page, paso, donde, modo) => {
	await quieta(page)
	if (paso.archivos) await elegirArchivos(page, paso.archivos, paso.nombres, donde)
	else if (paso.plano) await dibujarPlano(page, paso.plano, modo, donde, paso.aviso)
	else if (paso.clic) await (await hallar(page, paso.clic, donde)).click()
	else if (paso.escribir) await escribir(await hallar(page, paso.escribir, donde), paso.texto)
	else if (paso.elegir) await elegir(page, await hallar(page, paso.elegir, donde), paso.opcion, donde)
	else if (paso.esperar) await hallar(page, paso.esperar, donde)
	// Una tabla más ancha que la pantalla se recorre hasta el final, como lo haría la persona.
	else if (paso.deslizar) await (await hallar(page, paso.deslizar, donde)).evaluate((el) => [el, ...el.querySelectorAll('*')].forEach((x) => { if (x.scrollWidth > x.clientWidth + 1) x.scrollLeft = x.scrollWidth }))
}

// Color de las marcas: naranja que se distingue del marino de los botones, con contraste de sobra en su número.
const MARCA = { claro: { borde: '#C2410C', letra: '#FFFFFF' }, oscuro: { borde: '#FB923C', letra: '#1C1917' } }

// Dibuja los números sobre los controles reales y devuelve el recorte (en px de la ventana).
export const marcar = async (page, toma, modo) => {
	const donde = `Imagen ${toma.nombre}`
	await page.mouse.move(0, 0)
	await page.evaluate(() => document.activeElement?.blur?.())
	await quieta(page)
	const recortes = []
	for (const que of toma.recorte) recortes.push(await hallar(page, que, `${donde}, recorte`))
	const marcas = []
	for (const m of toma.marcas) marcas.push({ n: m.n, lado: m.lado, el: await hallar(page, m.en, `${donde}, marca ${m.n}`) })
	// toma.arriba: una parte alta se sube al inicio de la ventana, debajo de las barras fijas.
	await recortes[0].evaluate((el, arriba) => {
		if (arriba) el.style.scrollMarginTop = '140px'
		el.scrollIntoView({ block: arriba ? 'start' : 'nearest' })
	}, Boolean(toma.arriba))
	const cajas = await Promise.all(recortes.map((el) => el.evaluate((x) => x.getBoundingClientRect().toJSON())))
	const { width, height } = page.viewport()
	const orilla = toma.orilla ?? 12
	const x = Math.max(0, Math.floor(Math.min(...cajas.map((c) => c.left)) - orilla))
	const y = Math.max(0, Math.floor(Math.min(...cajas.map((c) => c.top)) - orilla))
	const derecha = Math.min(width, Math.ceil(Math.max(...cajas.map((c) => c.right)) + orilla))
	let abajo = Math.min(height, Math.ceil(Math.max(...cajas.map((c) => c.bottom)) + orilla))
	if (toma.alto) abajo = Math.min(abajo, y + toma.alto)
	const recorte = { x, y, width: derecha - x, height: abajo - y }

	for (const { n, lado, el } of marcas) {
		const fuera = await el.evaluate((objetivo, datos) => {
			const { numero, color, zona, lado } = datos
			let capa = document.getElementById('ayuda-marcas')
			if (!capa) {
				capa = document.createElement('div')
				capa.id = 'ayuda-marcas'
				capa.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647'
				document.body.appendChild(capa)
			}
			// Una casilla o un campo se señalan completos, con su área de toque o su borde.
			const r = (objetivo.closest('.MuiCheckbox-root') ?? objetivo).getBoundingClientRect()
			if (r.bottom > zona.y + zona.height + 1 || r.top < zona.y - 1) return true
			const caja = document.createElement('div')
			caja.style.cssText = `position:absolute;left:${r.left - 3}px;top:${r.top - 3}px;width:${r.width + 6}px;height:${r.height + 6}px;border:2px solid ${color.borde};border-radius:10px;box-sizing:border-box`
			const num = document.createElement('div')
			// 'costado': a un lado y a media altura, para un enlace que tiene texto encima.
			const costado = lado === 'costado'
			const izq = Math.min(Math.max(costado ? r.right + 6 : lado === 'derecha' ? r.right - 8 : r.left - 14, zona.x + 2), zona.x + zona.width - 24)
			const arriba = Math.min(Math.max(costado ? r.top + r.height / 2 - 11 : r.top - 14, zona.y + 2), zona.y + zona.height - 24)
			num.style.cssText = `position:absolute;left:${izq}px;top:${arriba}px;width:22px;height:22px;border-radius:50%;background:${color.borde};color:${color.letra};font:600 13px/22px 'Geist Variable',Geist,system-ui,sans-serif;text-align:center`
			num.textContent = String(numero)
			capa.append(caja, num)
			return false
		}, { numero: n, color: MARCA[modo], zona: recorte, lado })
		if (fuera) throw new Error(`${donde}: la marca ${n} quedó fuera del recorte`)
	}
	return recorte
}
