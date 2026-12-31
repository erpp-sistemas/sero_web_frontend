// S16 Información de la cuenta (beta): buscar una cuenta por su inicio o por su dirección. Plan: docs/sprints/S16-informacion-cuenta-beta-plan.md.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Link as RouterLink, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { Alert, Box, ButtonBase, OutlinedInput, Skeleton, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import ManageSearchIcon from '@mui/icons-material/ManageSearch'
import SearchIcon from '@mui/icons-material/Search'
import TemaSero from '../../tema/TemaSero'
import { colores, estiloPagina, fuentes, letra } from '../../tema/nombres'
import { Tarjeta } from '../../components/piezas'
import useContexto from '../../hooks/useContexto'
import useDeLaPlaza from '../../hooks/useDeLaPlaza'
import useMisPermisos from '../../hooks/useMisPermisos'
import { buscarPadronRequest } from '../../api/cuentaFicha'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import { estiloInput } from '../usuarios/componentes/utilidades'
import { cuantos } from './comun'

const MINIMO = 4

const Resultados = ({ texto, contexto }) => {
	const [r, setR] = useState({ estado: 'nada' })
	const [intento, setIntento] = useState(0)
	const buscado = texto.trim().length >= MINIMO ? texto.trim() : null
	useEffect(() => {
		if (!buscado || !contexto.idPlaza) {
			setR({ estado: 'nada' })
			return undefined
		}
		setR({ estado: 'cargando' })
		const control = new AbortController()
		const reloj = setTimeout(() => {
			buscarPadronRequest(contexto, buscado, control.signal)
				.then(({ data }) => setR({ estado: 'listo', ...data }))
				.catch((e) => { if (!control.signal.aborted) setR({ estado: 'error', mensaje: mensajeDeError(e, 'No se pudo buscar. Intenta de nuevo.') }) })
		}, 400)
		return () => { clearTimeout(reloj); control.abort() }
	}, [buscado, contexto.idPlaza, contexto.idServicio, intento]) // eslint-disable-line react-hooks/exhaustive-deps

	if (r.estado === 'nada') return <Typography sx={{ color: colores.texto2, fontSize: letra.apoyo }}>Escribe al menos {MINIMO} caracteres: el inicio de la cuenta (101-1-1528) o la calle y el número.</Typography>
	if (r.estado === 'cargando') return <Box aria-busy="true" aria-label="Buscando">{[0, 1, 2].map((n) => <Box key={n} sx={{ py: 0.75 }}><Skeleton width={120} /><Skeleton width="70%" /></Box>)}</Box>
	if (r.estado === 'error') return <EstadoPantalla dentro icono={ErrorOutlineIcon} titulo="No se pudo buscar" descripcion={r.mensaje} accion={<ButtonBase onClick={() => setIntento((n) => n + 1)} sx={{ color: colores.marino, fontWeight: 500 }}>Reintentar</ButtonBase>} />
	if (!r.cuentas.length) return <EstadoPantalla dentro icono={ManageSearchIcon} titulo="Ninguna cuenta coincide" descripcion={`No hay cuentas de este servicio con “${buscado}”.`} />
	return (
		<>
			<Typography role="status" sx={{ color: colores.texto2, fontSize: letra.apoyo, mb: 1 }}>
				{cuantos(r.cuentas.length, 'cuenta', 'cuentas')}{r.hay_mas ? '. Hay más: escribe más para encontrar la tuya.' : ''}
			</Typography>
			<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
				{r.cuentas.map((c) => (
					<Box component="li" key={c.cuenta} sx={{ borderTop: `1px solid ${colores.linea}` }}>
						<ButtonBase component={RouterLink} to={`/cuenta/${encodeURIComponent(c.cuenta)}`} sx={{ width: '100%', minHeight: 48, py: 1, px: 1, display: 'flex', flexWrap: 'wrap', columnGap: 2, justifyContent: 'flex-start', textAlign: 'left', '&:hover': { bgcolor: colores.banda } }}>
							<Box component="span" sx={{ fontFamily: fuentes.mono, fontSize: letra.apoyo, color: colores.tinta, minWidth: 130 }}>{c.cuenta}</Box>
							<Box component="span" sx={{ fontSize: letra.apoyo, color: colores.texto2, flex: 1, minWidth: 200, overflowWrap: 'anywhere' }}>{c.direccion ?? 'Sin dirección en el padrón'}</Box>
						</ButtonBase>
					</Box>
				))}
			</Box>
		</>
	)
}

Resultados.propTypes = { texto: PropTypes.string.isRequired, contexto: PropTypes.object.isRequired }

const CuentaBeta = () => {
	const { puede, cargando, error, recargar } = useMisPermisos()
	const { plaza, servicio } = useContexto()
	const [busqueda, setBusqueda] = useSearchParams()
	const texto = busqueda.get('q') ?? ''
	const contexto = { idPlaza: plaza?.id_plaza, idServicio: servicio?.id_servicio }
	const cerrada = Boolean(useLocation().state?.cerrada) // se llegó aquí porque la cuenta abierta era de otra plaza o servicio
	const deOtra = useDeLaPlaza(contexto.idPlaza && contexto.idServicio ? contexto : null) // tampoco se repite la búsqueda en la nueva
	if (deOtra) return <Navigate to="/cuenta" replace />

	const contenido = () => {
		if (cargando) return <Skeleton variant="rounded" height={160} />
		if (error) return <Alert severity="error" action={<ButtonBase onClick={recargar} sx={{ fontWeight: 500 }}>Reintentar</ButtonBase>}>No se pudieron leer tus permisos.</Alert>
		if (!puede('cuenta_beta', 'read')) return <EstadoPantalla icono={LockOutlinedIcon} titulo="Sin permiso" descripcion="Pide a tu gerente el permiso para ver la información de las cuentas." />
		if (!contexto.idPlaza || !contexto.idServicio) return <EstadoPantalla icono={ManageSearchIcon} titulo="Elige plaza y servicio" descripcion="Usa el selector de la barra lateral." />
		return (
			<Tarjeta data-ayuda="cuenta-buscar">
				{cerrada && <Alert severity="info" sx={{ mb: 2 }}>Cerramos la cuenta que estaba abierta porque es de otra plaza o servicio. El mismo número puede ser de otra persona.</Alert>}
				<OutlinedInput
					fullWidth autoFocus value={texto} placeholder="Cuenta o dirección" inputProps={{ 'aria-label': 'Cuenta o dirección', maxLength: 60 }}
					onChange={(e) => setBusqueda(e.target.value ? { q: e.target.value } : {}, { replace: true })}
					startAdornment={<SearchIcon sx={{ color: colores.texto3, mr: 1 }} />}
					sx={{ ...estiloInput, mb: 2 }}
				/>
				<Resultados texto={texto} contexto={contexto} />
			</Tarjeta>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina titulo="Información de la cuenta (beta)" descripcion={`Domicilio, adeudo, visitas y fotos, pagos, posición e historial de una cuenta${plaza ? ` de ${plaza.nombre_plaza} · ${servicio?.nombre_servicio ?? ''}` : ''}.`} /* claridad: nombres */ />
				{contenido()}
			</Box>
		</TemaSero>
	)
}

export default CuentaBeta
