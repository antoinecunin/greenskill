/** Données de référence : parcours d'un objet, rayons, horaires d'ouverture. */

export const STEPS = ["arrive", "trie", "repare", "en_rayon", "sorti"] as const;
export type Step = (typeof STEPS)[number];

export const STEP_LABELS: Record<Step, string> = {
  arrive: "Arrivé",
  trie: "Trié",
  repare: "Réparé",
  en_rayon: "En rayon",
  sorti: "Sorti",
};

export interface Category {
  code: string;
  label: string;
  shelf: { aisle: string; level: number };
  accepts: string[];
  count?: number;
}

const CATEGORIES: Category[] = [
  { code: "meuble", label: "Meubles", shelf: { aisle: "A", level: 0 }, accepts: ["table", "chaise", "armoire"] },
  { code: "electro", label: "Électroménager", shelf: { aisle: "B", level: 0 }, accepts: ["four", "bouilloire"] },
  { code: "vaisselle", label: "Vaisselle", shelf: { aisle: "C", level: 1 }, accepts: ["assiette", "verre", "plat"] },
  { code: "textile", label: "Textile", shelf: { aisle: "D", level: 1 }, accepts: ["manteau", "rideau", "drap"] },
  { code: "livre", label: "Livres et disques", shelf: { aisle: "E", level: 2 }, accepts: ["roman", "bd", "vinyle"] },
  { code: "jouet", label: "Jouets", shelf: { aisle: "F", level: 1 }, accepts: ["puzzle", "peluche", "jeu"] },
  { code: "velo", label: "Cycles", shelf: { aisle: "G", level: 0 }, accepts: ["vélo", "trottinette"] },
  { code: "outil", label: "Bricolage", shelf: { aisle: "H", level: 1 }, accepts: ["perceuse", "scie", "marteau"] },
];

export const CATEGORY_CODES = CATEGORIES.map((category) => category.code);

/** Liste des rayons, que l'appelant peut compléter à sa guise. */
export function getCategories(): Category[] {
  return structuredClone(CATEGORIES);
}

export function categoryLabel(code: string): string {
  const category = getCategories().find((c) => c.code === code);
  return category ? category.label : "Divers";
}

export interface OpeningDay {
  day: string;
  slots: string[];
  note?: string;
}

const USUAL_WEEK: OpeningDay[] = [
  { day: "lundi", slots: [] },
  { day: "mardi", slots: ["14h-18h"] },
  { day: "mercredi", slots: ["10h-12h", "14h-18h"] },
  { day: "jeudi", slots: ["14h-18h"] },
  { day: "vendredi", slots: ["14h-19h"] },
  { day: "samedi", slots: ["10h-18h"] },
  { day: "dimanche", slots: [] },
];

const CLOSURES = [
  { date: "2026-07-14", note: "Fête nationale" },
  { date: "2026-11-11", note: "Armistice" },
  { date: "2026-12-25", note: "Noël" },
];

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Horaires de la semaine qui commence le lundi donné, fermetures exceptionnelles comprises. */
export function openingWeek(monday: string): OpeningDay[] {
  const week = structuredClone(USUAL_WEEK);
  for (const [index, day] of week.entries()) {
    const closure = CLOSURES.find((c) => c.date === addDays(monday, index));
    if (closure) {
      day.slots = [];
      day.note = closure.note;
    }
  }
  return week;
}
