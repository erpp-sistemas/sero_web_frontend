// S18 Fichas (beta) › Completar: arreglar lo que le falta a una ficha desde su renglón. Abre directo el diálogo que toca (fotos, ubicación de la visita o
// posición del predio): los mismos de Pagos válidos (beta) y Operación, con sus permisos, motivos y bitácoras. Aquí no se guarda nada por otro camino.
import { useMemo, useState } from 'react'
import { pagosBetaRevisionRequest } from '../../api/pagosValidosBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import DialogoAjusteFoto from '../operacion/componentes/DialogoAjusteFoto'
import DialogoDeshacer from '../operacion/componentes/DialogoDeshacer'
import DialogoUbicacion from '../operacion/componentes/DialogoUbicacion'
import { cambioHecho } from '../operacion/componentes/porCompletar'
import DialogoPosicion from '../pagos-validos-beta/DialogoPosicion'

export const PERMISO = { foto: ['operacion_fotos', 'create'], ubicacion: ['operacion_ubicacion', 'create'], posicion: ['predio_posicion', 'update'] }

// filtros = el cálculo del mes. onCambio: se guardó algo. onRevision(f): esa cuenta se ve completa (hay otra fachada que se puede usar).
// Devuelve { abrir(f, que, tipo), abriendo (cuenta), hecho: { cuenta?, texto, deshacer? } | { error }, olvidar, dialogo }.
const useArreglo = ({ filtros, onCambio, onRevision }) => {
	const [abriendo, setAbriendo] = useState(null)
	const [abierto, setAbierto] = useState(null) // { f, que, datos, pedido }
	const [deshace, setDeshace] = useState(null)
	const [hecho, setHecho] = useState(null)
	const contexto = useMemo(() => ({ idPlaza: filtros.idPlaza, idServicio: filtros.idServicio }), [filtros.idPlaza, filtros.idServicio])
	const leer = async (f) => (await pagosBetaRevisionRequest(filtros, f.cuenta, f.fecha_gestion)).data
	const deOperacion = (datos) => ({ ...contexto, idProceso: datos.gestion.id_proceso })

	const abrir = async (f, que, tipo) => {
		setAbriendo(f.cuenta)
		setHecho(null)
		try {
			const datos = await leer(f)
			if (que !== 'posicion' && !datos.visita) { setHecho({ error: 'No puedes corregir esta visita: su gestor no está a tu cargo.' }); return } // R-30
			if (que === 'foto' && !(datos.visita.puede_fecha?.ok && datos.puede_fotos?.agregar)) { setHecho({ error: datos.visita.puede_fecha?.motivo ?? 'No tienes permiso para agregar fotos a esta visita.' }); return }
			if (tipo === 'fachada' && datos.fachadas_pasadas?.length && datos.puede?.copiar_fachada) { onRevision(f); return }
			setAbierto({ f, que, datos, pedido: que === 'foto' ? { accion: 'agregar', visita: datos.visita, tipoSugerido: tipo } : { visita: datos.visita, accion: 'corregir' } })
		} catch (e) {
			setHecho({ error: mensajeDeError(e, 'No se pudo abrir la cuenta.') })
		} finally {
			setAbriendo(null)
		}
	}
	const guardado = async (dicho) => {
		const texto = dicho.replace(/ Puedes deshacerlo desde el historial( de la visita)?\./, '') // aquí se deshace en el mismo aviso
		const { f, que } = abierto
		setAbierto(null)
		setHecho({ cuenta: f.cuenta, texto })
		onCambio()
		if (que === 'posicion') { setHecho({ cuenta: f.cuenta, texto, deshacer: () => abrir(f, 'posicion') }); return } // ese diálogo trae su propio "Deshacer"
		try {
			const datos = await leer(f)
			const cambio = cambioHecho(datos.visita, que)
			if (cambio) setHecho({ cuenta: f.cuenta, texto, deshacer: () => setDeshace({ datos, pedido: { cambio, cuenta: f.cuenta, visita: datos.visita } }) })
		} catch { /* sin el historial no sale el botón; sigue en la revisión de la cuenta */ }
	}
	const dialogo = (
		<>
			{abierto?.que === 'foto' && <DialogoAjusteFoto pedido={abierto.pedido} contexto={deOperacion(abierto.datos)} idUsuario={abierto.datos.visita.id_gestor} fecha={abierto.datos.visita.dia} pideComentario={Boolean(abierto.datos.visita.puede_fecha?.pide_comentario)} motivos={abierto.datos.motivos?.foto ?? []} onCerrar={() => setAbierto(null)} onHecho={guardado} />}
			{abierto?.que === 'ubicacion' && <DialogoUbicacion pedido={abierto.pedido} contexto={deOperacion(abierto.datos)} onCerrar={() => setAbierto(null)} onHecho={guardado} />}
			{abierto?.que === 'posicion' && <DialogoPosicion abierto contexto={contexto} predio={abierto.datos.predio} onCerrar={() => setAbierto(null)} onHecho={guardado} />}
			{deshace && <DialogoDeshacer pedido={deshace.pedido} contexto={deOperacion(deshace.datos)} motivos={deshace.datos.motivos?.deshacer ?? []} onCerrar={() => setDeshace(null)} onHecho={(texto) => { setDeshace(null); setHecho({ texto }); onCambio() }} />}
		</>
	)
	return { abrir, abriendo, hecho, olvidar: () => setHecho(null), dialogo }
}

export default useArreglo
