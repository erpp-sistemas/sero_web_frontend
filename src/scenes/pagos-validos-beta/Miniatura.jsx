// S06-f Miniatura de una foto de la cuenta (≈200 px, generada y guardada como caché por el servidor; la original no se toca).
// Carga perezosa: se pide solo cuando la fila está por verse (IntersectionObserver) y a lo más 6 a la vez. Se guardan en
// memoria (las mismas sirven en la lista y en la revisión). Sin token: hueco gris con "Falta…"; si falla: hueco con icono,
// sin romper la fila.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, ButtonBase, Skeleton, Tooltip, Typography } from '@mui/material'
import BrokenImageOutlinedIcon from '@mui/icons-material/BrokenImageOutlined'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import { colores, esquinas, iconos, letra } from '../../tema/nombres'
import { pagosBetaMiniaturaRequest } from '../../api/pagosValidosBeta'

const A_LA_VEZ = 6
const MAXIMO_EN_MEMORIA = 800
const listas = new Map() // token -> object URL (orden de inserción = antigüedad)
const fallidas = new Set()
const enCurso = new Map() // token -> Promise<string>
const cola = []
let activas = 0

const siguiente = () => {
	while (activas < A_LA_VEZ && cola.length) {
		const { token, resolver, rechazar } = cola.shift()
		activas++
		pagosBetaMiniaturaRequest(token)
			.then(({ data }) => {
				const url = URL.createObjectURL(data)
				listas.set(token, url)
				if (listas.size > MAXIMO_EN_MEMORIA) {
					const [viejo, urlVieja] = listas.entries().next().value
					listas.delete(viejo)
					URL.revokeObjectURL(urlVieja)
				}
				resolver(url)
			})
			.catch((e) => { fallidas.add(token); rechazar(e) })
			.finally(() => { activas--; enCurso.delete(token); siguiente() })
	}
}
// La pantalla se desplaza dentro de un contenedor (main.content), no en la ventana: el margen de precarga solo funciona si el
// observador usa ese contenedor como raíz.
const contenedorConScroll = (el) => {
	for (let p = el?.parentElement; p; p = p.parentElement) {
		const o = getComputedStyle(p).overflowY
		if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p
	}
	return null
}
const pedir = (token) => {
	if (listas.has(token)) return Promise.resolve(listas.get(token))
	if (fallidas.has(token)) return Promise.reject(new Error('falló'))
	if (!enCurso.has(token)) {
		enCurso.set(token, new Promise((resolver, rechazar) => { cola.push({ token, resolver, rechazar }); siguiente() }))
	}
	return enCurso.get(token)
}

const Miniatura = ({ token, alt, ancho = 88, alto = 66, revisada = false, onClick, falta = null, etiqueta }) => {
	const caja = useRef(null)
	const [url, setUrl] = useState(() => (token ? listas.get(token) ?? null : null))
	const [estado, setEstado] = useState(() => (!token ? 'sin' : listas.has(token) ? 'lista' : fallidas.has(token) ? 'error' : 'espera'))

	useEffect(() => {
		if (!token) { setEstado('sin'); setUrl(null); return undefined }
		if (listas.has(token)) { setUrl(listas.get(token)); setEstado('lista'); return undefined }
		if (fallidas.has(token)) { setEstado('error'); return undefined }
		setEstado('espera')
		let vivo = true
		const cargar = () => pedir(token).then((u) => { if (vivo) { setUrl(u); setEstado('lista') } }).catch(() => { if (vivo) setEstado('error') })
		const el = caja.current
		if (!el || typeof IntersectionObserver === 'undefined') { cargar(); return () => { vivo = false } }
		const obs = new IntersectionObserver((entradas) => {
			if (entradas.some((x) => x.isIntersecting)) { obs.disconnect(); cargar() }
		}, { root: contenedorConScroll(el), rootMargin: '400px 0px' })
		obs.observe(el)
		return () => { vivo = false; obs.disconnect() }
	}, [token])

	const marco = { width: ancho, height: alto, borderRadius: esquinas.miniatura, overflow: 'hidden', position: 'relative', flexShrink: 0, bgcolor: colores.banda, border: `1px solid ${colores.linea}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }
	let dentro
	if (estado === 'sin') {
		dentro = <Typography sx={{ fontSize: letra.chica, lineHeight: 1.25, textAlign: 'center', px: 0.5, color: falta?.tono === 'neutro' ? colores.texto3 : colores.aviso }}>{falta?.texto ?? 'Sin foto'}</Typography>
	} else if (estado === 'error') {
		dentro = <Tooltip title="No se pudo preparar la vista previa. Abre la revisión para ver la foto."><BrokenImageOutlinedIcon sx={{ fontSize: iconos.grande, color: colores.texto3 }} /></Tooltip>
	} else if (estado === 'lista') {
		dentro = <Box component="img" src={url} alt={alt} draggable={false} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
	} else {
		dentro = <Skeleton variant="rectangular" width={ancho} height={alto} animation="wave" />
	}
	const contenido = (
		<Box ref={caja} sx={{ ...marco, ...(estado === 'sin' && falta?.tono !== 'neutro' ? { border: `1px dashed ${colores.borde}`, bgcolor: colores.tarjeta } : null) }}>
			{dentro}
			{revisada && estado === 'lista' && (
				<Box component="span" title="Revisada, sirve" sx={{ position: 'absolute', top: 2, right: 2, display: 'flex', bgcolor: colores.tarjeta, borderRadius: '50%' }}>
					<CheckCircleIcon sx={{ fontSize: iconos.chico, color: colores.exito }} aria-label="Revisada, sirve" />
				</Box>
			)}
		</Box>
	)
	if (!onClick) return contenido
	return (
		<ButtonBase onClick={onClick} aria-label={etiqueta ?? alt} sx={{ borderRadius: esquinas.control, '&:focus-visible': { outline: `2px solid ${colores.marino}`, outlineOffset: 2 } }}>
			{contenido}
		</ButtonBase>
	)
}

Miniatura.propTypes = {
	token: PropTypes.string,
	alt: PropTypes.string.isRequired,
	ancho: PropTypes.number,
	alto: PropTypes.number,
	revisada: PropTypes.bool,
	onClick: PropTypes.func,
	falta: PropTypes.shape({ texto: PropTypes.string, tono: PropTypes.string }),
	etiqueta: PropTypes.string,
}

export default Miniatura
