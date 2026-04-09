import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      // During local dev (npm run dev), proxy /stripe to localstripe
      "/stripe": {
        target: "http://localhost:8420",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/stripe/, ""),
      },
    },
  },
});
