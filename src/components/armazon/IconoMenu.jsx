// S13-2a: ícono de una sección u opción del menú, por nombre y siempre de línea. Lo usan el menú lateral y las pantallas de
// Configuración que lo muestran (editor del menú y portada), para que se vea igual en los dos lugares.
// S21: los nombres conocidos salen de una tabla chica (iconosMenu.js). Para uno que no esté, se baja la biblioteca completa.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { iconos } from '../../tema/nombres'
import { nombreDeLinea } from './menuPersona'
import { ICONOS_MENU } from './iconosMenu'

const useFueraDeTabla = (clave, falta) => {
	const [hallado, setHallado] = useState(null)
	useEffect(() => {
		if (!falta) return undefined
		let vigente = true
		import('@mui/icons-material').then((biblioteca) => {
			const Componente = biblioteca[nombreDeLinea(clave, undefined, (n) => Boolean(biblioteca[n]))]
			if (vigente) setHallado({ clave, Componente })
		}).catch(() => {}) // se queda el genérico
		return () => { vigente = false }
	}, [clave, falta])
	return hallado?.clave === clave ? hallado.Componente : null
}

const IconoMenu = ({ nombre, recurso, sx }) => {
	const clave = nombre || nombreDeLinea(nombre, recurso)
	const deTabla = Object.hasOwn(ICONOS_MENU, clave) ? ICONOS_MENU[clave] : null
	const deBiblioteca = useFueraDeTabla(clave, !deTabla)
	const Componente = deTabla ?? deBiblioteca ?? ICONOS_MENU.LocationOnOutlined
	return <Componente sx={{ fontSize: iconos.medio, ...sx }} />
}
IconoMenu.propTypes = { nombre: PropTypes.string, recurso: PropTypes.string, sx: PropTypes.object }

export default IconoMenu
