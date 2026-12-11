import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" — działa na Vercel/Netlify i GitHub Pages bez zmian
export default defineConfig({ plugins: [react()], base: "./" });
