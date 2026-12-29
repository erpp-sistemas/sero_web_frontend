import { useState, useEffect, useRef } from "react"
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom"
import { CssBaseline, ThemeProvider } from "@mui/material"
import { useMode } from "./theme"
import { LocalizationProvider } from '@mui/x-date-pickers'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { esES } from '@mui/x-date-pickers/locales'
import 'dayjs/locale/es'
import { useSelector, useDispatch } from 'react-redux'
import { verifyTokenRequest } from "./api/auth"
import Armazon from "./components/armazon/Armazon"
import VariablesTema from "./tema/VariablesTema" // S13
import ProveedorModo from "./tema/ProveedorModo" // S13-1b
import Login from './scenes/login'
import Carga from './components/carga/Carga' // S21
import { pagina } from './components/carga/pagina'
import Cookies from 'js-cookie'
import { AVISOS, EVENTO_SESION_TERMINADA, anotarFin, guardarDestino, leerFin, olvidarDestino } from './hooks/sesion' // S20
import { logoutUser } from './features/user/userSlice'
import { rutaDeInicio } from './hooks/rutaInicio' // S19
import { initializeWebSocket } from './config/WebSocketManager'
import { submenuAccessLogRequest } from './api/submenu'

// S21: cada pantalla se descarga al abrirla. Solo el inicio de sesión y el armazón van en el primer archivo.
const PublicServices = pagina(() => import('./scenes/public-services'))
const Support = pagina(() => import('./scenes/support'))
const Dashboard = pagina(() => import('./scenes/dashboard-direccion'))
const Team = pagina(() => import('./scenes/team'))
const Invoices = pagina(() => import('./scenes/invoices'))
const Contacts = pagina(() => import('./scenes/contacts'))
const Bar = pagina(() => import('./scenes/bar'))
const Form = pagina(() => import('./scenes/form'))
const MobileForms = pagina(() => import('./scenes/mobile-forms'))
const MobileCatalogs = pagina(() => import('./scenes/mobile-catalogs'))
const Line = pagina(() => import('./scenes/line'))
const Pie = pagina(() => import('./scenes/pie'))
const FAQ = pagina(() => import('./scenes/faq'))
const Geography = pagina(() => import('./scenes/geography'))
const Calendar = pagina(() => import('./scenes/calendar/calendar'))
const Home = pagina(() => import('./scenes/home'))
const MapList = pagina(() => import('./scenes/maps'))
const Map = pagina(() => import('./scenes/map'))
const WorkAssignment = pagina(() => import('./scenes/assignment'))
const DashboardCoordinator = pagina(() => import('./scenes/dashboard-coordinacion'))
const Geocoding = pagina(() => import('./scenes/geocoding'))
const Usuarios = pagina(() => import('./scenes/usuarios')) // S02-H2.4
const EditarUsuario = pagina(() => import('./scenes/usuarios/EditarUsuario')) // S02-H2.4
const RolesPermisos = pagina(() => import('./scenes/roles-permisos')) // S02-H2.6
const ConfiguracionMenu = pagina(() => import('./scenes/configuracion-menu')) // S07-d
const Configuracion = pagina(() => import('./scenes/configuracion')) // S07-e
const ConfiguracionAvisos = pagina(() => import('./scenes/configuracion-avisos')) // S20-c
const PlazasServicios = pagina(() => import('./scenes/plazas-servicios')) // S02-H2.5
const Operacion = pagina(() => import('./scenes/operacion')) // S05-H5.1
const Dispositivos = pagina(() => import('./scenes/dispositivos'))
const Seguimiento = pagina(() => import('./scenes/seguimiento'))
const Sos = pagina(() => import('./scenes/sos'))
const DetalleGestorOperacion = pagina(() => import('./scenes/operacion/gestor')) // S05-H5.2
const CompletarOperacion = pagina(() => import('./scenes/operacion/completar')) // S22-c
const DescargasOperacion = pagina(() => import('./scenes/operacion/descargas')) // S05-H5.5
const DesempenoOperacion = pagina(() => import('./scenes/operacion/desempeno')) // S05-H5.6
const DesempenoGestorOperacion = pagina(() => import('./scenes/operacion/desempenoGestor')) // S05-H5.6
const FotosVisitasOperacion = pagina(() => import('./scenes/operacion/fotos')) // S05-H5.16
const UbicacionesControlOperacion = pagina(() => import('./scenes/operacion/ubicacionesControl')) // S05-H5.9
const CambiosOperacion = pagina(() => import('./scenes/operacion/cambios')) // S05-H5.13 (desde 2026-12-10 redirige a la Auditoría de evidencia)
const AuditoriaEvidencia = pagina(() => import('./scenes/administracion/auditoriaEvidencia')) // 2026-12-10
const PosicionesPredios = pagina(() => import('./scenes/operacion/posiciones')) // S05-H5.14
const PagosValidosBeta = pagina(() => import('./scenes/pagos-validos-beta')) // S06
const TableroGerente = pagina(() => import('./scenes/tableros/gerente')) // S08-b
const Asistencia = pagina(() => import('./scenes/asistencia')) // S14-a1
const CuentaBeta = pagina(() => import('./scenes/cuenta-beta')) // S16
const FichaCuenta = pagina(() => import('./scenes/cuenta-beta/Ficha')) // S16
const AsignacionBeta = pagina(() => import('./scenes/asignacion')) // S15
const FichasBeta = pagina(() => import('./scenes/fichas-beta')) // S18
const Inicio = pagina(() => import('./scenes/inicio')) // S19
const MiCuenta = pagina(() => import('./scenes/mi-cuenta')) // S20
const PersonaAsistencia = pagina(() => import('./scenes/asistencia/persona')) // S14-a1
const MiAsistencia = pagina(() => import('./scenes/asistencia/mia')) // S14-a1
const TableroDireccion = pagina(() => import('./scenes/tableros/direccion')) // S08-e
const WorkAttendance = pagina(() => import('./scenes/work-attendance'))
const AccountHistory = pagina(() => import('./scenes/account-history'))
const ValidPayment = pagina(() => import('./scenes/valid-payment'))
const CoordinationDashboard = pagina(() => import('./scenes/coordination-dashboard'))
const TrafficLight = pagina(() => import('./scenes/traffic-light'))
const SurveyReport = pagina(() => import('./scenes/survey-report'))
const Records = pagina(() => import('./scenes/records'))
const RecordsBackup = pagina(() => import('./scenes/records-backup'))
const RecordsImpression = pagina(() => import('./scenes/records-impression'))
const Inventory = pagina(() => import('./scenes/inventory'))
const ManagerDashboard = pagina(() => import('./scenes/manager-dashboard'))
const PhotoManagement = pagina(() => import('./scenes/photo-management'))
const DirectionDashboard = pagina(() => import('./scenes/direction-dashboard'))
const Individual = pagina(() => import('./scenes/inventory/individual'))
const Credict = pagina(() => import('./scenes/credit'))
const TestRh = pagina(() => import('./scenes/rh-test'))
const ReportsTestRH = pagina(() => import('./scenes/rerports-test-rh'))
const Lektor = pagina(() => import('./scenes/lektor'))
const Managements = pagina(() => import('./scenes/managements'))
const AssignmentManager = pagina(() => import('./scenes/assignment-management'))
const AccountDetails = pagina(() => import('./scenes/account-details'))
const CitizenAttentionAppointments = pagina(() => import('./scenes/citizen-attention-appointments'))
const InventoryList = pagina(() => import('./scenes/inventory-list'))
const NewInventory = pagina(() => import('./scenes/new-inventory'))
const ResponsiveGenerator = pagina(() => import('./scenes/responsive-generator'))
const ResponsiveGeneratorInitial = pagina(() => import('./scenes/responsive-generator-initial'))
const ReturnGenerator = pagina(() => import('./scenes/return-generator'))
const VerificationResponsive = pagina(() => import('./scenes/verification-responsiva'))
const Chat = pagina(() => import('./scenes/chat-support'))
const HomeCoordination = pagina(() => import('./scenes/home-coordination'))
const PaymentValidation = pagina(() => import('./scenes/payment-validation'))
const CoordinationMonitor = pagina(() => import('./scenes/coordinator-monitor'))
const InventoryMonitor = pagina(() => import('./scenes/inventory-monitor'))

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [theme] = useMode()
  const [checkingAuth, setCheckingAuth] = useState(true)
  let location = useLocation()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector((state) => state.user);
  const contexto = useSelector((state) => state.contexto) // S20: la plaza con la que se trabajaba, para regresar con ella

  useEffect(() => {
    checkLogin()
  }, [])

  useEffect(() => {
    SubmenuAccessLog(location.pathname)
    // console.log(location.pathname)
  }, [location.pathname])

  const SubmenuAccessLog = async (menu) => {
    try {
      const submenu_access_data = {
        username: user.username,
        menu_name: menu
      };

      await submenuAccessLogRequest(submenu_access_data);

    } catch (error) {
      console.error('Error fetching data:', error)
    }
  }

  useEffect(() => {
    initializeWebSocket(dispatch);
  }, [dispatch]);

  // S20: la sesión terminó sin que la persona saliera (venció o se cerró desde otro equipo), o salió en otra pestaña. Se guarda dónde
  // estaba y se le lleva al inicio de sesión, que dice por qué.
  const dondeEstaba = useRef(null) // lo de esta pantalla, para guardarlo si la sesión termina
  dondeEstaba.current = { ruta: `${location.pathname}${location.search}`, persona: user.user_id, contexto }
  const terminada = useRef(false) // el destino ya quedó decidido: no lo guarda otra vez el efecto de abajo
  useEffect(() => {
    const cerrarAqui = ({ motivo, aviso }) => {
      terminada.current = true
      if (motivo === 'salio') olvidarDestino()
      else guardarDestino({ ...dondeEstaba.current, aviso })
      dispatch(logoutUser())
      setIsAuthenticated(false)
    }
    const terminar = ({ detail }) => {
      if (!localStorage.getItem('token')) return // ya se atendió: varias peticiones fallan a la vez
      anotarFin(detail)
      localStorage.removeItem('token')
      localStorage.removeItem('selectedMenu')
      Cookies.remove('token')
      cerrarAqui(detail)
    }
    // Otra pestaña quitó el token: salió la persona, o esa pestaña se enteró primero de que la sesión terminó.
    const enOtraPestana = (e) => {
      if (e.key === 'token' && !e.newValue && isAuthenticated) cerrarAqui(leerFin() ?? { motivo: 'salio' })
    }
    window.addEventListener(EVENTO_SESION_TERMINADA, terminar)
    window.addEventListener('storage', enOtraPestana)
    return () => {
      window.removeEventListener(EVENTO_SESION_TERMINADA, terminar)
      window.removeEventListener('storage', enOtraPestana)
    }
  }, [isAuthenticated, dispatch])

  async function checkLogin() {
    const token = localStorage.getItem('token')

    if (!token) {
      setIsAuthenticated(false)
      setCheckingAuth(false)
      return
    }

    try {
      const res = await verifyTokenRequest(token)

      if (!res.data) {
        setIsAuthenticated(false)
      } else {
        setIsAuthenticated(true)
      }

    } catch (error) {
      setIsAuthenticated(false)
    } finally {
      setCheckingAuth(false)
    }
  }

  useEffect(() => {
    let vigente = true
    if (!checkingAuth) {
      if (!isAuthenticated && location.pathname !== '/') {
        // S20: se llegó aquí por un enlace o al recargar con la sesión vencida
        // (sin token no se sabe de quién es: el enlace le sirve a quien entre).
        if (!terminada.current) guardarDestino(localStorage.getItem('token') ? { ...dondeEstaba.current, aviso: AVISOS.vencida } : { ruta: dondeEstaba.current.ruta, aviso: AVISOS.enlace })
        terminada.current = false
        navigate('/')
      } else if (isAuthenticated && location.pathname === '/') {
        rutaDeInicio().then((ruta) => { if (vigente) navigate(ruta) }) // S19: /inicio con su permiso; si no, /home
      }
    }
    return () => { vigente = false }
  }, [isAuthenticated, navigate, location.pathname, checkingAuth])

  if (checkingAuth) {
    return null
  }

  return (
    <LocalizationProvider
      dateAdapter={AdapterDayjs}
      localeText={esES.components.MuiLocalizationProvider.defaultProps.localeText}
      adapterLocale="es"
    >
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <VariablesTema />
          <ProveedorModo>
          <Routes>
            <Route path="/" element={<Login setLogin={setIsAuthenticated} />} />
            {isAuthenticated && (
              <Route
                path="*"
                element={
                  <Armazon>
                    <Carga>
                      <Routes>
                        <Route path="/home" element={
                          user.profile === 'Coordinador' ? <HomeCoordination /> : <Home />
                        } />
                        <Route path="/dashboard-direccion" element={<Dashboard setLogin={setIsAuthenticated} />} />
                        <Route path="/team" element={<Team />} />
                        <Route path="/contacts" element={<Contacts />} />
                        <Route path="/invoices" element={<Invoices />} />
                        <Route path="/form" element={<Form />} />
                        <Route path="/formularios-moviles" element={<MobileForms />} />
                        <Route path="/catalogos-formularios" element={<MobileCatalogs />} />
                        <Route path="/bar" element={<Bar />} />
                        <Route path="/pie" element={<Pie />} />
                        <Route path="/line" element={<Line />} />
                        <Route path="/faq" element={<FAQ />} />
                        <Route path="/calendar" element={<Calendar />} />
                        <Route path="/geography" element={<Geography />} />
                        {/* S02-H2.4: pantallas viejas de usuarios reemplazadas por /usuarios; las rutas viejas redirigen */}
                        <Route path="/new-user" element={<Navigate to="/usuarios/nuevo" replace />} />
                        <Route path="/map-list" element={<MapList />} />
                        <Route path="/map/:place_id" element={<Map />} />
                        <Route path="/roles" element={<Navigate to="/roles-y-permisos" replace />} />
                        <Route path="/roles-y-permisos" element={<RolesPermisos />} />
                        <Route path="/configuracion" element={<Configuracion />} />
                        <Route path="/configuracion/menu" element={<ConfiguracionMenu />} />
                        <Route path="/configuracion/avisos" element={<ConfiguracionAvisos />} />
                        {/* S07-e: Manuales (página vacía) y "Maintenance" se retiraron */}
                        <Route path="/maintenance" element={<Navigate to="/configuracion" replace />} />
                        <Route path="/manuals" element={<Navigate to="/configuracion" replace />} />
                        <Route path="/assignment" element={<WorkAssignment />} />
                        <Route path="/dashboard-coordinator" element={<DashboardCoordinator />} />
                        <Route path="/geocoding" element={<Geocoding />} />
                        <Route path="/valid-payment" element={<ValidPayment />} />
                        {/* S02-H2.5: Plazas, Servicios, Procesos y Tareas viejas reemplazadas por /plazas-servicios; las rutas viejas redirigen */}
                        <Route path="/plazas-servicios" element={<PlazasServicios />} />
                        {/* S05-H5.1: Operación (beta) › Hoy en campo */}
                        <Route path="/operacion" element={<Operacion />} />
                        <Route path="/dispositivos" element={<Dispositivos />} />
                        <Route path="/seguimiento" element={<Seguimiento />} />
                        <Route path="/sos" element={<Sos />} />
                        <Route path="/soporte" element={<Support />} />
                        <Route path="/servicios-publicos" element={<PublicServices />} />
                        <Route path="/operacion/gestor/:id_usuario" element={<DetalleGestorOperacion />} />
                        <Route path="/operacion/descargas" element={<DescargasOperacion />} />
                        <Route path="/operacion/completar" element={<CompletarOperacion />} />
                        <Route path="/operacion/desempeno" element={<DesempenoOperacion />} />
                        <Route path="/operacion/desempeno/gestor/:id_usuario" element={<DesempenoGestorOperacion />} />
                        <Route path="/operacion/fotos" element={<FotosVisitasOperacion />} />
                        <Route path="/operacion/fotos/carga" element={<Navigate to="/operacion/fotos?pestana=archivos" replace />} />
                        <Route path="/operacion/ubicaciones/control" element={<UbicacionesControlOperacion />} />
                        <Route path="/operacion/cambios" element={<CambiosOperacion />} />
                        <Route path="/administracion/auditoria-evidencia" element={<AuditoriaEvidencia />} />
                        <Route path="/operacion/posiciones" element={<PosicionesPredios />} />
                        <Route path="/pagos-validos-beta" element={<PagosValidosBeta />} />
                        <Route path="/tablero/gerente" element={<TableroGerente />} />
                        <Route path="/tablero/direccion" element={<TableroDireccion />} />
                        <Route path="/asistencia-beta" element={<Asistencia />} />
                        <Route path="/asistencia-beta/persona/:id" element={<PersonaAsistencia />} />
                        <Route path="/mi-asistencia" element={<MiAsistencia />} />
                        <Route path="/cuenta" element={<CuentaBeta />} />
                        <Route path="/asignacion" element={<AsignacionBeta />} />
                        <Route path="/fichas-beta" element={<FichasBeta />} />
                        <Route path="/inicio" element={<Inicio />} />
                        <Route path="/mi-cuenta" element={<MiCuenta />} />
                        <Route path="/cuenta/:cuenta" element={<FichaCuenta />} />
                        <Route path="/task" element={<Navigate to="/plazas-servicios" replace />} />
                        <Route path="/service" element={<Navigate to="/plazas-servicios" replace />} />
                        <Route path="/process" element={<Navigate to="/plazas-servicios" replace />} />
                        {/* S07-e: la pantalla vieja de Menú (editaba db_prueba) se retiró */}
                        <Route path="/menu" element={<Navigate to="/configuracion/menu" replace />} />
                        <Route path="/permission" element={<Navigate to="/roles-y-permisos" replace />} />
                        <Route path="/places" element={<Navigate to="/plazas-servicios" replace />} />
                        <Route path="/users-list" element={<Navigate to="/usuarios" replace />} />
                        <Route path="/user-new" element={<Navigate to="/usuarios/nuevo" replace />} />
                        <Route path="/usuarios" element={<Usuarios />} />
                        <Route path="/usuarios/nuevo" element={<EditarUsuario />} />
                        <Route path="/usuarios/:id" element={<EditarUsuario />} />
                        <Route path="/account-history" element={<AccountHistory />} />
                        <Route path="/work-attendance" element={<WorkAttendance />} />
                        <Route path="/coordination-dashboard" element={<CoordinationDashboard />} />
                        <Route path="/survey-report" element={<SurveyReport />} />
                        <Route path="/traffic-light" element={<TrafficLight />} />
                        {/* <Route path="/debt-record" element={<DebtRecord />} /> */}
                        <Route path="/records" element={<Records />} />
                        <Route path="/backup" element={<RecordsBackup />} />
                        <Route path="/impresion" element={<RecordsImpression />} />
                        <Route path="/vehiculos" element={<Inventory />} />
                        <Route path="/manager-dashboard" element={<ManagerDashboard />} />
                        <Route path="/photo-management" element={<PhotoManagement />} />
                        <Route path="/direction-dashboard" element={<DirectionDashboard />} />
                        <Route path="/vehiculos/:vehicleNumber" element={<Individual />} />
                        <Route path="/credit" element={<Credict />} />
                        <Route path="/test-rh" element={<TestRh />} />
                        <Route path="/reports-test-rh" element={<ReportsTestRH />} />
                        <Route path="/lektor" element={<Lektor />} />
                        <Route path="/managements" element={<Managements />} />
                        <Route path="/assignment-manager" element={<AssignmentManager />} />
                        <Route path="/account-details" element={<AccountDetails />} />
                        <Route path="/citizen-attention-appointments" element={<CitizenAttentionAppointments />} />
                        <Route path="/inventory-list" element={<InventoryList />} />
                        <Route path="/new-inventory" element={<NewInventory />} />
                        <Route path="/responsive-generator" element={<ResponsiveGenerator />} />
                        <Route path="/responsive-generator-initial" element={<ResponsiveGeneratorInitial />} />
                        <Route path="/return-generator" element={<ReturnGenerator />} />
                        <Route path="/verification-responsiva" element={<VerificationResponsive />} />
                        <Route path="/chat-support" element={<Chat />} />
                        <Route path="/home-coordination" element={<HomeCoordination />} />
                        <Route path="/payment-validation" element={<PaymentValidation />} />
                        <Route path="/coordinator-monitor" element={<CoordinationMonitor />} />
                        <Route path="/inventory-monitor" element={<InventoryMonitor />} />
                      </Routes>
                    </Carga>
                  </Armazon>
                }
              />
            )}
          </Routes>
          </ProveedorModo>
        </ThemeProvider>
    </LocalizationProvider>
  );
}

export default App;
