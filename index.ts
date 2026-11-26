import express from "express";
import { createApp } from "./server/_core/app";

// Vercel detects this direct Express app and runs it as a serverless function.
const app = express();
createApp({ app, serveFrontend: true });

export default app;
