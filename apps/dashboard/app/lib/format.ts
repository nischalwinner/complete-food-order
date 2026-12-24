function digits(currency: string): number {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

/** Amounts are whole minor units (pence, cents). */
export function money(amount: number, currency: string): string {
  const value = amount / 10 ** digits(currency);
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency, currencyDisplay: "narrowSymbol" }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function toMinor(value: number, currency: string): number {
  return Math.round(value * 10 ** digits(currency));
}

export function fromMinor(amount: number, currency: string): string {
  return (amount / 10 ** digits(currency)).toFixed(digits(currency));
}

const MINUTE = 60_000;

export function localParts(at: Date, timeZone: string): { date: string; time: string } {
  const options: Intl.DateTimeFormatOptions = {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  };
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat("en-CA", { ...options, timeZone });
  } catch {
    format = new Intl.DateTimeFormat("en-CA", { ...options, timeZone: "UTC" });
  }
  const parts = Object.fromEntries(format.formatToParts(at).map((part) => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

/** The instant a restaurant's wall clock shows this date and time, whatever zone this device is in. */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const wall = Date.parse(`${date}T${time}:00Z`);
  const offset = (at: number): number => {
    const local = localParts(new Date(at), timeZone);
    return Date.parse(`${local.date}T${local.time}:00Z`) - Math.floor(at / MINUTE) * MINUTE;
  };
  return new Date(wall - offset(wall - offset(wall)));
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

export function dayLabel(date: string, today: string): string {
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  if (date === addDays(today, -1)) return "Yesterday";
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

export function minutesSince(iso: string, now = Date.now()): number {
  return Math.max(0, Math.floor((now - Date.parse(iso)) / MINUTE));
}

export function duration(minutes: number): string {
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

let lastId = 0;

/** A key that is unique on this page. crypto.randomUUID is missing on sites without HTTPS. */
export function localId(): string {
  lastId += 1;
  return `${Date.now().toString(36)}-${lastId}-${Math.random().toString(36).slice(2, 8)}`;
}
