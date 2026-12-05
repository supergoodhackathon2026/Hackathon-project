import {defineConfig} from "vite";
export default defineConfig({base:"./",build:{outDir:"dist/identity-preview",rollupOptions:{input:"src/simulations/identity/preview.html"}}});
