// S20 Mi cuenta › Preferencias: tema, plaza al entrar y días de pago válido. Se guardan en su cuenta (valen en cualquier equipo) y al
// momento, sin botón de guardar.
import { useCallback, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import PropTypes from 'prop-types'
import { Autocomplete, Box, TextField, Typography } from '@mui/material'
import { guardarAyuda, leerAyuda } from '../../ayuda/estado' // S21
import { guardarMisDiasRequest, guardarPreferenciasRequest, misDiasRequest, misPreferenciasRequest } from '../../api/miCuenta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import SelectorDias from '../../components/pagos/SelectorDias'
import { SelectorVista, Tarjeta } from '../../components/piezas'
import { useModo } from '../../tema/modo'
import { colores, letra } from '../../tema/nombres'
import { Apoyo, Fallo, Lista, Renglones } from './comun'
import useLeer from './useLeer'

const TEMAS = [['claro', 'Claro'], ['oscuro', 'Oscuro'], ['sistema', 'Sistema']]
const GUARDADO = 'Guardado.'

const Resultado = ({ de }) => <Box role="status" aria-live="polite" sx={{ minHeight: 20, mt: 1, fontSize: letra.apoyo, color: de?.mal ? colores.error : colores.exito }}>{de?.texto}</Box>
Resultado.propTypes = { de: PropTypes.shape({ mal: PropTypes.bool, texto: PropTypes.string }) }

const useGuardar = () => {
	const [resultado, setResultado] = useState(null)
	const guardar = async (hacer) => {
		setResultado(null)
		try {
			const r = await hacer()
			setResultado({ texto: GUARDADO })
			return r?.data ?? null
		} catch (e) {
			setResultado({ mal: true, texto: mensajeDeError(e, 'No se pudo guardar. Intenta de nuevo.') })
			return null
		}
	}
	return [resultado, guardar]
}

const Tema = () => {
	const { preferencia, puedeElegir, elegir } = useModo()
	const [resultado, guardar] = useGuardar()
	if (!puedeElegir) return null
	return (
		<Tarjeta id="mc-tema" titulo="Tema" descripcion="“Sistema” sigue el tema de tu computadora. Las pantallas que aún no están listas se ven en claro.">
			<Box sx={{ maxWidth: 'max-content' }}>
				<SelectorVista etiqueta="Tema" actual={preferencia} vistas={TEMAS.map(([clave, texto]) => ({ clave, texto, onClick: () => guardar(() => elegir(clave)) }))} />
			</Box>
			<Resultado de={resultado} />
		</Tarjeta>
	)
}

const clavePlaza = (x) => (x ? `${x.id_plaza}-${x.id_servicio}-${x.id_proceso}` : '')
const Plaza = () => {
	const asignado = useSelector((s) => s.user.place_service_process) // las mismas opciones que el selector del menú
	const { datos, error, leer, poner } = useLeer(misPreferenciasRequest)
	const [resultado, guardar] = useGuardar()
	const opciones = useMemo(() => (Array.isArray(asignado) ? asignado : []).flatMap((p) => (p.servicios ?? []).flatMap((s) => (s.procesos ?? []).map((r) => ({
		id_plaza: p.id_plaza, id_servicio: s.id_servicio, id_proceso: r.id_proceso, grupo: p.nombre_plaza, texto: `${p.nombre_plaza} · ${s.nombre_servicio} · ${r.nombre_proceso}`,
	})))), [asignado])
	const elegida = opciones.find((o) => clavePlaza(o) === clavePlaza(datos?.plaza)) ?? null
	const elegir = async (o) => {
		const nuevos = await guardar(() => guardarPreferenciasRequest({ plaza: o ? { id_plaza: o.id_plaza, id_servicio: o.id_servicio, id_proceso: o.id_proceso } : null }))
		if (nuevos) poner(nuevos)
	}
	const yaNoEsta = datos?.plaza && (!datos.plaza_disponible || !elegida)
	return (
		<Tarjeta id="mc-plaza" titulo="Plaza al entrar" descripcion="Con cuál empiezas cada vez que inicias sesión. Cambiarla aquí no mueve la que tienes elegida ahora.">
			{error ? <Fallo texto={error} onReintentar={leer} /> : !datos ? <Renglones n={1} /> : (
				<>
					<Autocomplete
						size="small" options={opciones} value={elegida} onChange={(_, o) => elegir(o)} groupBy={(o) => o.grupo} getOptionLabel={(o) => o.texto} getOptionKey={clavePlaza}
						isOptionEqualToValue={(a, b) => clavePlaza(a) === clavePlaza(b)} noOptionsText="Sin coincidencias" clearText="Usar la primera asignada" openText="Ver opciones" closeText="Cerrar"
						renderInput={(p) => <TextField {...p} placeholder="La primera que tienes asignada" inputProps={{ ...p.inputProps, 'aria-labelledby': 'mc-plaza' }} />} sx={{ maxWidth: 520 }}
					/>
					{yaNoEsta && <Typography sx={{ mt: 1, fontSize: letra.apoyo, color: colores.aviso }}>La que habías elegido ya no la tienes asignada: entras con la primera de tu lista.</Typography>}
					<Resultado de={resultado} />
				</>
			)}
		</Tarjeta>
	)
}

const Dias = () => {
	const { datos, error, leer, poner } = useLeer(misDiasRequest)
	const [resultado, guardar] = useGuardar()
	if (datos && !datos.lineas.length) return null // no usa pantallas con pagos
	return (
		<Tarjeta id="mc-dias" titulo="Días para contar un pago como válido" descripcion="Cuántos días después de la visita. Es el mismo número que recuerdan Pagos válidos (beta), Operación y los tableros.">
			{error ? <Fallo texto={error} onReintentar={leer} /> : !datos ? <Renglones n={2} /> : (
				<>
					<Lista>
						{datos.lineas.map((l) => {
							const nombre = l.plaza ? `${l.plaza} · ${l.servicio}` : 'Tablero de Dirección (todas las plazas)'
							return (
								<li key={`${l.id_plaza}-${l.id_servicio}`}>
									<Typography sx={{ mb: 0.75, color: colores.tinta }}>{nombre}</Typography>
									<SelectorDias conBoton etiquetaVisible={false} etiqueta={nombre} valor={l.dias} preferencia={{ pref: datos }}
										onCambio={async (dias) => { const n = await guardar(() => guardarMisDiasRequest({ id_plaza: l.id_plaza, id_servicio: l.id_servicio, dias })); if (n) poner(n) }} />
								</li>
							)
						})}
					</Lista>
					<Resultado de={resultado} />
				</>
			)}
		</Tarjeta>
	)
}

// S21: si se ofrecen los recorridos de ayuda. El botón "?" está siempre.
const Recorridos = () => {
	const idUsuario = useSelector((s) => s.user.user_id)
	const { datos, error, leer, poner } = useLeer(useCallback(() => leerAyuda(idUsuario).then((data) => ({ data })), [idUsuario]))
	const [resultado, guardar] = useGuardar()
	const elegir = async (estado) => {
		const nuevos = await guardar(() => guardarAyuda(idUsuario, 'recorridos', { estado }).then((data) => ({ data })))
		if (nuevos) poner(nuevos)
	}
	return (
		<Tarjeta id="mc-recorridos" titulo="Recorridos de ayuda" descripcion="La primera vez que abres un módulo se te ofrece conocerlo en unos pasos. Aunque los quites, siempre están en el botón ? de arriba.">
			{error ? <Fallo texto={error} onReintentar={leer} /> : !datos ? <Renglones n={1} /> : (
				<>
					<Box sx={{ maxWidth: 'max-content' }}>
						<SelectorVista etiqueta="Recorridos de ayuda" actual={datos.recorridos ? 'si' : 'no'} vistas={[['si', 'Ofrecerlos'], ['no', 'No mostrarme recorridos']].map(([clave, texto]) => ({ clave, texto, onClick: () => elegir(clave) }))} />
					</Box>
					<Resultado de={resultado} />
				</>
			)}
		</Tarjeta>
	)
}

const Preferencias = () => (
	<>
		<Apoyo>Se guardan en tu cuenta al elegirlas y valen en cualquier equipo donde entres.</Apoyo>
		<Tema />
		<Plaza />
		<Dias />
		<Recorridos />
	</>
)
export default Preferencias
