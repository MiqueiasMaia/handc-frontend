import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * The backend the dev server forwards `/api` to: `BACKEND_URL`, or the local default.
 * An IPv4 address, since the backend listens on `127.0.0.1`. The page and the API share
 * one origin in development, so the browser needs no CORS rule; the `/api` prefix is
 * removed on the way (the backend's routes are `/participants`, `/captures`).
 */
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://127.0.0.1:3000';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: BACKEND_URL, rewrite: (path) => path.replace(/^\/api/, '') },
    },
  },
});
