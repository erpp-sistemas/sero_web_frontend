// S07-e: las pantallas que la persona ve en su menú (las calcula Armazon.jsx), para la página Configuración.
import { createContext } from 'react'

export const ContextoPantallas = createContext({ pantallas: [], cargando: true, error: false })
