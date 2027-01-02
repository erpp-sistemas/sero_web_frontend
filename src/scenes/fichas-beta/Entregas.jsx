// S18: lo que se ha entregado, por mes: lo generado aquí y los meses que se entregaron antes de usar esta pantalla.
import PropTypes from 'prop-types'
import { Alert, Button, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import { entregasRequest } from '../../api/fichasBeta'
import { Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import { colores, letra } from '../../tema/nombres'
import { celda } from '../tableros/gerente/comun'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { cuandoFue, folios, nombreMes, numero, pesos, tnum, useAvance, useLectura } from './comun'
import { conMayuscula, enQueVa } from './pasos'

const Nota = (props) => <Typography sx={{ fontSize: letra.nota, color: colores.texto2, ...tnum }} {...props} />
const Entregas = ({ ctx, onAbrir, onAnterior }) => {
	const base = `${ctx.idPlaza}|${ctx.idServicio}`
	const { data, error, recargar } = useLectura(base, () => entregasRequest(ctx), { base, falla: 'No se pudieron cargar las entregas.' })
	const enCurso = data?.entregas.filter((e) => e.estado !== 'cancelada' && (e.haciendo || e.pdf_haciendo)) ?? []
	useAvance(enCurso.length > 0, async () => ({}), recargar, enCurso.some((e) => e.haciendo) ? 2000 : 10000)
	if (error && !data) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={recargar}>Reintentar</Button>}>{error.mensaje}</Alert>
	if (!data) return <EsqueletoTabla columnas={6} />
	const filas = [...data.entregas, ...data.anteriores.map((a) => ({ ...a, antes: true }))].sort((a, b) => (a.mes < b.mes ? 1 : a.mes > b.mes ? -1 : Boolean(a.antes) - Boolean(b.antes)))
	if (!filas.length) return <EstadoPantalla icono={Inventory2OutlinedIcon} titulo="Todavía no se ha entregado ningún mes." />
	const mes = (texto, abrir) => <ButtonBase onClick={abrir} sx={{ font: 'inherit', color: colores.accion, fontWeight: 500, '&:hover': { textDecoration: 'underline' } }}>{conMayuscula(nombreMes(texto))} ›</ButtonBase>
	return (
		<Tarjeta id="fichas-entregas" data-ayuda="fichas-entregas" titulo="¿Qué se ha entregado?" descripcion="Toca un mes para ver sus fichas y descargarlas.">
			<TableContainer sx={tablaEnTarjeta}>
				<Table size="small" aria-label="Entregas" sx={{ ...compacta, minWidth: 720, '& td, & th': { px: 1.25 } }}>
					<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Mes</TableCell><TableCell>En qué va</TableCell><TableCell sx={celda}>Fichas</TableCell><TableCell sx={celda}>Monto pagado</TableCell><TableCell>Firmadas</TableCell><TableCell>Quién las generó</TableCell></TableRow></TableHead>
					<TableBody>
						{filas.map((e) => (e.antes ? (
							<TableRow key={`antes-${e.mes}`} hover sx={filaSolida}>
								<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap' }}>{mes(e.mes, () => onAnterior(e.mes))}</TableCell>
								<TableCell><ChipEstado tipo="neutro">Ya se entregó</ChipEstado></TableCell>
								<TableCell sx={celda}>{numero(e.fichas)}</TableCell>
								<TableCell sx={celda}>{pesos(e.monto)}</TableCell>
								<TableCell sx={{ color: colores.texto2, whiteSpace: 'nowrap' }}>Sin registro</TableCell>
								<TableCell />
							</TableRow>
						) : (
							<TableRow key={e.id_entrega} hover sx={filaSolida}>
								<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap' }}>{mes(e.mes, () => onAbrir(e.id_entrega))}<Nota>{folios(e)}</Nota></TableCell>
								<TableCell>
									<ChipEstado tipo={enQueVa(e)[0]}>{enQueVa(e)[1]}</ChipEstado>
									{e.estado !== 'cancelada' && !e.haciendo && e.listas < e.fichas && <Nota>PDF listos: {numero(e.listas)} de {numero(e.fichas)}</Nota>}
									{e.solicitud && <Typography sx={{ fontSize: letra.nota, color: colores.aviso }}>{e.solicitud.quien} pidió {e.solicitud.tipo === 'reapertura' ? 'reabrirla' : 'cancelarla'}</Typography>}
								</TableCell>
								<TableCell sx={celda}>{numero(e.fichas)}</TableCell>
								<TableCell sx={celda}>{pesos(e.monto)}</TableCell>
								<TableCell sx={{ whiteSpace: 'nowrap', ...tnum }}>{e.estado === 'cancelada' ? '' : `${numero(e.firmadas)} de ${numero(e.fichas)}`}</TableCell>
								<TableCell>{e.quien}<Nota>{cuandoFue(e.creado_en).split(' ')[0]}</Nota></TableCell>
							</TableRow>
						)))}
					</TableBody>
				</Table>
			</TableContainer>
			{data.anteriores.length > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1.5 }}>{data.anteriores.length === 1 ? 'El mes que dice' : 'Los meses que dicen'} “Ya se entregó” {data.anteriores.length === 1 ? 'se entregó' : 'se entregaron'} antes de empezar a usar esta pantalla. Sus fichas se ven tal como se entregaron.</Typography>}
		</Tarjeta>
	)
}
Entregas.propTypes = { ctx: PropTypes.object.isRequired, onAbrir: PropTypes.func.isRequired, onAnterior: PropTypes.func.isRequired }

export default Entregas
