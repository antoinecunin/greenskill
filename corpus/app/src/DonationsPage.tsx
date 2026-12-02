import { useState } from "react";
import type { Donation } from "../server/model";
import { formatDate, formatWeight, plural } from "./format";
import { useApi } from "./hooks";

export function DonationsPage() {
  const [month, setMonth] = useState("2026-11");
  const { data, error } = useApi<Donation[]>(month ? `/donations?month=${month}` : null);
  const donations = data ?? [];
  const total = donations.reduce((sum, donation) => sum + donation.weight, 0);

  return (
    <section>
      <h2>Dons</h2>
      <div className="filters">
        <input type="month" aria-label="Mois" value={month} onChange={(e) => setMonth(e.target.value)} />
        <span>
          {plural(donations.length, "don")}, {formatWeight(total)}
        </span>
        <a href={`/api/donations/receipts?year=${month.slice(0, 4)}`}>Attestations de l'année</a>
      </div>
      {error && <p role="alert">{error}</p>}
      <ul className="cards">
        {donations.map((donation) => (
          <li key={donation.id}>
            <strong>{donation.donor}</strong> le {formatDate(donation.receivedOn)}, {formatWeight(donation.weight)}
            <br />
            {donation.items.map((item) => item.name).join(", ")}
          </li>
        ))}
      </ul>
    </section>
  );
}
