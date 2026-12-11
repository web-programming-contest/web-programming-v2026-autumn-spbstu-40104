import {defineConfig, loadEnv} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY ?? 'http://127.0.0.1:8080',
          changeOrigin: false,
          secure: false,
        },
        '/health': {
          target: env.VITE_API_PROXY ?? 'http://127.0.0.1:8080',
          changeOrigin: false,
          secure: false,
        },
      },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.ts'],
    },
  };
});
