import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import process from "node:process";

const host = process.env.TAURI_DEV_HOST;

/**
 * Tauri expects a fixed dev port. Vendor chunks are split so the app's own
 * incremental build stays small; everything is read from the local bundle, so
 * the web-app size heuristic is not a meaningful budget here.
 */
export default defineConfig({
  plugins: [solid()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: "ws", host, port: 1421 } : undefined,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  build: {
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      checks: { bundlerTimings: false },
      output: {
        codeSplitting: {
          groups: [
            { name: "dockview", test: /node_modules[\\/]dockview/ },
            { name: "kobalte", test: /node_modules[\\/]@kobalte/ },
          ],
        },
      },
    },
  },
});
