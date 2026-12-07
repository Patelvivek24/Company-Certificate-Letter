const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Parses YYYY-MM-DD as a local date (avoids the UTC shift of `new Date(str)`). */
export function parseISO(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "2026-12-07" -> "07 December 2026" */
export function formatDate(value: string): string {
  const d = parseISO(value);
  if (!d) return "";
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Inclusive duration, e.g. "6 months", "1 year and 2 months", "45 days". */
export function formatDuration(start: string, end: string): string {
  const s = parseISO(start);
  const e = parseISO(end);
  if (!s || !e || e < s) return "";

  const endExclusive = new Date(e);
  endExclusive.setDate(endExclusive.getDate() + 1);

  let months =
    (endExclusive.getFullYear() - s.getFullYear()) * 12 +
    (endExclusive.getMonth() - s.getMonth());
  let days = endExclusive.getDate() - s.getDate();
  if (days < 0) {
    months -= 1;
    days += new Date(
      endExclusive.getFullYear(),
      endExclusive.getMonth(),
      0,
    ).getDate();
  }

  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

  if (years === 0 && remMonths === 0) return plural(days, "day");

  const parts: string[] = [];
  if (years) parts.push(plural(years, "year"));
  if (remMonths) parts.push(plural(remMonths, "month"));
  // Mention leftover days only for short (under a year) tenures.
  if (days && years === 0) parts.push(plural(days, "day"));
  return joinList(parts);
}

/** ["a","b","c"] -> "a, b and c" */
export function joinList(items: string[]): string {
  const list = items.map((i) => i.trim()).filter(Boolean);
  if (list.length <= 1) return list[0] ?? "";
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

export function splitLines(value: string): string[] {
  return (value ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s•\-*]+/, "").trim())
    .filter(Boolean);
}
