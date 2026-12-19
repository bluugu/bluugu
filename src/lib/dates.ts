// Date-only helpers. Dates are 'YYYY-MM-DD' strings; all maths uses UTC parts
// so the server's or browser's time zone can never shift a day.

const DAY_MS = 86_400_000
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function isDateString(v: unknown): v is string {
  if (typeof v !== 'string' || !DATE_RE.test(v)) return false
  const [y, m, d] = parts(v)
  return m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m)
}

function parts(d: string): [number, number, number] {
  return [Number(d.slice(0, 4)), Number(d.slice(5, 7)), Number(d.slice(8, 10))]
}

function toUtc(d: string): number {
  const [y, m, day] = parts(d)
  return Date.UTC(y, m - 1, day)
}

function fromUtc(ms: number): string {
  const t = new Date(ms)
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function daysIn(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

export function addDays(d: string, n: number): string {
  return fromUtc(toUtc(d) + n * DAY_MS)
}

/** Whole days from `a` to `b` (negative when `b` is earlier). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b) - toUtc(a)) / DAY_MS)
}

export function compareDates(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function weekdayShort(d: string): (typeof WEEKDAYS)[number] {
  return WEEKDAYS[new Date(toUtc(d)).getUTCDay()]
}

export function weekdayLetter(d: string): string {
  return weekdayShort(d)[0]
}

export function formatShort(d: string): string {
  const [, m, day] = parts(d)
  return `${day} ${MONTHS[m - 1].slice(0, 3)}`
}

export function monthLabel(d: string): string {
  const [y, m] = parts(d)
  return `${MONTHS[m - 1]} ${y}`
}

export function formatMonthYear(d: string): string {
  const [y, m] = parts(d)
  return `${MONTHS[m - 1].slice(0, 3)} ${y}`
}

export function todayLocal(): string {
  const t = new Date()
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
}

export function startOfMonth(d: string): string {
  return `${d.slice(0, 7)}-01`
}

export function daysInMonth(d: string): number {
  const [y, m] = parts(d)
  return daysIn(y, m)
}

export function addMonths(d: string, n: number): string {
  const [y, m] = parts(d)
  const total = y * 12 + (m - 1) + n
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}-01`
}

export function dayOfMonth(d: string): number {
  return parts(d)[2]
}
