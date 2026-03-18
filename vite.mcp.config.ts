import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@main': path.resolve(__dirname, 'src/main'),
      '@renderer': path.resolve(__dirname, 'src/renderer'),
      '@core': path.resolve(__dirname, 'src/core'),
      '@mcp': path.resolve(__dirname, 'src/mcp'),
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
  ssr: {
    noExternal: true,
  },
  build: {
    outDir: 'dist/mcp',
    emptyOutDir: false,
    ssr: path.resolve(__dirname, 'src/mcp/cli.ts'),
    rollupOptions: {
      external: [
        'fs',
        'os',
        'path',
        'net',
        'child_process',
        'module',
        'url',
      ],
      output: {
        entryFileNames: 'cli.mjs',
        format: 'es',
      },
    },
  },
});
