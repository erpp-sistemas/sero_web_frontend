// S14-a1: qué se movió en el registro original sin pasar por una corrección. Cada 10 minutos se compara contra la copia de control.
import { useCallback, useEffect, useState } from 'react'
import { Alert, Box, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import { colores, letra } from '../../../tema/nombres'
import { Tarjeta } from '../../../components/piezas'
import { compacta, filaSolida, tablaAlFinal } from '../../../components/piezas/estilos'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { asistenciaCambiosRequest } from '../../../api/asistencia'
import { EsqueletoTabla, EstadoPantalla } from '../../usuarios/componentes/comunes'
import { cuando, fechaCorta, hora, numero, tnum } from './utilidades'

const CambiosFuera = () => {
	const [d, setD] = useState(null)
	const [error, setError] = useState('')
	const cargar = useCallback(async () => {
		setError('')
		try {
			setD((await asistenciaCambiosRequest()).data)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudieron cargar los cambios.'))
		}
	}, [])
	useEffect(() => { cargar() }, [cargar])
	if (error) return <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar" descripcion={error} accion={<Button variant="outlined" onClick={cargar}>Reintentar</Button>} />
	if (!d) return <Tarjeta><EsqueletoTabla dentro columnas={4} /></Tarjeta>
	return (
		<>
			{!d.copia.integra && <Alert severity="error" sx={{ mb: 2 }}>La copia de control no cuadra en {numero(d.copia.rotas)} {d.copia.rotas === 1 ? 'revisión' : 'revisiones'}: alguien la modificó por fuera. Avisa a Sistemas.</Alert>}
			<Tarjeta id="cambios" titulo={`Registros que cambiaron o se borraron (${numero(d.cambios.length)})`} sx={{ mb: 2 }}
				descripcion={`Horas que se movieron después de escritas, sin pasar por una corrección. Que la app complete la salida más tarde es normal y no sale aquí. ${d.copia.revisada_en ? `Última revisión: ${cuando(d.copia.revisada_en)}, ${numero(d.copia.registros)} ${d.copia.registros === 1 ? 'registro' : 'registros'}.` : ''}`}>
				{d.cambios.length === 0 ? <Typography sx={{ color: colores.tinta }}>Ninguno desde que se empezó a vigilar.</Typography> : (
					<TableContainer sx={{ ...tablaAlFinal, ...compacta }}>
						<Table size="small" aria-label="Registros que cambiaron" sx={{ minWidth: 680, ...tnum }}>
							<TableHead><TableRow><TableCell>Persona</TableCell><TableCell>Día</TableCell><TableCell>Qué cambió</TableCell><TableCell>Se detectó</TableCell></TableRow></TableHead>
							<TableBody>
								{d.cambios.map((c) => (
									<TableRow key={c.id} sx={filaSolida}>
										<TableCell>{c.persona}</TableCell><TableCell>{c.fecha && fechaCorta(c.fecha)}</TableCell>
										<TableCell>{c.que}{c.detalle.map((x) => <Box key={x.campo} sx={{ color: colores.texto2 }}>{x.campo}: antes {x.antes ?? 'sin dato'}, ahora {x.ahora ?? 'sin dato'}</Box>)}</TableCell>
										<TableCell>{cuando(c.visto_en)}</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				)}
			</Tarjeta>
			<Tarjeta id="tardias" titulo={`Registros que llegaron tarde (${numero(d.tardias.length)})`} descripcion={`Llegaron ${d.dias_tarde} días o más después de la hora que dicen. Puede ser un teléfono que estuvo sin conexión.`}>
				{d.tardias.length === 0 ? <Typography sx={{ color: colores.tinta }}>Ninguno desde que se empezó a vigilar.</Typography> : (
					<TableContainer sx={{ ...tablaAlFinal, ...compacta }}>
						<Table size="small" aria-label="Registros que llegaron tarde" sx={{ minWidth: 520, ...tnum }}>
							<TableHead><TableRow><TableCell>Persona</TableCell><TableCell>Día</TableCell><TableCell>Entrada</TableCell><TableCell>Se registró con</TableCell><TableCell>Llegó</TableCell></TableRow></TableHead>
							<TableBody>{d.tardias.map((t) => <TableRow key={t.id} sx={filaSolida}><TableCell>{t.persona}</TableCell><TableCell>{t.fecha && fechaCorta(t.fecha)}</TableCell><TableCell>{hora(t.entrada, t.fecha) ?? '—'}</TableCell><TableCell>{t.como}</TableCell><TableCell>{cuando(t.visto_en)}</TableCell></TableRow>)}</TableBody>
						</Table>
					</TableContainer>
				)}
			</Tarjeta>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 2 }}>La copia de control empezó el día que se instaló este módulo: lo que se haya cambiado antes no se puede saber.</Typography>
		</>
	)
}
export default CambiosFuera
