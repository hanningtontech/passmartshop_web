import "dotenv/config";
import express from "express";
import cors from "cors";
import { COOKIE_NAME } from "../../shared/const";
import { createServer } from "http";
import net from "net";
import mysql from "mysql2/promise";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);
  // Always allow production storefront origins; CORS_ORIGIN can add more (comma-separated).
  const defaultCorsOrigins = [
    "https://passmartshop.com",
    "https://www.passmartshop.com",
    "https://passmartshop.web.app",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ];
  const envCorsOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((o) => o.trim()).filter(Boolean)
    : [];
  const corsOrigins = Array.from(new Set([...defaultCorsOrigins, ...envCorsOrigins]));
  app.use(
    cors({
      origin: corsOrigins,
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      credentials: true,
    })
  );
  // Lightweight auth logging: indicates whether the session cookie is present on incoming requests.
  app.use((req, _res, next) => {
    try {
      const cookieHeader = String(req.headers?.cookie || "");
      const hasCookieHeader = cookieHeader.length > 0;
      const hasSessionCookie = cookieHeader.includes(COOKIE_NAME);
      console.log("[Auth] incoming request", {
        method: req.method,
        url: req.url,
        hasCookieHeader,
        hasSessionCookie,
      });
    } catch (err) {
      console.error("[Auth] failed to read cookies", err);
    }
    next();
  });
  // tRPC API
  // Lightweight DB health endpoint for Render -> TiDB connectivity checks.
  app.get("/health/db", async (_req, res) => {
    if (!process.env.DATABASE_URL) {
      return res.status(500).json({ ok: false, error: "DATABASE_URL not set" });
    }

    try {
      const dbUrl = new URL(process.env.DATABASE_URL);
      const conn = await mysql.createConnection({
        host: dbUrl.hostname,
        port: Number(dbUrl.port || 3306),
        user: decodeURIComponent(dbUrl.username),
        password: decodeURIComponent(dbUrl.password || ""),
        database: dbUrl.pathname.replace(/^\//, ""),
        ssl: { rejectUnauthorized: true },
      });
      try {
        const [rows] = await conn.query("SELECT 1 AS ok");
        await conn.end();
        return res.json({ ok: true, rows });
      } catch (qErr) {
        await conn.end();
        return res.status(500).json({ ok: false, error: String(qErr) });
      }
    } catch (err) {
      return res.status(500).json({ ok: false, error: String(err) });
    }
  });

  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
