// Registro de accesos por pantalla (menu_access_log). S07-e: las funciones de la pantalla vieja de Menú se retiraron.
import axios from './axios'

export const submenuAccessLogRequest = (submenu_access) => axios.post(`/SubmenuAccessLog`, submenu_access)
