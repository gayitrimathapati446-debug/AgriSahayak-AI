import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_API_TARGET || `http://localhost:${env.PORT || 5000}`;
  const devPort = Number.parseInt(env.VITE_PORT || '5173', 10) || 5173;

  return {
    plugins: [react()],
    build: {
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('@tensorflow')) return 'vendor-tfjs';
              if (id.includes('lucide-react')) return 'vendor-icons';
              if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
                return 'vendor-react';
              }
              return 'vendor-misc';
            }
            if (id.includes('centralizedLocations')) {
              return 'data-india-villages';
            }
            if (id.includes('stateDistrictIndex')) {
              return 'data-india-districts';
            }
            return undefined;
          }
        }
      }
    },
    server: {
      host: true,
      port: devPort,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: false
        }
      }
    }
  };
});
