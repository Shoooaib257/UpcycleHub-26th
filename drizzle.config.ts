import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  schemaFilter: ["upcycle"],
  migrations: { schema: "upcycle" },
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
