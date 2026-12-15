import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Vite configuration for the AWO Admin Portal.
 * See: https://vite.dev/config/
 */
export default defineConfig({
  // Enable React fast refresh/JSX transform and Tailwind CSS v4 Vite integration
  plugins: [react(), tailwindcss()],

  build: {
    // Raised above Vite's default 500 kB threshold because charting/UI vendor deps are bundled together
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Isolate third-party dependencies into a separate 'vendor' chunk for better browser caching
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        },
      },
    },
  },

  server: {
    // Proxy local `/api/*` requests to the backend server during development to avoid browser CORS issues.
    // Production deployments use the matching rewrite rule defined in `vercel.json`.
    proxy: {
      '/api': {
        target: 'https://disown-antihero-secluded.ngrok-free.dev/',
        changeOrigin: true,
        secure: false,
        headers: {
          'ngrok-skip-browser-warning': 'true',
        },
      },
    },

  },
});
// live: https://awo-api.mobileappdeveloperindia.com
// local:https://disown-antihero-secluded.ngrok-free.dev/