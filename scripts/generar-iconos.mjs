// S21: genera src/components/armazon/iconosMenu.js, la tabla de los íconos que puede pedir el menú.
// Antes el menú traía TODA la biblioteca de íconos en el primer archivo de la web. Uso: npm run generar:iconos
// Un nombre que no esté aquí se sigue viendo (IconoMenu baja la biblioteca completa), solo tarda un momento más.
import { existsSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { nombreDeLinea } from '../src/components/armazon/menuPersona.js'
import { NOMBRES } from './iconos-del-menu.mjs'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
export const existe = (n) => existsSync(`${RAIZ}node_modules/@mui/icons-material/${n}.js`)

export const tabla = () => NOMBRES.map((n) => [n, nombreDeLinea(n, undefined, existe)])

const contenido = () => {
	const filas = tabla()
	const usados = [...new Set(filas.map(([, c]) => c))].sort()
	return [
		'// S21: generado por scripts/generar-iconos.mjs (no editar a mano). Nombre guardado del ícono → dibujo de línea que le toca.',
		...usados.map((c) => `import ${c} from '@mui/icons-material/${c}'`),
		'',
		'export const ICONOS_MENU = {',
		...filas.map(([n, c]) => `\t${n}: ${c},`),
		'}',
		'',
	].join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	writeFileSync(`${RAIZ}src/components/armazon/iconosMenu.js`, contenido())
	console.log(`iconosMenu.js: ${tabla().length} nombres`)
}
