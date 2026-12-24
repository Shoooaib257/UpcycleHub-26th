import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createApp } from "./app";
import { clerkAuth } from "./auth";
import { connect } from "./db";

const production = process.env.NODE_ENV === "production";
const { DATABASE_URL, CLERK_SECRET_KEY } = process.env;
const demo = !production && !CLERK_SECRET_KEY;

if (production && (!DATABASE_URL || !CLERK_SECRET_KEY)) {
  throw new Error("DATABASE_URL and CLERK_SECRET_KEY must be set in production");
}
if (!demo && !DATABASE_URL) throw new Error("DATABASE_URL must be set when CLERK_SECRET_KEY is set");

const app = express();
// NODE_ENV is spelled out here so the production build drops demo mode, with its fake sign-in, from the bundle.
if (process.env.NODE_ENV !== "production" && demo) {
  const { createDemo } = await import("./demo");
  const { db, auth } = await createDemo(".data/pglite");
  app.use(createApp(db, auth));
} else {
  app.use(createApp(connect(DATABASE_URL!), clerkAuth(CLERK_SECRET_KEY!)));
}

const port = Number(process.env.PORT) || 5000;
const server = app.listen(port, "0.0.0.0", () => {
  console.log(`Upcycle Hub on http://localhost:${port}${demo ? " (demo mode: local database, no real accounts)" : ""}`);
});

if (process.env.NODE_ENV === "production") {
  const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({ server: { middlewareMode: true, hmr: { server } } });
  app.use(vite.middlewares);
}
