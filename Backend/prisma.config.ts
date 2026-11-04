import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "./DB/schema.prisma",
  migrations: {
    path: "./DB/migrations",
    seed: "node DB/seed.js",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
