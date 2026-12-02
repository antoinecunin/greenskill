import { useState } from "react";
import { DonationsPage } from "./DonationsPage";
import { EventsPage } from "./EventsPage";
import { useNow } from "./hooks";
import { ItemsPage } from "./ItemsPage";
import { StatsPage } from "./StatsPage";

const TABS = [
  { id: "items", label: "Objets" },
  { id: "donations", label: "Dons" },
  { id: "events", label: "Événements" },
  { id: "stats", label: "Bilan" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const clock = new Intl.DateTimeFormat("fr-FR", { timeStyle: "medium" });

export function App() {
  const [tab, setTab] = useState<Tab>("items");
  const now = useNow(1000);

  return (
    <>
      <header>
        <h1>Recyclerie Seconde Vie</h1>
        <time dateTime={now.toISOString()}>{clock.format(now)}</time>
        <nav aria-label="Rubriques">
          {TABS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {tab === "items" && <ItemsPage />}
        {tab === "donations" && <DonationsPage />}
        {tab === "events" && <EventsPage />}
        {tab === "stats" && <StatsPage />}
      </main>
    </>
  );
}
