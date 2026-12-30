import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// port 5173 is the only origin the backend's CORS allows
export default defineConfig({ plugins: [react()], server: { port: 5173, strictPort: true } });
