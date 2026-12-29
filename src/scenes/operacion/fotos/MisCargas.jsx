// S05-H5.16 Fotos de las visitas › Mis cargas: las 10 más recientes del proceso elegido, con "Deshacer carga" (H5.13).
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { compacta, estiloTarjeta, fijaDerecha, fijaDerechaEncabezado, fijaIzquierda, fijaIzquierdaEncabezado, filaSolida } from '../../../components/piezas/estilos'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../../usuarios/componentes/comunes'
import { numero } from '../componentes/utilidades'
import DialogoDeshacer from '../componentes/DialogoDeshacer'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import PhotoLibraryOutlinedIcon from '@mui/icons-material/PhotoLibraryOutlined'
import { NOMBRE_FORMA, fechaHora, mono } from './comun'

const ESTADO_CARGA = {
	subiendo: { tipo: 'info', texto: 'Sin terminar' },
	por_aprobar: { tipo: 'advertencia', texto: 'Por aprobar (modelo anterior)' },
	terminada: { tipo: 'exito', texto: 'Aplicada' },
	// S05-H5.17: el estado real de una carga terminada, según lo que sigue en sus visitas
	aplicada: { tipo: 'exito', texto: 'Aplicada' },
	deshecha: { tipo: 'neutro', texto: 'Deshecha' },
	deshecha_en_parte: { tipo: 'advertencia', texto: 'Deshecha en parte' },
	sin_fotos: { tipo: 'neutro', texto: 'Sin fotos' },
	descartada: { tipo: 'neutro', texto: 'Descartada' },
	cancelado: { tipo: 'neutro', texto: 'Cancelada' },
}

const MisCargas = ({ datos, contexto, onCambio, intro = 'Tus últimas 10 cargas de este servicio.' }) => {
	const [deshacer, setDeshacer] = useState(null)
	const [aviso, setAviso] = useState(null)

	let contenido
	if (!datos) contenido = <EsqueletoTabla columnas={5} filas={4} />
	else if (datos.error) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron cargar tus cargas" descripcion="Revisa tu conexión." accion={<Button variant="outlined" onClick={onCambio}>Reintentar</Button>} />
	else if (!datos.lotes.length) contenido = <EstadoPantalla icono={PhotoLibraryOutlinedIcon} titulo="Todavía no has subido fotos aquí" descripcion="Cuando subas fotos, aquí verás cada carga y podrás deshacerla." />
	else {
		contenido = (
			<TableContainer sx={{ ...estiloTarjeta, overflowX: 'auto' }}>
				<Table size="small" aria-label="Mis cargas" sx={{ ...compacta, minWidth: 680, '& td, & th': { ...compacta['& td, & th'], px: '10px' } }}>
					<TableHead>
						<TableRow>
							<TableCell sx={fijaIzquierdaEncabezado}>Carga</TableCell>
							<TableCell>Creada</TableCell>
							<TableCell>Forma y motivo</TableCell>
							<TableCell>Estado</TableCell>
							<TableCell sx={{ textAlign: 'right' }}>Subidas</TableCell>
							<TableCell sx={{ textAlign: 'right' }}>Aplicadas</TableCell>
							<TableCell sx={{ textAlign: 'right', whiteSpace: 'normal', minWidth: 92 }}>Deshechas o quitadas</TableCell>
							<TableCell sx={fijaDerechaEncabezado}><Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Acciones</Box></TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{datos.lotes.map((l) => (
							<TableRow key={l.id} hover sx={filaSolida}>
								<TableCell sx={{ ...mono, ...fijaIzquierda }}>#{l.id}</TableCell>
								<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{fechaHora(l.creado_en)}</TableCell>
								<TableCell sx={{ maxWidth: 190 }}>
									<Typography sx={{ fontSize: letra.apoyo, color: colores.tinta }}>{NOMBRE_FORMA[l.forma] ?? 'Carga anterior'}</Typography>
									<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{l.motivo}</Typography>
								</TableCell>
								<TableCell><ChipEstado tipo={ESTADO_CARGA[l.estado_real ?? l.estado]?.tipo ?? 'neutro'}>{l.estado_texto ?? ESTADO_CARGA[l.estado_real ?? l.estado]?.texto ?? l.estado}</ChipEstado></TableCell>
								<TableCell sx={{ textAlign: 'right', fontFeatureSettings: '"tnum"' }}>{numero(l.subidas)} / {numero(l.total)}</TableCell>
								<TableCell sx={{ textAlign: 'right', fontFeatureSettings: '"tnum"' }}>{numero(l.aplicadas)}</TableCell>
								<TableCell sx={{ textAlign: 'right', fontFeatureSettings: '"tnum"' }}>{numero(l.estado === 'terminada' ? l.quitadas_o_deshechas : l.deshechas)}</TableCell>
								<TableCell sx={{ textAlign: 'right', whiteSpace: 'nowrap', ...fijaDerecha }}>
									{l.puede_deshacer && <Button size="small" sx={{ height: 32, fontSize: letra.apoyo }} onClick={() => setDeshacer({ carga: { id: l.id, aplicadas: l.aplicadas } })}>Deshacer carga</Button>}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		)
	}

	return (
		<Box data-ayuda="fotos-cargas">
			{aviso && <Alert severity={aviso.tipo} onClose={() => setAviso(null)} sx={{ mb: 2 }}>{aviso.texto}</Alert>}
			<Typography sx={{ color: colores.texto2, mb: 2 }}>“Deshacer carga” regresa sus fotos. Antes de confirmar verás cuáles se deshacen y cuáles no, y por qué. {intro}</Typography>
			{contenido}
			<DialogoDeshacer
				pedido={deshacer}
				contexto={contexto}
				motivos={datos?.motivos?.deshacer ?? []}
				onCerrar={() => setDeshacer(null)}
				onHecho={(texto, resultado) => { setDeshacer(null); setAviso({ tipo: resultado?.saltadas?.length ? 'warning' : 'success', texto }); onCambio(true) }}
			/>
		</Box>
	)
}

MisCargas.propTypes = { datos: PropTypes.object, contexto: PropTypes.object, onCambio: PropTypes.func.isRequired, intro: PropTypes.string }

export default MisCargas
