import test from 'node:test'
import assert from 'node:assert/strict'
import { revisar } from '../scripts/check-tema.mjs'

const malos = [
	"sx={{ color: '#254061' }}", "sx={{ color: '#fff' }}", "border: `1px solid #E5EDF5`", "bgcolor: 'rgba(15,35,64,.5)'", "color: 'white'",
	'sx={{ fontSize: 13 }}', "fontSize: '12px'", 'fontSize: { xs: 28, md: 32 }', "borderRadius: '4px'", 'borderRadius: 9999', 'borderRadius: [4, 4, 0, 0]',
	"boxShadow: '0 8px 24px gris'", 'boxShadow: 3', `fontFamily: "'JetBrains Mono', monospace"`, "import { colores } from '../../tema/seroTheme'", "style: 'mapbox://styles/mapbox/light-v11'",
]
const buenos = [
	'sx={{ color: colores.tinta, fontSize: letra.apoyo, borderRadius: esquinas.control }}', "borderRadius: '50%'", 'borderRadius: 0', "fontSize: 'inherit'", '<SearchIcon fontSize="small" />',
	'boxShadow: `inset 2px 0 0 ${colores.accion}`', "boxShadow: 'none'", "// antes: '#254061'", 'fontSize: `${c.letra.chica}px`', "href=\"#contenido\"", "'text-size': c.letra.nota", "color: 'inherit'",
]

test('detecta valores escritos a mano', () => malos.forEach((t) => assert.ok(revisar(t).length > 0, t)))
test('acepta los nombres del tema', () => buenos.forEach((t) => assert.deepEqual(revisar(t), [], t)))
