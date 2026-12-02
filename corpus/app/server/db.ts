import { DatabaseSync } from "node:sqlite";
import { addDays, CATEGORY_CODES, STEPS } from "./reference";

const SCHEMA = `
  CREATE TABLE donors (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL);
  CREATE TABLE donations (
    id INTEGER PRIMARY KEY, donor_id INTEGER NOT NULL REFERENCES donors(id),
    received_on TEXT NOT NULL, weight REAL NOT NULL
  );
  CREATE TABLE items (
    id INTEGER PRIMARY KEY,
    reference TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL,
    weight REAL NOT NULL,
    price_cents INTEGER NOT NULL,
    dimensions TEXT NOT NULL,
    tags TEXT NOT NULL,
    received_on TEXT NOT NULL,
    donation_id INTEGER REFERENCES donations(id)
  );
  CREATE TABLE movements (
    id INTEGER PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES items(id),
    step TEXT NOT NULL, moved_on TEXT NOT NULL
  );
  CREATE TABLE volunteers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, skill TEXT NOT NULL);
  CREATE TABLE events (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL, date TEXT NOT NULL,
    slot TEXT NOT NULL, place TEXT NOT NULL, capacity INTEGER NOT NULL
  );
  CREATE TABLE shifts (
    event_id INTEGER NOT NULL REFERENCES events(id),
    volunteer_id INTEGER NOT NULL REFERENCES volunteers(id),
    role TEXT NOT NULL, hours REAL NOT NULL,
    PRIMARY KEY (event_id, volunteer_id)
  );
`;

const INDEXES = [
  "CREATE INDEX donations_date ON donations(received_on)",
  "CREATE INDEX donations_donor ON donations(donor_id)",
  "CREATE INDEX items_date ON items(received_on)",
  "CREATE INDEX items_donation ON items(donation_id)",
  "CREATE INDEX events_date ON events(date)",
  "CREATE INDEX shifts_volunteer ON shifts(volunteer_id)",
];

const FIRST_NAMES = ["Awa", "Bruno", "Chloé", "Driss", "Élise", "Farid", "Gaëlle", "Hugo", "Inès", "Jules", "Katia"];
const LAST_NAMES = ["Morel", "Nguyen", "Le Goff", "Benali", "Perrin", "Diallo", "Rossi", "Tanguy", "Vidal"];
const CITIES = ["Rennes", "Cesson", "Bruz", "Betton", "Pacé", "Chantepie"];
const NAMES: Record<string, string[]> = {
  meuble: ["Table basse", "Chaise en paille", "Commode", "Étagère"],
  electro: ["Bouilloire", "Grille-pain", "Four posable", "Aspirateur"],
  vaisselle: ["Service à café", "Saladier", "Lot de verres", "Cocotte"],
  textile: ["Manteau d'hiver", "Rideaux", "Parure de lit", "Pull en laine"],
  livre: ["Roman policier", "Bande dessinée", "Vinyle", "Atlas"],
  jouet: ["Puzzle", "Jeu de société", "Peluche", "Train en bois"],
  velo: ["Vélo de ville", "Vélo enfant", "Trottinette", "Remorque"],
  outil: ["Perceuse", "Scie égoïne", "Boîte à outils", "Escabeau"],
};
const FINISHES = ["", " bleu", " ancien", " années 70", " à restaurer", " comme neuf"];
const TAGS = ["fragile", "lourd", "vintage", "lot", "à tester", "enfant"];
const NO_SIZE = new Set(["textile", "livre", "vaisselle"]);
const EVENT_KINDS = ["Atelier réparation", "Collecte en pied d'immeuble", "Vente solidaire", "Tri collectif"];
const SLOTS = ["matin", "après-midi", "soir"];

/** Générateur pseudo-aléatoire à graine fixe : les données sont les mêmes à chaque démarrage. */
function createRandom(seed: number) {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  const int = (max: number) => Math.floor(next() * max);
  const pick = <T>(list: readonly T[]): T => list[int(list.length)] as T;
  return { int, pick };
}

function seed(db: DatabaseSync) {
  const { int, pick } = createRandom(2026);
  const addDonor = db.prepare("INSERT INTO donors (name, city) VALUES (?, ?)");
  const addDonation = db.prepare("INSERT INTO donations (donor_id, received_on, weight) VALUES (?, ?, ?)");
  const addItem = db.prepare(
    `INSERT INTO items (reference, name, category, status, weight, price_cents, dimensions, tags, received_on, donation_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const addMovement = db.prepare("INSERT INTO movements (item_id, step, moved_on) VALUES (?, ?, ?)");
  const addVolunteer = db.prepare("INSERT INTO volunteers (name, skill) VALUES (?, ?)");
  const addEvent = db.prepare(
    "INSERT INTO events (title, kind, date, slot, place, capacity) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const addShift = db.prepare("INSERT OR IGNORE INTO shifts VALUES (?, ?, ?, ?)");

  db.exec("BEGIN");
  for (let id = 1; id <= 600; id++) {
    addDonor.run(`${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`, pick(CITIES));
  }

  let itemId = 0;
  for (let donationId = 1; donationId <= 2800; donationId++) {
    const receivedOn = addDays("2024-01-02", Math.floor((donationId / 2800) * 1060));
    const weights = Array.from({ length: 1 + int(3) }, () => (5 + int(200)) / 10);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    addDonation.run(1 + int(600), receivedOn, Math.round(total * 10) / 10);
    for (const weight of weights) {
      itemId++;
      const category = pick(CATEGORY_CODES);
      const tags = [...new Set([pick(TAGS), pick(TAGS)])];
      const reached = int(STEPS.length);
      addItem.run(
        `R-${String(itemId).padStart(6, "0")}`,
        pick(NAMES[category] ?? ["Objet"]) + pick(FINISHES),
        category,
        STEPS[reached] as string,
        weight,
        100 + int(80) * 50,
        NO_SIZE.has(category) ? "" : `${20 + int(100)}x${20 + int(60)}x${20 + int(90)}`,
        receivedOn < "2025-06-01" ? tags.join(", ") : JSON.stringify(tags),
        receivedOn,
        donationId,
      );
      for (let step = 0; step <= reached; step++) {
        addMovement.run(itemId, STEPS[step] as string, addDays(receivedOn, step * (2 + int(6))));
      }
    }
  }

  for (let id = 1; id <= 140; id++) {
    addVolunteer.run(`${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`, pick(["réparation", "accueil", "tri", "transport"]));
  }
  for (let eventId = 1; eventId <= 260; eventId++) {
    const kind = pick(EVENT_KINDS);
    const place = pick(CITIES);
    addEvent.run(`${kind} de ${place}`, kind, addDays("2024-01-06", eventId * 4), pick(SLOTS), place, 8 + int(20));
    const team = 6 + int(10);
    for (let i = 0; i < team; i++) {
      addShift.run(eventId, 1 + int(140), pick(["accueil", "atelier", "caisse"]), 1 + int(6) / 2);
    }
  }
  db.exec("COMMIT");
}

export const db = new DatabaseSync(":memory:");
db.exec(SCHEMA);
seed(db);
for (const statement of INDEXES) {
  db.exec(statement);
}

let version = 1;

/** Numéro de révision des données, augmenté à chaque écriture. */
export const dataVersion = () => version;

/** Exécute une écriture dans une transaction, annulée en cas d'erreur. */
export function transaction<T>(work: () => T): T {
  db.exec("BEGIN");
  try {
    const result = work();
    db.exec("COMMIT");
    version++;
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
