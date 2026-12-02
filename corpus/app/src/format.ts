const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const kilos = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

export const formatPrice = (price: number) => euros.format(price);

export const formatWeight = (weight: number) => `${kilos.format(weight)} kg`;

/** "2026-12-03" devient "jeu. 3 déc. 2026" */
export function formatDate(date: string): string {
  const formatter = new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return formatter.format(new Date(date));
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count > 1 ? "s" : ""}`;
}

/** Lundi de la semaine qui contient la date donnée. */
export function mondayOf(date: Date): string {
  const day = (date.getDay() + 6) % 7;
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() - day)).toISOString().slice(0, 10);
}
