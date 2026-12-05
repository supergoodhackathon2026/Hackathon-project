import { defineConfig } from "vite";
export default defineConfig({
  base:"./",
  build:{outDir:"dist/contracts-preview",rollupOptions:{input:"contracts-preview.html"}},
});
