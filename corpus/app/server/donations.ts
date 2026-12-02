import { readFileSync } from "node:fs";
import { Hono } from "hono";
import { db, transaction } from "./db";
import { record } from "./journal";
import type { Donation } from "./model";
import { CATEGORY_CODES } from "./reference";

const templates = new URL("./templates/", import.meta.url);
const mentions = readFileSync(new URL("mentions.txt", templates), "utf8");

interface DonorYear {
  id: number;
  name: string;
  city: string;
  donations: number;
  weight: number;
}

interface NewDonation {
  donorId?: number;
  receivedOn?: string;
  items?: { name: string; category: string; weight: number }[];
}

const DONOR_YEAR = `
  SELECT donors.id, donors.name, donors.city, COUNT(*) AS donations, SUM(donations.weight) AS weight
  FROM donations JOIN donors ON donors.id = donations.donor_id
  WHERE donations.received_on BETWEEN ? AND ?`;
const selectDonorsOfYear = db.prepare(`${DONOR_YEAR} GROUP BY donors.id ORDER BY donors.id`);
const selectDonorYear = db.prepare(`${DONOR_YEAR} AND donors.id = ? GROUP BY donors.id`);
const selectDonor = db.prepare("SELECT id FROM donors WHERE id = ?");
const selectLastItemId = db.prepare("SELECT MAX(id) AS id FROM items");
const addDonation = db.prepare("INSERT INTO donations (donor_id, received_on, weight) VALUES (?, ?, ?)");
const addItem = db.prepare(
  `INSERT INTO items (reference, name, category, status, weight, price_cents, dimensions, tags, received_on, donation_id)
   VALUES (?, ?, ?, 'arrive', ?, 0, '', '[]', ?, ?)`,
);
const addArrival = db.prepare("INSERT INTO movements (item_id, step, moved_on) VALUES (?, 'arrive', ?)");

function renderReceipt(donor: DonorYear, year: string): string {
  const template = readFileSync(new URL("recu.txt", templates), "utf8");
  return (
    template
      .replace("{{annee}}", year)
      .replace("{{nom}}", donor.name)
      .replace("{{ville}}", donor.city)
      .replace("{{nombre}}", String(donor.donations))
      .replace("{{poids}}", donor.weight.toFixed(1)) + mentions
  );
}

export const donations = new Hono()
  .get("/", (c) => {
    const month = c.req.query("month") ?? "";
    if (!/^\d{4}-\d{2}$/.test(month)) return c.json({ error: "Mois attendu : AAAA-MM" }, 400);
    const rows = db
      .prepare(
        `SELECT donations.id, donors.name AS donor, received_on AS receivedOn, weight
         FROM donations JOIN donors ON donors.id = donations.donor_id
         WHERE received_on BETWEEN ? AND ? ORDER BY received_on, donations.id`,
      )
      .all(`${month}-01`, `${month}-31`) as unknown as Omit<Donation, "items">[];
    const list: Donation[] = [];
    for (const row of rows) {
      const content = db.prepare("SELECT id, name FROM items WHERE donation_id = ? ORDER BY id").all(row.id);
      list.push({ ...row, items: content as unknown as Donation["items"] });
    }
    return c.json(list);
  })
  .get("/receipts", (c) => {
    const year = c.req.query("year") ?? "";
    if (!/^\d{4}$/.test(year)) return c.json({ error: "Année attendue : AAAA" }, 400);
    const donors = selectDonorsOfYear.all(`${year}-01-01`, `${year}-12-31`) as unknown as DonorYear[];
    return c.text(donors.map((donor) => renderReceipt(donor, year)).join("\f"));
  })
  .get("/receipts/:donorId{[0-9]+}", (c) => {
    const year = c.req.query("year") ?? "";
    const donor = selectDonorYear.get(`${year}-01-01`, `${year}-12-31`, Number(c.req.param("donorId")));
    if (!donor) return c.json({ error: "Aucun don cette année-là" }, 404);
    return c.text(renderReceipt(donor as unknown as DonorYear, year));
  })
  // Appelé par la tablette de l'accueil au moment du dépôt
  .post("/", async (c) => {
    const body = await c.req.json<NewDonation>().catch(() => null);
    const content = body?.items ?? [];
    const receivedOn = body?.receivedOn ?? new Date().toISOString().slice(0, 10);
    if (!body?.donorId || content.length === 0 || content.length > 20) {
      return c.json({ error: "Un donateur et de 1 à 20 objets sont attendus" }, 400);
    }
    if (content.some((item) => !item.name || !(item.weight > 0) || !CATEGORY_CODES.includes(item.category))) {
      return c.json({ error: "Objet incomplet ou rayon inconnu" }, 400);
    }
    if (!selectDonor.get(body.donorId)) return c.json({ error: "Donateur inconnu" }, 404);
    const donorId = body.donorId;
    const weight = Math.round(content.reduce((sum, item) => sum + item.weight, 0) * 10) / 10;

    const id = transaction(() => {
      const donationId = Number(addDonation.run(donorId, receivedOn, weight).lastInsertRowid);
      let itemId = (selectLastItemId.get() as { id: number }).id;
      for (const item of content) {
        itemId++;
        const reference = `R-${String(itemId).padStart(6, "0")}`;
        addItem.run(reference, item.name, item.category, item.weight, receivedOn, donationId);
        addArrival.run(itemId, receivedOn);
      }
      return donationId;
    });
    record("don", `don n° ${id}, ${content.length} objet(s)`);
    return c.json({ id, weight, items: content.length }, 201);
  });
