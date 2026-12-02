import { Hono } from "hono";
import { db, transaction } from "./db";
import { debug, record } from "./journal";
import { type ItemRow, toItem } from "./model";
import { CATEGORY_CODES, STEP_LABELS } from "./reference";

const MAX_LINES = 1000;

const selectItems = db.prepare("SELECT * FROM items ORDER BY id");
const selectReferences = db.prepare("SELECT reference FROM items");
const addItem = db.prepare(
  `INSERT INTO items (reference, name, category, status, weight, price_cents, dimensions, tags, received_on)
   VALUES (?, ?, ?, 'arrive', ?, ?, '', '[]', ?)`,
);
const addArrival = db.prepare("INSERT INTO movements (item_id, step, moved_on) VALUES (?, 'arrive', ?)");

/** Protège une cellule qui contient un séparateur, un guillemet ou un saut de ligne. */
export function csvCell(value: string | number): string {
  const text = String(value);
  return /[;"\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export const exports = new Hono()
  .get("/inventory.csv", (c) => {
    const list = (selectItems.all() as unknown as ItemRow[]).map(toItem);
    debug(`export de l'inventaire : ${JSON.stringify(list)}`);
    let csv = "reference;nom;rayon;etape;poids;prix;dimensions;etiquettes\n";
    for (const item of list) {
      const size = item.dimensions;
      csv += `${item.reference};${csvCell(item.name)};${csvCell(item.categoryLabel)};${STEP_LABELS[item.status]};`;
      csv += `${item.weight};${item.price.toFixed(2)};`;
      csv += `${size ? `${size.width}x${size.depth}x${size.height}` : ""};${csvCell(item.tags.join(", "))}\n`;
    }
    c.header("Content-Type", "text/csv; charset=utf-8");
    return c.body(csv);
  })
  // Reprise d'un tableur : reference;nom;rayon;poids;prix
  .post("/inventory.csv", async (c) => {
    const text = await c.req.text();
    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "")
      .map((line) => line.split(";"));
    if (lines.length > MAX_LINES) return c.json({ error: `${MAX_LINES} lignes au maximum` }, 413);

    const known = new Set((selectReferences.all() as { reference: string }[]).map((row) => row.reference));
    const today = new Date().toISOString().slice(0, 10);
    const created: string[] = [];
    const rejected: { line: number; reason: string }[] = [];
    transaction(() => {
      for (const [index, [reference = "", name = "", category = "", weight = "", price = "0"]] of lines.entries()) {
        const line = index + 1;
        if (!reference || !name || !(Number(weight) > 0) || !(Number(price) >= 0)) {
          rejected.push({ line, reason: "ligne incomplète" });
        } else if (!CATEGORY_CODES.includes(category)) {
          rejected.push({ line, reason: "rayon inconnu" });
        } else if (known.has(reference)) {
          rejected.push({ line, reason: "référence déjà utilisée" });
        } else {
          const cents = Math.round(Number(price) * 100);
          const { lastInsertRowid } = addItem.run(reference, name, category, Number(weight), cents, today);
          addArrival.run(lastInsertRowid, today);
          known.add(reference);
          created.push(reference);
        }
      }
    });
    for (const reference of created) {
      record("reprise", reference);
    }
    return c.json({ created: created.length, rejected });
  });
