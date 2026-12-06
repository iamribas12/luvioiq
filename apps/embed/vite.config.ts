import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'LuvioIQEmbed',
      fileName: (format) => (format === 'iife' ? 'luvioiq-embed.js' : 'luvioiq-embed.esm.js'),
      formats: ['iife', 'es'],
    },
    minify: true,
  },
});
