import express from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { config } from "./config.js";
import { chat } from "./routes/chat.js";
import { data } from "./routes/data.js";
import { voice } from "./routes/voice.js";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "microphone=(self)");
  next();
});

// Jeton d'accès optionnel (recommandé si HOST n'est pas 127.0.0.1).
app.use("/api", (req, res, next) => {
  if (!config.accessToken) return next();
  const got = Buffer.from(req.get("x-jarvis-token") ?? "");
  const want = Buffer.from(config.accessToken);
  if (got.length === want.length && crypto.timingSafeEqual(got, want)) return next();
  res.status(401).json({ error: "Jeton d'accès requis." });
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api", chat);
app.use("/api", data);
app.use("/api", voice);

// En production, le serveur sert aussi l'interface compilée.
if (fs.existsSync(config.webDist)) {
  app.use(express.static(config.webDist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(config.webDist, "index.html")));
}

app.listen(config.port, config.host, () => {
  console.log(`\n  J.A.R.V.I.S. en ligne → http://${config.host}:${config.port}\n`);
  if (config.host !== "127.0.0.1" && config.host !== "localhost" && !config.accessToken) {
    console.warn("  ⚠  Le serveur écoute sur le réseau sans JARVIS_ACCESS_TOKEN. Définissez-en un.\n");
  }
});
