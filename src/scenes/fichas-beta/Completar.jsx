// S18: completar una cuenta sin salir de Fichas. Es la misma revisión de Pagos válidos (beta) (fotos, ubicación de la visita, posición del predio, cambios
// con Deshacer), con el cálculo del mes o de la entrega. Aquí no hay otra forma de guardar nada: mismos diálogos, permisos y bitácoras.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button } from '@mui/material'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import { pagosBetaCuentaRequest } from '../../api/pagosValidosBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import Revision from '../pagos-validos-beta/Revision'
import { EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'

// La visita que usa la ficha: la que se pide o, si ya no es esa, la que tiene el pago válido.
const elegir = (grupos, visita) => grupos.find((g) => visita && g.fecha_gestion === visita) ?? grupos.find((g) => g.foco === 'incompletos') ?? grupos.find((g) => g.foco === 'listos') ?? null

const Completar = ({ filtros, cuenta, visita, lista, nota, textoVolver, onIr, onVolver, onCambio }) => {
	const [datos, setDatos] = useState({})
	const clave = `${JSON.stringify(filtros)}|${cuenta}`
	const estables = useMemo(() => filtros, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
	const leer = useCallback(async () => {
		try { setDatos({ clave, data: (await pagosBetaCuentaRequest(estables, cuenta)).data }) } catch (e) { setDatos((d) => (d.clave === clave && d.data ? d : { clave, error: mensajeDeError(e, 'No se pudo abrir la cuenta.') })) }
	}, [clave, estables, cuenta])
	useEffect(() => { leer() }, [leer])
	// Se entra por arriba y, al volver, la lista queda donde estaba.
	const aqui = useRef(null)
	const [y] = useState(() => document.querySelector('main.content')?.scrollTop ?? 0) // antes de que esta pantalla reemplace a la lista
	useLayoutEffect(() => {
		const area = aqui.current?.closest('main')
		if (!area) return undefined
		return () => {
			// La lista se vuelve a leer: se espera a que tenga alto suficiente, sin pelear con quien ya se está moviendo.
			const inicio = Date.now()
			let puesto = null
			const poner = () => {
				if (puesto !== null && Math.abs(area.scrollTop - puesto) > 2 && area.scrollTop !== area.scrollHeight - area.clientHeight) return
				area.scrollTop = y
				puesto = area.scrollTop
				if (Math.abs(puesto - y) > 2 && Date.now() - inicio < 6000) setTimeout(poner, 80)
			}
			requestAnimationFrame(poner)
		}
	}, [y])
	useLayoutEffect(() => { const area = aqui.current?.closest('main'); if (area) area.scrollTop = 0 }, [cuenta])
	const alCambiar = useCallback(async () => { onCambio(); await leer() }, [leer, onCambio])
	const { data, error } = datos.clave === clave ? datos : {}
	const marco = (contenido) => <Box ref={aqui} data-ayuda="fichas-completar">{contenido}</Box>
	const volver = <Button variant="outlined" onClick={onVolver}>{textoVolver ?? 'Volver a las fichas'}</Button>
	if (error) return marco(<EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo abrir la cuenta" descripcion={error} accion={<Box sx={{ display: 'flex', gap: 1 }}><Button variant="contained" onClick={() => { setDatos({}); leer() }}>Reintentar</Button>{volver}</Box>} />)
	if (!data) return marco(<EsqueletoTabla columnas={4} filas={6} />)
	const fila = elegir(data.grupos, visita)
	if (!fila) return marco(<EstadoPantalla icono={DescriptionOutlinedIcon} titulo="Esta cuenta ya no tiene un pago válido en ese mes" descripcion="Con los días y los procesos elegidos, no sale su ficha." accion={volver} />)
	const i = lista.findIndex((x) => x.cuenta === cuenta)
	const ir = (x) => (x ? () => onIr(x) : undefined)
	const siguienteIncompleta = i < 0 ? null : lista.slice(i + 1).find((x) => x.falta?.length) ?? null
	return marco(
		<>
			{nota && <Alert severity="info" sx={{ mb: 2 }}>{nota}</Alert>}
			<Revision key={`${cuenta}|${fila.fecha_gestion}`} filtros={estables} fila={fila} focos={data.focos ?? []} focoLista="Fichas" posicion={{ i: Math.max(0, i), total: Math.max(1, lista.length) }}
				onAnterior={ir(lista[i - 1])} onSiguiente={i < 0 ? undefined : ir(lista[i + 1])} onSiguienteIncompleta={ir(siguienteIncompleta)} onVolver={onVolver} textoVolver={textoVolver} onCambio={alCambiar} />
		</>,
	)
}
Completar.propTypes = {
	filtros: PropTypes.shape({ idPlaza: PropTypes.number, idServicio: PropTypes.number, procesos: PropTypes.array, dias: PropTypes.number, desde: PropTypes.string, hasta: PropTypes.string }).isRequired,
	cuenta: PropTypes.string.isRequired, visita: PropTypes.string, lista: PropTypes.array.isRequired, nota: PropTypes.string, textoVolver: PropTypes.string, onIr: PropTypes.func.isRequired, onVolver: PropTypes.func.isRequired, onCambio: PropTypes.func.isRequired,
}

export default Completar
