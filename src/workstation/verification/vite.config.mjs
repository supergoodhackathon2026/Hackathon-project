import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  build: { outDir: 'dist-workstation', rollupOptions: { input: fileURLToPath(new URL('../scene/preview.html', import.meta.url)) } }
});
