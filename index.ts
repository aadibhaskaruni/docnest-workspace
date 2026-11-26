import { createApp } from "./server/_core/app";

// Vercel's Express runtime invokes this application for incoming requests.
// The build output is bundled into the function so the same app also serves the SPA.
const app = createApp({ serveFrontend: true });

export default app;
