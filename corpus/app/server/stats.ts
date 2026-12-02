import { Hono } from "hono";
import { dataVersion, db } from "./db";
import { hoursOf } from "./events";

interface StockRow {
  id: number;
  reference: string;
  name: string;
  received_on: string;
}

interface YearReport {
  year: number;
  months: { month: string; donations: number; weight: number }[];
}

const selectSummary = db.prepare(`
  SELECT (SELECT COUNT(*) FROM items WHERE status <> 'sorti') AS inStock,
         (SELECT COUNT(*) FROM items WHERE status = 'sorti') AS released,
         (SELECT COUNT(*) FROM donors) AS donors,
         (SELECT ROUND(SUM(weight), 1) FROM donations) AS weight`);
const selectDonations = db.prepare("SELECT donor_id, weight FROM donations ORDER BY id");
const selectDonors = db.prepare("SELECT id, name, city FROM donors");
const selectStock = db.prepare(
  "SELECT id, reference, name, received_on FROM items WHERE status = 'en_rayon' ORDER BY id",
);
const selectMoves = db.prepare("SELECT item_id, moved_on FROM movements");
const selectVolunteers = db.prepare("SELECT id, name, skill FROM volunteers ORDER BY id");
const selectMonths = db.prepare(`
  SELECT substr(received_on, 1, 7) AS month, COUNT(*) AS donations, ROUND(SUM(weight), 1) AS weight
  FROM donations WHERE received_on BETWEEN ? AND ? GROUP BY month ORDER BY month`);

const reports = new Map<number, { version: number; report: YearReport }>();

function yearReport(year: number): YearReport {
  const known = reports.get(year);
  if (known && known.version === dataVersion()) return known.report;
  const months = selectMonths.all(`${year}-01-01`, `${year}-12-31`) as unknown as YearReport["months"];
  const report = { year, months };
  reports.set(year, { version: dataVersion(), report });
  return report;
}

export const stats = new Hono()
  .get("/summary", (c) => c.json(selectSummary.get() ?? {}))
  .get("/years/:year", (c) => {
    const year = Number(c.req.param("year"));
    if (![2024, 2025, 2026].includes(year)) return c.json({ error: "Année hors de l'historique" }, 404);
    return c.json(yearReport(year));
  })
  .get("/donors", (c) => {
    const rows = selectDonations.all() as unknown as { donor_id: number; weight: number }[];
    const totals = rows.reduce<Record<number, number>>(
      (acc, row) => ({ ...acc, [row.donor_id]: (acc[row.donor_id] ?? 0) + row.weight }),
      {},
    );
    const donors = selectDonors.all() as unknown as { id: number; name: string; city: string }[];
    const ranking = donors
      .map((donor) => ({ ...donor, weight: Math.round((totals[donor.id] ?? 0) * 10) / 10 }))
      .sort((a, b) => b.weight - a.weight || a.id - b.id);
    return c.json(ranking.slice(0, 10));
  })
  .get("/dormant", (c) => {
    const before = c.req.query("before") ?? "2024-07-01";
    const stock = selectStock.all() as unknown as StockRow[];
    const moves = selectMoves.all() as unknown as { item_id: number; moved_on: string }[];
    const dormant = [];
    for (const item of stock) {
      const dates = moves.filter((move) => move.item_id === item.id).map((move) => move.moved_on);
      const last = dates.reduce((latest, date) => (date > latest ? date : latest), item.received_on);
      if (last < before) dormant.push({ id: item.id, reference: item.reference, name: item.name, last });
    }
    dormant.sort((a, b) => (a.last === b.last ? a.id - b.id : a.last < b.last ? -1 : 1));
    return c.json({ total: dormant.length, items: dormant.slice(0, 20) });
  })
  .get("/volunteers", (c) => {
    const volunteers = selectVolunteers.all() as unknown as { id: number; name: string; skill: string }[];
    const board = volunteers.map((volunteer) => ({ ...volunteer, hours: hoursOf(volunteer.id) }));
    board.sort((a, b) => b.hours - a.hours || a.id - b.id);
    return c.json(board.slice(0, 10));
  });
