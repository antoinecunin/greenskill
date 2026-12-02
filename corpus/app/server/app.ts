import { Hono } from "hono";
import { donations } from "./donations";
import { events } from "./events";
import { exports } from "./exports";
import { items } from "./items";
import { journal } from "./journal";
import { stats } from "./stats";

/** API de la recyclerie. Toutes les routes sont sous /api. */
export const app = new Hono()
  .basePath("/api")
  .get("/health", (c) => c.json({ ok: true }))
  .route("/items", items)
  .route("/donations", donations)
  .route("/events", events)
  .route("/stats", stats)
  .route("/exports", exports)
  .route("/journal", journal)
  .notFound((c) => c.json({ error: "Adresse inconnue" }, 404));
