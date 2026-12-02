import { useEffect, useState } from "react";
import type { Category } from "../server/reference";
import { getJson } from "./api";
import { formatDate, formatWeight, plural } from "./format";
import { useApi } from "./hooks";

interface Person {
  id: number;
  name: string;
}

interface Dormant {
  total: number;
  items: { id: number; reference: string; name: string; last: string }[];
}

interface Board {
  summary: { inStock: number; released: number; donors: number; weight: number };
  donors: (Person & { city: string; weight: number })[];
  volunteers: (Person & { skill: string; hours: number })[];
}

async function loadBoard(): Promise<Board> {
  const [summary, donors, volunteers] = await Promise.all([
    getJson<Board["summary"]>("/stats/summary"),
    getJson<Board["donors"]>("/stats/donors"),
    getJson<Board["volunteers"]>("/stats/volunteers"),
  ]);
  return { summary, donors, volunteers };
}

function Shelves({ categories }: { categories: Category[] }) {
  const sorted = [...categories].sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
  const largest = sorted[0]?.count ?? 1;
  return (
    <ul className="bars">
      {sorted.map((category) => (
        <li key={category.code}>
          <span>{category.label}</span>
          <meter min={0} max={largest} value={category.count} />
          {category.count}
        </li>
      ))}
    </ul>
  );
}

export function StatsPage() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const categories = useApi<Category[]>("/items/categories");
  const dormant = useApi<Dormant>("/stats/dormant?before=2024-07-01");

  useEffect(() => {
    const refresh = () => {
      loadBoard()
        .then(setBoard)
        .catch((reason: Error) => setError(reason.message));
    };
    refresh();
    const timer = setInterval(refresh, 3000);
    return () => clearInterval(timer);
  }, []);

  if (!board) return <p>{error || "Chargement du bilan…"}</p>;
  return (
    <section>
      <h2>Bilan</h2>
      <p>
        {plural(board.summary.inStock, "objet")} au local, {plural(board.summary.released, "objet")} ayant trouvé
        preneur, {formatWeight(board.summary.weight)} collectés auprès de {plural(board.summary.donors, "donateur")}.
      </p>
      <h3>Rayons</h3>
      {categories.data && <Shelves categories={categories.data} />}
      <h3>Plus gros donateurs</h3>
      <ol>
        {board.donors.map((donor) => (
          <li key={donor.id}>
            {donor.name} ({donor.city}), {formatWeight(donor.weight)}
          </li>
        ))}
      </ol>
      <h3>Bénévoles les plus présents</h3>
      <ol>
        {board.volunteers.map((volunteer) => (
          <li key={volunteer.id}>
            {volunteer.name} ({volunteer.skill}), {plural(volunteer.hours, "heure")}
          </li>
        ))}
      </ol>
      <h3>Objets à remettre en avant</h3>
      <ul>
        {dormant.data?.items.map((item) => (
          <li key={item.id}>
            {item.reference} {item.name}, sans mouvement depuis le {formatDate(item.last)}
          </li>
        ))}
      </ul>
    </section>
  );
}
