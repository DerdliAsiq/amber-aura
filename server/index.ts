import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import { createApp } from "./app.js";
import { checkDb } from "./db.js";
import { ensureMemAdmin } from "./memory.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = createApp();
  const server = createServer(app);

  await ensureMemAdmin();
  const dbOk = process.env.DATABASE_URL ? await checkDb() : false;
  console.log(
    process.env.DATABASE_URL
      ? dbOk
        ? "DB: PostgreSQL bağlı"
        : "DB: bağlanılamadı, in-memory fallback aktif"
      : "DB: DATABASE_URL yok, in-memory fallback aktif",
  );

  // Serve static files from dist/public in production
  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  app.use(express.static(staticPath));

  // Handle client-side routing - serve index.html for all routes (API hariç)
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) {
      next();
      return;
    }
    res.sendFile(path.join(staticPath, "index.html"));
  });

  const port = Number(process.env.PORT ?? 4000);

  server.listen(port, () => {
    console.log(`API + Store running on http://localhost:${port}/`);
    console.log(`Health: http://localhost:${port}/api/health`);
  });
}

startServer().catch(console.error);
