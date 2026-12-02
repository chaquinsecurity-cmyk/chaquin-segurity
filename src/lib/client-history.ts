export const HISTORY_WINDOW_DAYS = 30;
export const MINUTES_IN_DAY = 24 * 60;

export function historyCutoffMs() {
  return Date.now() - HISTORY_WINDOW_DAYS * 24 * 60 * 60 * 1000;
}

export function isHistoryWithinWindow(isoOrDate: string | Date) {
  const time =
    isoOrDate instanceof Date ? isoOrDate.getTime() : new Date(isoOrDate).getTime();
  if (Number.isNaN(time)) return false;
  return time >= historyCutoffMs() && time <= Date.now() + 60 * 1000;
}

export function startOfLocalDay(isoOrDate: string | Date) {
  const date =
    isoOrDate instanceof Date ? new Date(isoOrDate) : new Date(isoOrDate);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function endOfLocalDay(isoOrDate: string | Date) {
  const start = startOfLocalDay(isoOrDate);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
}

export function isHistoryDayWithinWindow(isoOrDate: string | Date) {
  const start = startOfLocalDay(isoOrDate);
  if (Number.isNaN(start.getTime())) return false;
  return start.getTime() >= historyCutoffMs() && start.getTime() <= Date.now();
}

export function minutesFromMidnight(isoOrDate: string | Date) {
  const date =
    isoOrDate instanceof Date ? new Date(isoOrDate) : new Date(isoOrDate);
  return date.getHours() * 60 + date.getMinutes();
}

export function applyMinutesToDay(isoOrDate: string | Date, minutes: number) {
  const start = startOfLocalDay(isoOrDate);
  const clamped = Math.min(MINUTES_IN_DAY - 1, Math.max(0, Math.round(minutes)));
  return new Date(start.getTime() + clamped * 60 * 1000);
}

export function padTime(value: number) {
  return String(value).padStart(2, "0");
}

export function toDateTimeLocalValue(date: Date) {
  return `${date.getFullYear()}-${padTime(date.getMonth() + 1)}-${padTime(date.getDate())}T${padTime(date.getHours())}:${padTime(date.getMinutes())}`;
}

export function formatClockFromMinutes(minutes: number) {
  const clamped = Math.min(MINUTES_IN_DAY, Math.max(0, minutes));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${padTime(hours)}:${padTime(mins)}`;
}
