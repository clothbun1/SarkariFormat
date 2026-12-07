import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (
            /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(
              id
            )
          ) {
            return "vendor-react";
          }
          if (/[\\/]node_modules[\\/]pdfjs-dist[\\/]/.test(id)) {
            return "vendor-pdfjs";
          }
          if (/[\\/]node_modules[\\/](pdf-lib|@pdf-lib)[\\/]/.test(id)) {
            return "vendor-pdflib";
          }
          return "vendor";
        },
      },
    },
  },
});
