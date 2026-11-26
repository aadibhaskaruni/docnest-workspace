import express from "express";

const app = express();
let appPromise: Promise<ReturnType<typeof express>> | undefined;

app.use((req, res, next) => {
  if (req.path === "/api/health") {
    res.json({ status: "ok" });
    return;
  }

  appPromise ??= import("./server/_core/app")
    .then(({ createApp }) => createApp({ serveFrontend: true }));
  appPromise
    .then(application => application(req, res, next))
    .catch(error => {
      console.error("[Docnest] App initialization failed", error);
      res.status(500).json({
        error: "Application initialization failed",
        detail: error instanceof Error ? error.message : "Unknown startup error",
      });
    });
});

export default app;
