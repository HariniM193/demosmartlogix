import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const GATEWAY = 'http://localhost:8765'
// Auth service is accessed directly for RBAC (RbacController maps /auth/rbac,
// which is not reachable through the gateway's /api/auth/** route)
const AUTH_SERVICE = 'http://localhost:8081'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // RBAC endpoints — direct to auth service (not behind gateway strip)
      '/auth/rbac': { target: AUTH_SERVICE, changeOrigin: true },
      // Auth login/register/validate — through gateway (no StripPrefix)
      '/api/auth':  { target: GATEWAY, changeOrigin: true },
      // Business services — gateway applies StripPrefix=1
      '/manager-service':        { target: GATEWAY, changeOrigin: true },
      '/pricingrule-service':    { target: GATEWAY, changeOrigin: true },
      '/manifest-service':       { target: GATEWAY, changeOrigin: true },
      '/driver-service':         { target: GATEWAY, changeOrigin: true },
      '/carrieradapter-service': { target: GATEWAY, changeOrigin: true },
      '/carrier-service':        { target: GATEWAY, changeOrigin: true },
      '/reporting-service':      { target: GATEWAY, changeOrigin: true },
    },
  },
})
