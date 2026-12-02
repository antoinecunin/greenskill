import { describe, expect, it } from "vitest";
import { app } from "../server/app";

async function get(path: string): Promise<{ status: number; body: any }> {
  const res = await app.request(`/api${path}`);
  return { status: res.status, body: await res.json() };
}

async function post(path: string, body: unknown): Promise<{ status: number; body: any }> {
  const res = await app.request(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

describe("lecture des objets", () => {
  it("pagine du plus récent au plus ancien", async () => {
    const { body } = await get("/items");
    expect(body.total).toBe(5621);
    expect(body.pages).toBe(113);
    expect(body.items).toHaveLength(50);
    expect(body.items[0]).toEqual({
      id: 5621,
      reference: "R-005621",
      name: "Puzzle années 70",
      category: "jouet",
      categoryLabel: "Jouets",
      status: "sorti",
      weight: 17.4,
      price: 7,
      dimensions: { width: 27, depth: 56, height: 71 },
      tags: ["lot", "vintage"],
      receivedOn: "2026-11-27",
    });
    const last = await get("/items?page=113");
    expect(last.body.items).toHaveLength(21);
    expect(last.body.items.at(-1).id).toBe(1);
  });

  it("filtre par rayon et par étape", async () => {
    const { body } = await get("/items?category=velo&status=en_rayon&page=2");
    expect(body.items[0].id).toBe(3904);
    expect(body.items.every((i: { category: string }) => i.category === "velo")).toBe(true);
    const all = await get("/items/categories");
    expect(all.body).toHaveLength(8);
    expect(all.body.find((c: { code: string }) => c.code === "meuble").count).toBe(702);
    expect((await get("/items?category=meuble")).body.total).toBe(702);
  });

  it("accepte une page hors limites ou illisible", async () => {
    expect((await get("/items?page=999")).body.items).toEqual([]);
    expect((await get("/items?page=abc")).body.items[0].id).toBe(5621);
    expect((await get("/items?category=inconnu")).body).toEqual({ items: [], total: 0, pages: 0 });
  });

  it("lit les étiquettes des anciennes et des nouvelles fiches", async () => {
    expect((await get("/items/3")).body).toMatchObject({ dimensions: null, tags: ["fragile", "à tester"] });
    expect((await get("/items/4000")).body.tags).toEqual(["fragile", "lourd"]);
  });

  it("recherche par nom ou par référence", async () => {
    const { body } = await get("/items/search?q=Commode");
    expect(body).toHaveLength(30);
    expect(body[0].id).toBe(5567);
    expect((await get("/items/search?q=commode")).body).toEqual(body);
    expect((await get("/items/search?q=r-004000")).body.map((i: { id: number }) => i.id)).toEqual([4000]);
    expect((await get("/items/search?q=c")).body).toEqual([]);
  });

  it("donne l'historique d'un objet", async () => {
    const { body } = await get("/items/4000");
    expect(body.history).toEqual([
      { step: "arrive", movedOn: "2026-01-24" },
      { step: "trie", movedOn: "2026-01-26" },
      { step: "repare", movedOn: "2026-02-01" },
    ]);
    expect((await get("/items/999999")).status).toBe(404);
  });
});

describe("dons et attestations", () => {
  it("liste les dons du mois avec leurs objets", async () => {
    const { body } = await get("/donations?month=2026-10");
    expect(body).toHaveLength(82);
    expect(body[0]).toEqual({
      id: 2650,
      donor: "Gaëlle Vidal",
      receivedOn: "2026-10-01",
      weight: 49.5,
      items: [
        { id: 5318, name: "Vélo enfant" },
        { id: 5319, name: "Saladier" },
        { id: 5320, name: "Bouilloire bleu" },
      ],
    });
    expect((await get("/donations?month=2019-01")).body).toEqual([]);
    expect((await get("/donations?month=octobre")).status).toBe(400);
  });

  it("édite les attestations de l'année", async () => {
    const all = await (await app.request("/api/donations/receipts?year=2025")).text();
    const pages = all.split("\f");
    expect(pages[0]).toContain("Nous remercions Farid Le Goff (Betton) pour ses 2 dépôt(s),\nsoit 82.4 kg");
    expect(pages.every((page) => page.endsWith("réduction d'impôt.\n"))).toBe(true);
    const one = await app.request("/api/donations/receipts/1?year=2025");
    expect(pages).toContain(await one.text());
    expect((await get("/donations/receipts/1?year=2012")).status).toBe(404);
  });
});

describe("événements", () => {
  it("filtre par période", async () => {
    const { body } = await get("/events?from=2026-01-01&to=2026-12-31");
    expect(body).toHaveLength(79);
    expect(body[0]).toMatchObject({ id: 182, date: "2026-01-03", slot: "soir" });
  });

  it("donne l'équipe et les heures d'un bénévole", async () => {
    const { body } = await get("/events/12/team");
    expect(body.capacity).toBe(24);
    expect(body.team).toHaveLength(6);
    expect(body.team[0]).toEqual({ id: 84, name: "Bruno Diallo", role: "accueil", hours: 2 });
    expect((await get("/events/volunteers/7")).body.hours).toBe(39.5);
    expect((await get("/events/9999/team")).status).toBe(404);
  });

  it("tient compte des fermetures exceptionnelles, sans toucher aux autres semaines", async () => {
    const holiday = (await get("/events/week?monday=2026-11-09")).body.opening[2];
    expect(holiday).toEqual({ day: "mercredi", slots: [], note: "Armistice" });
    const usual = (await get("/events/week?monday=2026-11-16")).body.opening[2];
    expect(usual).toEqual({ day: "mercredi", slots: ["10h-12h", "14h-18h"] });
  });

  it("publie un agenda valide", async () => {
    const res = await app.request("/api/events/calendar.ics");
    expect(res.headers.get("Content-Type")).toContain("text/calendar");
    const text = await res.text();
    const lines = text.split("\r\n");
    expect(lines.every((line) => line.length <= 75)).toBe(true);
    expect(lines.filter((line) => line === "BEGIN:VEVENT")).toHaveLength(260);
    expect(text.replaceAll("\r\n ", "")).toContain("19 places. Venez comme vous êtes.\r\nEND:VEVENT");
    expect(text.endsWith("END:VEVENT\r\nEND:VCALENDAR\r\n")).toBe(true);
  });
});

describe("bilan", () => {
  it("résume l'activité", async () => {
    expect((await get("/stats/summary")).body).toEqual({ inStock: 4527, released: 1094, donors: 600, weight: 58825.1 });
    const year = (await get("/stats/years/2025")).body;
    expect(year.months).toHaveLength(12);
    expect(year.months[0]).toEqual({ month: "2025-01", donations: 82, weight: 1626.7 });
    expect((await get("/stats/years/1999")).status).toBe(404);
  });

  it("classe les donateurs et les bénévoles", async () => {
    const donors = (await get("/stats/donors")).body;
    expect(donors).toHaveLength(10);
    expect(donors[0]).toEqual({ id: 91, name: "Bruno Tanguy", city: "Betton", weight: 274.1 });
    const volunteers = (await get("/stats/volunteers")).body;
    expect(volunteers).toHaveLength(10);
    expect(volunteers[0]).toEqual({ id: 128, name: "Farid Perrin", skill: "transport", hours: 77.5 });
  });

  it("repère les objets en rayon qui ne bougent plus", async () => {
    const { body } = await get("/stats/dormant?before=2024-07-01");
    expect(body.total).toBe(163);
    expect(body.items).toHaveLength(20);
    expect(body.items[0]).toEqual({
      id: 12,
      reference: "R-000012",
      name: "Lot de verres à restaurer",
      last: "2024-01-09",
    });
  });
});

describe("export et saisies", () => {
  it("exporte l'inventaire complet", async () => {
    const res = await app.request("/api/exports/inventory.csv");
    const lines = (await res.text()).split("\n");
    expect(lines).toHaveLength(5623);
    expect(lines[0]).toBe("reference;nom;rayon;etape;poids;prix;dimensions;etiquettes");
    expect(lines[1]).toBe("R-000001;Trottinette ancien;Cycles;Trié;6.4;34.00;59x25x88;enfant, fragile");
    expect(lines[3]).toBe("R-000003;Lot de verres comme neuf;Vaisselle;Arrivé;18.3;14.50;;fragile, à tester");
  });

  it("fait avancer un objet étape par étape", async () => {
    expect((await post("/items/4000/move", { to: "sorti" })).status).toBe(409);
    expect((await post("/items/4000/move", "pas du JSON")).status).toBe(400);
    expect((await post("/items/999999/move", { to: "trie" })).status).toBe(404);
    const moved = await post("/items/4000/move", { to: "en_rayon", on: "2026-12-01" });
    expect(moved.body.status).toBe("en_rayon");
    const { body } = await get("/items/4000");
    expect(body.history.at(-1)).toEqual({ step: "en_rayon", movedOn: "2026-12-01" });
    expect((await get("/items/search?q=R-004000")).body[0].status).toBe("en_rayon");
    expect((await get("/journal")).body[0]).toMatchObject({
      action: "parcours",
      detail: "R-004000 : repare -> en_rayon",
    });
  });

  it("enregistre un don et ses objets", async () => {
    const items = [
      { name: "Lampe articulée", category: "electro", weight: 1.2 },
      { name: "Tabouret", category: "meuble", weight: 3.1 },
    ];
    const saved = await post("/donations", { donorId: 12, receivedOn: "2026-12-02", items });
    expect(saved).toEqual({ status: 201, body: { id: 2801, weight: 4.3, items: 2 } });
    const { body } = await get("/donations?month=2026-12");
    expect(body.at(-1).items.map((i: { name: string }) => i.name)).toEqual(["Lampe articulée", "Tabouret"]);
    expect((await get("/items/search?q=lampe artic")).body).toHaveLength(1);
    expect((await post("/donations", { donorId: 12, items: [] })).status).toBe(400);
    expect((await post("/donations", { donorId: 99999, items })).status).toBe(404);
    expect((await post("/donations", "n'importe quoi")).status).toBe(400);
  });

  it("reprend un tableur ligne par ligne et explique les refus", async () => {
    const csv = [
      "T-1;Lampe;electro;1.5;12",
      "T-2;Banc;meuble;8;25.50",
      "T-1;Doublon;meuble;8;25",
      "T-3;Canot;bateau;8;25",
      "",
      "T-4;;meuble;8;25",
    ].join("\n");
    const { body } = await post("/exports/inventory.csv", csv);
    expect(body).toEqual({
      created: 2,
      rejected: [
        { line: 3, reason: "référence déjà utilisée" },
        { line: 4, reason: "rayon inconnu" },
        { line: 5, reason: "ligne incomplète" },
      ],
    });
    expect((await get("/items/search?q=t-2")).body[0]).toMatchObject({ name: "Banc", price: 25.5, status: "arrive" });
    const entries = (await get("/journal")).body;
    expect(entries.slice(0, 2).map((e: { detail: string }) => e.detail)).toEqual(["T-2", "T-1"]);
    expect((await post("/exports/inventory.csv", "x\n".repeat(1001))).status).toBe(413);
  });
});
