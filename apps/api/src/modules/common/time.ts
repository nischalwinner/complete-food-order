export type DayHours = { closed: boolean; open: string; close: string };

const MINUTE = 60_000;
const SLOT_MINUTES = 30;
const LAST_BOOKING_BEFORE_CLOSE_MINUTES = 60;

function safeZone(timeZone: string): string {
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return timeZone;
  } catch {
    return "UTC";
  }
}

export function localParts(at: Date, timeZone: string): { date: string; time: string; weekday: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: safeZone(timeZone),
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    })
      .formatToParts(at)
      .map((part) => [part.type, part.value])
  );
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  return { date, time: `${parts.hour}:${parts.minute}`, weekday: new Date(`${date}T00:00:00Z`).getUTCDay() };
}

function offsetAt(at: Date, timeZone: string): number {
  const { date, time } = localParts(at, timeZone);
  return Date.parse(`${date}T${time}:00Z`) - Math.floor(at.getTime() / MINUTE) * MINUTE;
}

/** Converts a wall-clock time in a time zone to the instant it represents. */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const wall = Date.parse(`${date}T${time}:00Z`);
  const guess = wall - offsetAt(new Date(wall), timeZone);
  return new Date(wall - offsetAt(new Date(guess), timeZone));
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

export function startOfLocalDay(at: Date, timeZone: string): Date {
  return zonedToUtc(localParts(at, timeZone).date, "00:00", timeZone);
}

export function parseHours(value: unknown): DayHours[] | null {
  return Array.isArray(value) && value.length === 7 ? (value as DayHours[]) : null;
}

/** Opening period that starts on the given local date. Closing at or before opening means after midnight. */
function periodFor(date: string, hours: DayHours[] | null, timeZone: string): { start: Date; end: Date } | null {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const day = hours ? hours[weekday] : { closed: false, open: "00:00", close: "00:00" };
  if (!day || day.closed) return null;
  const endDate = day.close <= day.open ? addDays(date, 1) : date;
  return { start: zonedToUtc(date, day.open, timeZone), end: zonedToUtc(endDate, day.close, timeZone) };
}

export function isOpenAt(at: Date, hours: DayHours[] | null, timeZone: string): boolean {
  const today = localParts(at, timeZone).date;
  return [addDays(today, -1), today].some((date) => {
    const period = periodFor(date, hours, timeZone);
    return period !== null && at >= period.start && at < period.end;
  });
}

export function bookingSlots(date: string, hours: DayHours[] | null, timeZone: string, now: Date): Date[] {
  const period = periodFor(date, hours, timeZone);
  if (!period) return [];
  const last = period.end.getTime() - LAST_BOOKING_BEFORE_CLOSE_MINUTES * MINUTE;
  const slots: Date[] = [];
  for (let at = period.start.getTime(); at <= last; at += SLOT_MINUTES * MINUTE) {
    if (at > now.getTime()) slots.push(new Date(at));
  }
  return slots;
}
