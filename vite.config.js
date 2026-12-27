import { defineConfig, loadEnv } from 'vite'
import process from 'node:process'
import react from '@vitejs/plugin-react'
import { validateProductionUrls } from './scripts/production-config.mjs'

// Solo para `npm run dev`. `@mui/icons-material/X` y los archivos sueltos de `@mui/system` son CommonJS
// y obligan a Vite 4 a inicializar MUI "bajo demanda"; su empaquetador a veces omite una inicialización y
// la página queda en blanco ("styled_default is not a function"). Aquí se toman sus gemelos ESM: es el
// mismo código de la misma versión. La web compilada no usa estos alias.
const MUI_ESM_EN_DESARROLLO = [
  { find: /^@mui\/icons-material\/(?!esm\/)(.+)$/, replacement: '@mui/icons-material/esm/$1' },
  { find: /^@mui\/system\/(?!esm(?:\/|$))(.+)$/, replacement: '@mui/system/esm/$1' },
]

export default defineConfig(({ mode, command }) => {
  if (command === 'build' && mode === 'production') {
    validateProductionUrls(loadEnv(mode, process.cwd(), 'VITE_'))
  }
  return {
    plugins: [react()],
    resolve: { alias: command === 'serve' ? MUI_ESM_EN_DESARROLLO : [] },
  }
})
