import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Vercel runs api/predict.js in production. This runs the same file during
// `npm run dev` and `npm run preview`, so the model works locally too.
function localApi() {
  const mount = (server) => {
    server.middlewares.use("/api/predict", async (req, res) => {
      const { default: handler } = await import("./api/predict.js");
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      try {
        req.body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      } catch {
        req.body = {};
      }
      res.status = (code) => {
        res.statusCode = code;
        return res;
      };
      res.json = (data) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(data));
      };
      await handler(req, res);
    });
  };
  return {
    name: "local-api",
    configureServer: mount,
    configurePreviewServer: mount,
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  if (env.LASSA_API_URL) process.env.LASSA_API_URL = env.LASSA_API_URL;

  return {
    plugins: [react(), tailwindcss(), localApi()],
  };
});
