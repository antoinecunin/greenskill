import { type ChangeEvent, useRef, useState } from "react";
import type { Item, Movement } from "../server/model";
import { type Category, STEP_LABELS, STEPS } from "../server/reference";
import { postJson } from "./api";
import { formatDate, formatPrice, formatWeight, plural } from "./format";
import { useApi, useSettled, useShortcut } from "./hooks";

const COLUMNS = ["Référence", "Objet", "Rayon", "Étape", "Reçu le", "Prix"];

interface ItemPage {
  items: Item[];
  total: number;
  pages: number;
}

function ItemPanel({ id, onChange }: { id: number; onChange: () => void }) {
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const { data: item, error } = useApi<Item & { history: Movement[] }>(`/items/${id}`, revision);
  if (!item) return <aside>{error ?? "Chargement…"}</aside>;

  const remaining = STEPS.slice(STEPS.indexOf(item.status) + 1, STEPS.indexOf("en_rayon") + 1);

  const putOnSale = async () => {
    setBusy(true);
    try {
      for (const step of remaining) {
        await postJson(`/items/${id}/move`, { to: step });
      }
    } finally {
      setBusy(false);
      setRevision((value) => value + 1);
      onChange();
    }
  };

  return (
    <aside>
      <h3>{item.name}</h3>
      <p>
        {item.reference}, {formatWeight(item.weight)}, {formatPrice(item.price)}
      </p>
      {item.dimensions && (
        <p>
          {item.dimensions.width} × {item.dimensions.depth} × {item.dimensions.height} cm
        </p>
      )}
      <ol>
        {item.history.map((movement) => (
          <li key={movement.step}>
            {STEP_LABELS[movement.step]} le {formatDate(movement.movedOn)}
          </li>
        ))}
      </ol>
      {remaining.length > 0 && (
        <button type="button" disabled={busy} onClick={() => void putOnSale()}>
          Passer en rayon
        </button>
      )}
    </aside>
  );
}

export function ItemsPage() {
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [text, setText] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [revision, setRevision] = useState(0);
  const field = useRef<HTMLInputElement>(null);

  const query = useSettled(text.trim(), 300);
  const searching = query.length >= 2;
  const filters = new URLSearchParams({ category, status, page: String(page) });
  const categories = useApi<Category[]>("/items/categories");
  const list = useApi<ItemPage>(searching ? null : `/items?${filters}`, revision);
  const found = useApi<Item[]>(searching ? `/items/search?q=${encodeURIComponent(query)}` : null, revision);
  useShortcut("/", () => field.current?.focus());

  const choose = (set: (value: string) => void) => (event: ChangeEvent<HTMLSelectElement>) => {
    set(event.target.value);
    setPage(1);
  };

  const items = (searching ? found.data : list.data?.items) ?? [];
  const error = searching ? found.error : list.error;

  return (
    <section>
      <h2>Objets</h2>
      <div className="filters">
        <input
          ref={field}
          type="search"
          aria-label="Rechercher un objet"
          placeholder="Nom ou référence ( / )"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select aria-label="Rayon" value={category} onChange={choose(setCategory)}>
          <option value="">Tous les rayons</option>
          {categories.data?.map((entry) => (
            <option key={entry.code} value={entry.code}>
              {entry.label} ({entry.count})
            </option>
          ))}
        </select>
        <select aria-label="Étape" value={status} onChange={choose(setStatus)}>
          <option value="">Toutes les étapes</option>
          {STEPS.map((step) => (
            <option key={step} value={step}>
              {STEP_LABELS[step]}
            </option>
          ))}
        </select>
      </div>
      {error && <p role="alert">{error}</p>}
      <table>
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className={item.id === selected ? "selected" : undefined}>
              <td>
                <button type="button" className="link" onClick={() => setSelected(item.id)}>
                  {item.reference}
                </button>
              </td>
              <td>
                {item.name} <small>{item.tags.join(", ")}</small>
              </td>
              <td>{item.categoryLabel}</td>
              <td>{STEP_LABELS[item.status]}</td>
              <td>{formatDate(item.receivedOn)}</td>
              <td>{formatPrice(item.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!searching && list.data && (
        <p className="pager">
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Précédent
          </button>
          {plural(list.data.total, "objet")}, page {page} sur {list.data.pages}
          <button type="button" disabled={page >= list.data.pages} onClick={() => setPage(page + 1)}>
            Suivant
          </button>
        </p>
      )}
      {selected !== null && (
        <ItemPanel key={selected} id={selected} onChange={() => setRevision((value) => value + 1)} />
      )}
    </section>
  );
}
