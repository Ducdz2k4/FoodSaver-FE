/**
 * Date/time utilities for FoodSaver (Vietnam timezone Asia/Ho_Chi_Minh, UTC+7).
 */

const VN_TZ = "Asia/Ho_Chi_Minh";

/**
 * Convert an ISO timestamp (or Date) to `YYYY-MM-DDTHH:mm` in Vietnam time
 * for `<input type="datetime-local" />` without UTC slice(0, 16) drift.
 */
export function toVietnamDateTimeInputValue(value?: string | Date | null): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: VN_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const hour = map.hour === "24" ? "00" : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`;
}

/**
 * Convert a `<input type="datetime-local" />` value (`YYYY-MM-DDTHH:mm`)
 * interpreted as Vietnam time (UTC+07:00) into a UTC ISO string.
 */
export function fromVietnamDateTimeInputValue(localValue: string): string {
  if (!localValue) return "";
  const normalized = localValue.length === 16 ? `${localValue}:00` : localValue;
  const withOffset = normalized.includes("+") || normalized.endsWith("Z")
    ? normalized
    : `${normalized}+07:00`;
  const parsed = new Date(withOffset);
  if (Number.isNaN(parsed.getTime())) {
    return new Date(localValue).toISOString();
  }
  return parsed.toISOString();
}

export function formatVietnamDateTime(value?: string | Date | null): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: VN_TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function isOvernightShift(startTime: string, endTime: string): boolean {
  if (!startTime || !endTime) return false;
  return endTime < startTime;
}
