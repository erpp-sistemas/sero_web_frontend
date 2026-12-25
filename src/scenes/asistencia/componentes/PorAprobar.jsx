// S14-a1: solicitudes por aprobar. Primero las que le tocan a esta persona; aparte, las que esperan a alguien más.
import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Skeleton } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import { Tarjeta } from '../../../components/piezas'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { asistenciaPendientesRequest } from '../../../api/asistencia'
import { EstadoPantalla } from '../../usuarios/componentes/comunes'
import Correccion from './Correccion'
import { hacerPaso } from './pasos'

const PorAprobar = ({ onCambio }) => {
	const [d, setD] = useState(null)
	const [error, setError] = useState('')
	const [aviso, setAviso] = useState('')
	const cargar = useCallback(async () => {
		setError('')
		try {
			setD((await asistenciaPendientesRequest()).data.pendientes)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudieron cargar las solicitudes.'))
		}
	}, [])
	useEffect(() => { cargar() }, [cargar])
	const hacer = async (paso, c, comentario) => {
		await hacerPaso(paso, c, comentario)
		setAviso(`${{ aprobada: 'Aprobada', rechazada: 'Rechazada', cancelada: 'Cancelada' }[paso]}: ${c.persona}.`)
		await cargar()
		onCambio()
	}
	if (error) return <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar" descripcion={error} accion={<Button variant="outlined" onClick={cargar}>Reintentar</Button>} />
	if (!d) return <Tarjeta><Box aria-busy="true" aria-label="Cargando">{[1, 2, 3].map((n) => <Skeleton key={n} height={90} />)}</Box></Tarjeta>
	const mias = d.filter((c) => c.puede_decidir)
	const otras = d.filter((c) => !c.puede_decidir)
	return (
		<>
			{aviso && <Alert severity="success" role="status" sx={{ mb: 2 }} onClose={() => setAviso('')}>{aviso}</Alert>}
			{d.length === 0 && <EstadoPantalla icono={CheckCircleOutlineIcon} titulo="No hay correcciones por aprobar" descripcion="Cuando alguien de tu equipo pida una, aparece aquí." />}
			{mias.length > 0 && <Tarjeta id="te-tocan" titulo={`Te toca decidir (${mias.length})`} descripcion="Al aprobar, el día se ve como corregido. El registro original no cambia." sx={{ mb: 2 }}>{mias.map((c) => <Correccion key={c.id} c={c} conPersona hacer={hacer} />)}</Tarjeta>}
			{otras.length > 0 && <Tarjeta id="otros" titulo={`Esperan a alguien más (${otras.length})`} descripcion="Las decide el jefe directo; si no hay o no puede aprobar, Recursos Humanos; si nadie tiene ese rol, Superadmin. Nadie aprueba las suyas.">{otras.map((c) => <Correccion key={c.id} c={c} conPersona hacer={hacer} />)}</Tarjeta>}
		</>
	)
}
PorAprobar.propTypes = { onCambio: PropTypes.func.isRequired }
export default PorAprobar
