// S21: lo que se ve mientras llega la parte de una pantalla, y si no llega.
import { Component, Suspense } from 'react'
import PropTypes from 'prop-types'
import { useLocation } from 'react-router-dom'
import { Alert, Box, Button, Skeleton } from '@mui/material'
import { FalloDeCarga } from './pagina'
import TemaSero from '../../tema/TemaSero' // con la letra y los botones nuevos, también sobre las pantallas viejas

const EsqueletoPagina = () => (
	<Box aria-busy="true" aria-label="Cargando la pantalla" sx={{ px: { xs: 2, md: 3 }, py: 1 }}>
		<Skeleton width={260} height={36} />
		<Skeleton width={380} height={20} sx={{ maxWidth: '100%' }} />
		<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', mt: 2 }}>
			{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={88} />)}
		</Box>
		<Skeleton variant="rounded" height={320} sx={{ mt: 2 }} />
	</Box>
)

const Aviso = () => (
	<Box sx={{ px: { xs: 2, md: 3 }, py: 1 }}>
		<Alert severity="warning" action={<Button color="inherit" onClick={() => window.location.reload()}>Recargar</Button>}>
			No se pudo cargar esta pantalla. Puede que haya una versión nueva de SERO o que se haya ido la conexión.
		</Alert>
	</Box>
)

// Solo atiende las fallas de descarga: cualquier otro error sigue igual que antes.
class Limite extends Component {
	state = { error: null, ruta: this.props.ruta }
	static getDerivedStateFromError(error) { return { error } }
	static getDerivedStateFromProps({ ruta }, estado) { return ruta === estado.ruta ? null : { ruta, error: null } } // al ir a otra pantalla se vuelve a intentar
	render() {
		const { error } = this.state
		if (!error) return this.props.children
		if (!(error instanceof FalloDeCarga)) throw error
		return this.props.aviso === undefined ? <TemaSero><Aviso /></TemaSero> : this.props.aviso
	}
}
Limite.propTypes = { ruta: PropTypes.string.isRequired, aviso: PropTypes.node, children: PropTypes.node }

const Carga = ({ espera = <TemaSero><EsqueletoPagina /></TemaSero>, aviso, children }) => {
	const { pathname } = useLocation()
	return (
		<Limite ruta={pathname} aviso={aviso}>
			<Suspense fallback={espera}>{children}</Suspense>
		</Limite>
	)
}
Carga.propTypes = { espera: PropTypes.node, aviso: PropTypes.node, children: PropTypes.node }

export default Carga
