import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import stylex from '@stylexjs/unplugin';

const crossOriginIsolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
};

export default defineConfig({
  plugins: [
    stylex.vite({
      useCSSLayers: true,
      dev: process.env.NODE_ENV !== 'production',
    }),
    react(),
    tailwindcss(),
  ],
  server: {
    port: 5173,
    headers: crossOriginIsolationHeaders,
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  preview: {
    headers: crossOriginIsolationHeaders,
  },
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/@google/model-viewer')) {
            return 'vendor-model-viewer';
          }
          if (id.includes('node_modules/three')) {
            return 'vendor-three';
          }
          if (id.includes('node_modules/jspdf')) {
            return 'vendor-pdf';
          }
          if (id.includes('node_modules/html2canvas')) {
            return 'vendor-canvas';
          }
          if (id.includes('node_modules/jszip') || id.includes('node_modules/gifenc')) {
            return 'vendor-archive';
          }
          if (id.includes('node_modules/@ffmpeg')) {
            return 'vendor-ffmpeg';
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/@tanstack/react-query') ||
            id.includes('node_modules/zustand')
          ) {
            return 'vendor-core';
          }
          return undefined;
        },
      },
    },
  },
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    include: ['@google/model-viewer', 'lucide-react', 'qrcode.react'],
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
  },
});
