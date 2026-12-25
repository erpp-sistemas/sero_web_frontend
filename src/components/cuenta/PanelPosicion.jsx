// "Corregir posición" sin salir de donde se está: la misma pantalla de Posiciones de predios › Buscar cuenta (misma API, permisos,
// bitácora y deshacer) en un panel lateral, con la cuenta fija.
import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Button, Skeleton } from '@mui/material'
import PanelLateral from '../../scenes/tableros/gerente/PanelLateral'
import BuscarCuenta from '../../scenes/operacion/posiciones/BuscarCuenta'
import { posicionesCatalogoRequest } from '../../api/posiciones'
import { mensajeDeError } from '../../api/usuariosAdmin'
import useMisPermisos from '../../hooks/useMisPermisos'

const PanelPosicion = ({ cuenta, idPlaza, idServicio, onCerrar, onCambio, encima }) => {
	const { puede } = useMisPermisos()
	const contexto = useMemo(() => ({ idPlaza, idServicio }), [idPlaza, idServicio])
	const [catalogo, setCatalogo] = useState({ motivos: null, error: '' })
	const cargar = useCallback(() => {
		setCatalogo({ motivos: null, error: '' })
		posicionesCatalogoRequest(contexto)
			.then(({ data }) => setCatalogo({ motivos: data.motivos, error: '' }))
			.catch((e) => setCatalogo({ motivos: null, error: mensajeDeError(e, 'No se pudo abrir Posiciones de predios.') }))
	}, [contexto])
	useEffect(() => { cargar() }, [cargar])

	let contenido = <Skeleton variant="rounded" height={360} />
	if (catalogo.error) contenido = <Alert severity="error" action={<Button onClick={cargar}>Reintentar</Button>}>{catalogo.error}</Alert>
	else if (catalogo.motivos) contenido = <BuscarCuenta cuentaFija={cuenta} contexto={contexto} motivos={catalogo.motivos} puedeCorregir={puede('predio_posicion', 'update')} onCambio={onCambio} />

	return (
		<PanelLateral titulo="Posición del predio" subtitulo={`Cuenta ${cuenta}`} onCerrar={onCerrar}>
			{encima}
			{contenido}
		</PanelLateral>
	)
}
PanelPosicion.propTypes = { cuenta: PropTypes.string.isRequired, idPlaza: PropTypes.number.isRequired, idServicio: PropTypes.number.isRequired, onCerrar: PropTypes.func.isRequired, onCambio: PropTypes.func, encima: PropTypes.node }

export default PanelPosicion
