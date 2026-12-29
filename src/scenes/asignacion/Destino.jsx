// S15-d: a quién se le dan las cuentas y con qué tarea. Con una persona se pasa directo a "Qué va a cambiar"; con varias, se pregunta cómo repartir.
import PropTypes from 'prop-types'
import { Autocomplete, Box, FormControl, FormControlLabel, FormLabel, MenuItem, Radio, RadioGroup, TextField, Typography } from '@mui/material'
import { colores, letra } from '../../tema/nombres'
import { Campo } from '../usuarios/componentes/comunes'
import { cuentas, plural } from './comun'


const CUANTAS = [
	['iguales', 'Las mismas a cada quien', ''],
	['cabe', 'Según lo que le cabe', 'Le toca más a quien se le acaban antes, para que a todos les alcancen los mismos días.'],
]
const JUNTAR = [
	['calle', 'Cada calle', 'Las cuentas de una calle van con la misma persona. Las cantidades salen parecidas.'],
	['colonia', 'Cada colonia', 'Las cuentas de una colonia van con la misma persona, así que unos reciben más que otros. Si es demasiado grande, se parte por calles.'],
	['cercania', 'Solo lo cercano', 'Las cantidades salen exactas, aunque una calle quede entre dos personas.'],
]
const Pregunta = ({ id, titulo, opciones, valor, onCambio }) => (
	<FormControl>
		<FormLabel id={id} sx={{ fontSize: letra.cuerpo, color: `${colores.tinta} !important`, mb: 0.5 }}>{titulo}</FormLabel>
		<RadioGroup aria-labelledby={id} value={valor} onChange={(e) => onCambio(e.target.value)}>
			{opciones.map(([clave, texto, explica]) => (
				<FormControlLabel key={clave} value={clave} sx={{ alignItems: 'flex-start', ml: '-6px', mr: 0, mb: 0.5 }} control={<Radio size="small" sx={{ p: 0.5, mr: 0.5 }} />}
					label={<Box sx={{ pt: '3px' }}><Typography component="span" sx={{ display: 'block', color: colores.tinta }}>{texto}</Typography>{explica && <Typography component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>{explica}</Typography>}</Box>} />
			))}
		</RadioGroup>
	</FormControl>
)
Pregunta.propTypes = { id: PropTypes.string, titulo: PropTypes.string, opciones: PropTypes.array, valor: PropTypes.string, onCambio: PropTypes.func }

const Destino = ({ opciones, carga, valor, onCambio }) => {
	const { gestores: ids, tarea } = valor
	const todos = opciones?.gestores ?? []
	const elegidos = ids.map((id) => todos.find((g) => g.id_usuario === id)).filter(Boolean)
	const tareas = (opciones?.tareas ?? []).filter((t) => elegidos.every((g) => g.procesos.includes(t.id_proceso)))
	const de = new Map((carga?.gestores ?? []).map((g) => [g.id_usuario, g]))
	const comoVa = (g) => {
		const x = de.get(g.id_usuario)
		if (!x) return ''
		if (!x.asignadas) return 'No tiene cuentas'
		return `Tiene ${cuentas(x.asignadas)}${x.alcanza_dias === null ? '' : `, para ${plural(x.alcanza_dias, 'día', 'días')}`}`
	}
	const elegir = (lista) => {
		const proceso = opciones.tareas.find((t) => t.id_tarea === tarea)?.id_proceso
		onCambio({ ...valor, gestores: lista.map((g) => g.id_usuario), tarea: tarea && lista.some((g) => !g.procesos.includes(proceso)) ? '' : tarea })
	}
	return (
		<Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2, alignContent: 'start' }}>
			<Campo id="gestor-lista" etiqueta="¿A quién?" ayuda={opciones ? (elegidos.length ? 'Puedes elegir varios y repartirlas entre ellos.' : `Uno o varios, de ${plural(todos.length, 'gestor activo', 'gestores activos')} con este servicio.`) : 'Cargando…'}>
				<Autocomplete id="gestor-lista" size="small" multiple disableCloseOnSelect filterSelectedOptions options={todos} getOptionLabel={(g) => g.nombre} isOptionEqualToValue={(a, b) => a.id_usuario === b.id_usuario} value={elegidos} noOptionsText="Ningún gestor activo con ese nombre" onChange={(_, v) => elegir(v)}
					renderOption={(p, g) => <Box component="li" {...p} key={g.id_usuario} sx={{ display: 'block !important' }}>{g.nombre}<Typography component="div" sx={{ fontSize: letra.nota, color: colores.texto3 }}>{comoVa(g)}</Typography></Box>}
					renderInput={(p) => <TextField {...p} placeholder={elegidos.length ? '' : 'Escribe su nombre'} />} />
			</Campo>
			<Campo id="tarea-lista" etiqueta="Tarea" ayuda={elegidos.length ? (tareas.length ? `Solo las de los procesos que ${elegidos.length === 1 ? 'tiene' : 'tienen todos'}.` : 'Estas personas no tienen ningún proceso en común.') : undefined}>
				<TextField id="tarea-lista" select size="small" fullWidth value={tarea} onChange={(e) => onCambio({ ...valor, tarea: Number(e.target.value) })} SelectProps={{ displayEmpty: true, renderValue: (v) => tareas.find((t) => t.id_tarea === v)?.nombre ?? <Box component="span" sx={{ color: colores.texto3 }}>Elige una tarea</Box> }}>
					{tareas.map((t) => <MenuItem key={t.id_tarea} value={t.id_tarea}>{t.nombre}<Box component="span" sx={{ color: colores.texto3, ml: 1, fontSize: letra.nota }}>{t.proceso}</Box></MenuItem>)}
				</TextField>
			</Campo>
			{elegidos.length > 1 && (
				<Box data-ayuda="asignacion-repartir" sx={{ display: 'grid', gap: 2 }}>
					<Pregunta id="reparto-cuantas" titulo="¿Cuántas a cada quien?" opciones={CUANTAS} valor={valor.cuantas} onCambio={(cuantas) => onCambio({ ...valor, cuantas })} />
					<Pregunta id="reparto-juntar" titulo="¿Qué no se separa?" opciones={JUNTAR} valor={valor.juntar} onCambio={(juntar) => onCambio({ ...valor, juntar })} />
				</Box>
			)}
		</Box>
	)
}
Destino.propTypes = { opciones: PropTypes.object, carga: PropTypes.object, valor: PropTypes.object.isRequired, onCambio: PropTypes.func.isRequired }

export default Destino
