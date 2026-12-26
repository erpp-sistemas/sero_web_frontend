import ReactDOM from 'react-dom/client'
import './estilos' // S21: antes que todo, para que el orden de los estilos no dependa de qué pantalla se abra
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { PersistGate } from 'redux-persist/integration/react';
import { Provider } from 'react-redux'
import { store, persistor } from './redux/store'
import { instalarRenovacionDeFotos } from './utils/renovarFotosVencidas'

// S01-H1.6: si una foto del sistema deja de abrir (URL firmada vencida), se pide una nueva.
instalarRenovacionDeFotos()

ReactDOM.createRoot(document.getElementById('root')).render(
	<Provider store={store}>
		<PersistGate loading={null} persistor={persistor}>
			<BrowserRouter>
				<App />
			</BrowserRouter>
		</PersistGate>
	</Provider>
)
