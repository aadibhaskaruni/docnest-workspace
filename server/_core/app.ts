import express, { type Express } from "express";
import { resolve } from "path";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";

export interface CreateAppOptions {
  app?: Express;
  serveFrontend?: boolean;
  frontendDirectory?: string;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = options.app ?? express();
  // Configure body parser with larger size limit for file uploads.
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  registerOAuthRoutes(app);
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  if (options.serveFrontend) {
    const frontendPath = resolve(process.cwd(), options.frontendDirectory ?? "dist/public");
    app.use(express.static(frontendPath));
    app.get("*", (_req, res) => res.sendFile(resolve(frontendPath, "index.html")));
  }

  return app;
}
