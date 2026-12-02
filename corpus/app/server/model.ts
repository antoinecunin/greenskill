import { categoryLabel, type Step } from "./reference";

export interface ItemRow {
  id: number;
  reference: string;
  name: string;
  category: string;
  status: Step;
  weight: number;
  price_cents: number;
  dimensions: string;
  tags: string;
  received_on: string;
  donation_id: number | null;
}

export interface Dimensions {
  width: number;
  depth: number;
  height: number;
}

export interface Item {
  id: number;
  reference: string;
  name: string;
  category: string;
  categoryLabel: string;
  status: Step;
  weight: number;
  price: number;
  dimensions: Dimensions | null;
  tags: string[];
  receivedOn: string;
}

export interface Movement {
  step: Step;
  movedOn: string;
}

export interface Donation {
  id: number;
  donor: string;
  receivedOn: string;
  weight: number;
  items: { id: number; name: string }[];
}

export interface EventSummary {
  id: number;
  title: string;
  kind: string;
  date: string;
  slot: string;
  place: string;
  capacity: number;
}

export interface TeamMember {
  id: number;
  name: string;
  role: string;
  hours: number;
}

/** "80x40x35" (en centimètres) */
function parseDimensions(text: string): Dimensions {
  const match = /^(\d+)x(\d+)x(\d+)$/.exec(text);
  if (!match) throw new Error(`Dimensions illisibles : « ${text} »`);
  return { width: Number(match[1]), depth: Number(match[2]), height: Number(match[3]) };
}

export function readDimensions(text: string): Dimensions | null {
  try {
    return parseDimensions(text);
  } catch {
    return null;
  }
}

/** Les étiquettes sont en JSON depuis la v2, les fiches plus anciennes ont une liste à virgules. */
export function readTags(text: string): string[] {
  try {
    return JSON.parse(text) as string[];
  } catch {
    return text
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag !== "");
  }
}

export function toItem(row: ItemRow): Item {
  return {
    id: row.id,
    reference: row.reference,
    name: row.name,
    category: row.category,
    categoryLabel: categoryLabel(row.category),
    status: row.status,
    weight: row.weight,
    price: row.price_cents / 100,
    dimensions: readDimensions(row.dimensions),
    tags: readTags(row.tags),
    receivedOn: row.received_on,
  };
}
