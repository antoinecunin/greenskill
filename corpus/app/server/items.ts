import { Hono } from "hono";
import { dataVersion, db, transaction } from "./db";
import { record } from "./journal";
import { type Item, type ItemRow, type Movement, toItem } from "./model";
import { getCategories, STEPS, type Step } from "./reference";

const PAGE_SIZE = 50;

const selectItems = db.prepare("SELECT * FROM items ORDER BY received_on DESC, id DESC");
const selectItem = db.prepare("SELECT * FROM items WHERE id = ?");
const searchItems = db.prepare(
  "SELECT * FROM items WHERE name LIKE ? OR reference LIKE ? ORDER BY received_on DESC, id DESC LIMIT 30",
);
const selectMovements = db.prepare(
  "SELECT step, moved_on AS movedOn FROM movements WHERE item_id = ? ORDER BY id",
);
const countByCategory = db.prepare("SELECT category, COUNT(*) AS count FROM items GROUP BY category");
const updateStatus = db.prepare("UPDATE items SET status = ? WHERE id = ?");
const addMovement = db.prepare("INSERT INTO movements (item_id, step, moved_on) VALUES (?, ?, ?)");

const searches = new Map<string, Item[]>();

function search(text: string): Item[] {
  const key = `${dataVersion()}|${text}`;
  const known = searches.get(key);
  if (known) return known;
  const rows = searchItems.all(`%${text}%`, `%${text}%`) as unknown as ItemRow[];
  const found = rows.map(toItem);
  searches.set(key, found);
  return found;
}

export const items = new Hono()
  .get("/", (c) => {
    const category = c.req.query("category");
    const status = c.req.query("status");
    const page = Math.max(1, Number.parseInt(c.req.query("page") ?? "1", 10) || 1);
    const all = (selectItems.all() as unknown as ItemRow[]).map(toItem);
    const matching = all.filter(
      (item) => (!category || item.category === category) && (!status || item.status === status),
    );
    const start = (page - 1) * PAGE_SIZE;
    return c.json({
      items: matching.slice(start, start + PAGE_SIZE),
      total: matching.length,
      pages: Math.ceil(matching.length / PAGE_SIZE),
    });
  })
  .get("/categories", (c) => {
    const counts = countByCategory.all() as unknown as { category: string; count: number }[];
    const categories = getCategories();
    for (const category of categories) {
      category.count = counts.find((line) => line.category === category.code)?.count ?? 0;
    }
    return c.json(categories);
  })
  .get("/search", (c) => {
    const text = (c.req.query("q") ?? "").trim().toLowerCase();
    if (text.length < 2) return c.json([]);
    return c.json(search(text));
  })
  .get("/:id{[0-9]+}", (c) => {
    const row = selectItem.get(Number(c.req.param("id"))) as unknown as ItemRow | undefined;
    if (!row) return c.json({ error: "Objet inconnu" }, 404);
    const history = selectMovements.all(row.id) as unknown as Movement[];
    return c.json({ ...toItem(row), history });
  })
  .post("/:id{[0-9]+}/move", async (c) => {
    let body: { to?: string; on?: string };
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: "Corps JSON attendu" }, 400);
    }
    const row = selectItem.get(Number(c.req.param("id"))) as unknown as ItemRow | undefined;
    if (!row) return c.json({ error: "Objet inconnu" }, 404);
    const next: Step | undefined = STEPS[STEPS.indexOf(row.status) + 1];
    if (!next || body.to !== next) {
      return c.json({ error: `Étape suivante attendue : ${next ?? "aucune"}` }, 409);
    }
    const on = body.on ?? new Date().toISOString().slice(0, 10);
    transaction(() => {
      updateStatus.run(next, row.id);
      addMovement.run(row.id, next, on);
    });
    record("parcours", `${row.reference} : ${row.status} -> ${next}`);
    return c.json(toItem({ ...row, status: next }));
  });
