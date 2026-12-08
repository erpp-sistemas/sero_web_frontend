import { defineConfig, loadEnv } from 'vite'
import process from 'node:process'
import react from '@vitejs/plugin-react'
import { validateProductionUrls } from './scripts/production-config.mjs'

export default defineConfig(({ mode, command }) => {
  if (command === 'build' && mode === 'production') {
    validateProductionUrls(loadEnv(mode, process.cwd(), 'VITE_'))
  }
  return { plugins: [react()] }
})
