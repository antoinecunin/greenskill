import { Hono } from "hono";
import { db } from "./db";
import type { EventSummary, TeamMember } from "./model";
import { addDays, openingWeek } from "./reference";

const selectEvents = db.prepare("SELECT * FROM events WHERE date BETWEEN ? AND ? ORDER BY date, id");
const selectAllEvents = db.prepare("SELECT * FROM events ORDER BY date, id");
const selectEvent = db.prepare("SELECT * FROM events WHERE id = ?");
const selectVolunteer = db.prepare("SELECT id, name, skill FROM volunteers WHERE id = ?");
const selectTeam = db.prepare(
  `SELECT volunteers.id, volunteers.name, shifts.role, shifts.hours
   FROM shifts JOIN volunteers ON volunteers.id = shifts.volunteer_id
   WHERE shifts.event_id = ? ORDER BY volunteers.name, volunteers.id`,
);

const SLOT_HOURS: Record<string, [string, string]> = {
  matin: ["090000", "120000"],
  "après-midi": ["140000", "170000"],
  soir: ["183000", "210000"],
};

/** Temps donné par un bénévole depuis le début. */
export function hoursOf(volunteerId: number): number {
  const select = db.prepare("SELECT COALESCE(SUM(hours), 0) AS hours FROM shifts WHERE volunteer_id = ?");
  return Number(select.get(volunteerId)?.hours);
}

/** La norme iCalendar limite les lignes à 75 caractères ; la suite commence par une espace. */
export function foldLines(text: string): string {
  return text
    .split("\r\n")
    .map((line) => {
      const parts = [line.slice(0, 75)];
      for (let i = 75; i < line.length; i += 74) parts.push(` ${line.slice(i, i + 74)}`);
      return parts.join("\r\n");
    })
    .join("\r\n");
}

function eventBlock(event: EventSummary): string {
  const day = event.date.replaceAll("-", "");
  const [start, end] = SLOT_HOURS[event.slot] ?? ["090000", "180000"];
  return [
    "BEGIN:VEVENT",
    `UID:evenement-${event.id}@seconde-vie.example`,
    `DTSTART;TZID=Europe/Paris:${day}T${start}`,
    `DTEND;TZID=Europe/Paris:${day}T${end}`,
    `SUMMARY:${event.title}`,
    `LOCATION:${event.place}`,
    `DESCRIPTION:${event.kind} ouvert aux adhérents et aux voisins\\, ${event.capacity} places. Venez comme vous êtes.`,
    "END:VEVENT",
    "",
  ].join("\r\n");
}

export const events = new Hono()
  .get("/", (c) => {
    const from = c.req.query("from") ?? "2024-01-01";
    const to = c.req.query("to") ?? "2027-12-31";
    return c.json(selectEvents.all(from, to) as unknown as EventSummary[]);
  })
  .get("/week", (c) => {
    const monday = c.req.query("monday") ?? "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(monday)) return c.json({ error: "Date du lundi attendue" }, 400);
    const planned = selectEvents.all(monday, addDays(monday, 6)) as unknown as EventSummary[];
    return c.json({ opening: openingWeek(monday), events: planned });
  })
  .get("/calendar.ics", (c) => {
    let calendar = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Seconde Vie//FR\r\n";
    for (const event of selectAllEvents.all() as unknown as EventSummary[]) {
      calendar = foldLines(calendar + eventBlock(event));
    }
    c.header("Content-Type", "text/calendar; charset=utf-8");
    return c.body(`${calendar}END:VCALENDAR\r\n`);
  })
  .get("/:id{[0-9]+}/team", (c) => {
    const event = selectEvent.get(Number(c.req.param("id"))) as unknown as EventSummary | undefined;
    if (!event) return c.json({ error: "Événement inconnu" }, 404);
    const team = selectTeam.all(event.id) as unknown as TeamMember[];
    return c.json({ event: event.id, capacity: event.capacity, team });
  })
  .get("/volunteers/:id{[0-9]+}", (c) => {
    const volunteer = selectVolunteer.get(Number(c.req.param("id")));
    if (!volunteer) return c.json({ error: "Bénévole inconnu" }, 404);
    return c.json({ ...volunteer, hours: hoursOf(Number(volunteer.id)) });
  });
