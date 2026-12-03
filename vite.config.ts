import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base 可由 VITE_BASE 覆盖：
//   GitHub Pages（站点在 /kubydemo/ 根）→ VITE_BASE=/  由 CI 注入
//   本地 dev（跑在 /kuby/）            → 默认 /kuby/
const base = (process.env.VITE_BASE as string) || '/kuby/'

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
})