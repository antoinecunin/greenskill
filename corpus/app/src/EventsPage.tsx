import { useEffect, useState } from "react";
import type { EventSummary, TeamMember } from "../server/model";
import type { OpeningDay } from "../server/reference";
import { getJson } from "./api";
import { formatDate, mondayOf, plural } from "./format";
import { useApi, useNow } from "./hooks";

interface Team {
  event: number;
  capacity: number;
  team: TeamMember[];
}

interface Week {
  opening: OpeningDay[];
  events: EventSummary[];
}

const SLOTS = ["matin", "après-midi", "soir"];
const DAYS = [0, 1, 2, 3, 4, 5, 6];

const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7;

function OpenBadge({ opening }: { opening: OpeningDay[] }) {
  const now = useNow(60_000);
  const today = opening[(now.getDay() + 6) % 7];
  const open = today?.slots.some((slot) => {
    const [start = 0, end = 0] = slot.split("-").map((hour) => Number.parseInt(hour, 10));
    return now.getHours() >= start && now.getHours() < end;
  });
  return <p className="badge">{open ? "Ouvert en ce moment" : "Fermé en ce moment"}</p>;
}

function WeekGrid({ week }: { week: Week }) {
  return (
    <table className="week">
      <thead>
        <tr>
          <th />
          {week.opening.map((day) => (
            <th key={day.day}>
              {day.day}
              <small>{day.note ?? (day.slots.join(", ") || "fermé")}</small>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {SLOTS.map((slot) => (
          <tr key={slot}>
            <th>{slot}</th>
            {DAYS.map((day) => (
              <td key={day}>
                {week.events
                  .filter((event) => event.slot === slot && weekday(event.date) === day)
                  .map((event) => event.title)
                  .join(", ")}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function EventsPage() {
  const [year, setYear] = useState("2026");
  const [monday] = useState(() => mondayOf(new Date()));
  const [teams, setTeams] = useState<Record<number, Team>>({});
  const week = useApi<Week>(`/events/week?monday=${monday}`);
  const { data: events, error } = useApi<EventSummary[]>(`/events?from=${year}-01-01&to=${year}-12-31`);

  useEffect(() => {
    if (!events) return;
    const controller = new AbortController();
    Promise.all(events.map((event) => getJson<Team>(`/events/${event.id}/team`, controller.signal)))
      .then((loaded) => setTeams(Object.fromEntries(loaded.map((team) => [team.event, team]))))
      .catch(() => setTeams({}));
    return () => controller.abort();
  }, [events]);

  return (
    <section>
      <h2>Événements</h2>
      {week.data && <OpenBadge opening={week.data.opening} />}
      {week.data && <WeekGrid week={week.data} />}
      <div className="filters">
        <select aria-label="Année" value={year} onChange={(e) => setYear(e.target.value)}>
          <option>2024</option>
          <option>2025</option>
          <option>2026</option>
        </select>
        <a href="/api/events/calendar.ics">Ajouter à mon agenda</a>
      </div>
      {error && <p role="alert">{error}</p>}
      <ul className="cards">
        {events?.map((event) => (
          <li key={event.id}>
            <strong>{event.title}</strong>
            <br />
            {formatDate(event.date)}, {event.slot}
            <br />
            {plural(teams[event.id]?.team.length ?? 0, "bénévole")} pour {event.capacity} places
          </li>
        ))}
      </ul>
    </section>
  );
}
