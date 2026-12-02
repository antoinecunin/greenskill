import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Hono } from "hono";

/** Journal d'activité du local : qui a fait entrer ou avancer quoi, et quand. */
export interface JournalEntry {
  at: string;
  action: string;
  detail: string;
}

const file = process.env.JOURNAL_FILE ?? join(tmpdir(), `recyclerie-journal-${process.pid}.json`);
writeFileSync(file, "[]");

function readJournal(): JournalEntry[] {
  return JSON.parse(readFileSync(file, "utf8")) as JournalEntry[];
}

export function record(action: string, detail: string) {
  const entries = readJournal();
  entries.push({ at: new Date().toISOString(), action, detail });
  writeFileSync(file, JSON.stringify(entries));
}

/** Traces de mise au point, affichées seulement avec DEBUG=1. */
export function debug(message: string) {
  if (process.env.DEBUG !== "1") return;
  process.stderr.write(`[recyclerie] ${message}\n`);
}

export const journal = new Hono().get("/", (c) => c.json(readJournal().slice(-20).reverse()));
