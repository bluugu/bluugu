import { describe, it, expect } from 'vitest'
import {
  daysBetween,
  addDays, compareDates, weekdayShort, weekdayLetter, formatShort, monthLabel,
  formatMonthYear, todayLocal, startOfMonth, daysInMonth,
} from './dates'

describe('dates (date-only, zone-proof)', () => {
  it('adds days across year end and leap day', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })
  it('compares', () => {
    expect(compareDates('2026-12-01', '2026-12-02')).toBeLessThan(0)
    expect(compareDates('2026-12-02', '2026-12-02')).toBe(0)
  })
  it('labels days and months in any time zone', () => {
    expect(weekdayShort('2026-12-18')).toBe('FRI')
    expect(weekdayLetter('2026-12-18')).toBe('F')
    expect(formatShort('2026-12-26')).toBe('26 Dec')
    expect(formatShort('2026-12-01')).toBe('1 Dec')
    expect(monthLabel('2026-12-18')).toBe('December 2026')
    expect(formatMonthYear('2027-02-06')).toBe('Feb 2027')
    expect(startOfMonth('2026-12-18')).toBe('2026-12-01')
    expect(daysInMonth('2026-12-18')).toBe(31)
    expect(daysInMonth('2028-02-03')).toBe(29)
  })
  it('today is the local calendar day', () => {
    const d = new Date()
    const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    expect(todayLocal()).toBe(expected)
  })
  it('counts the days between two dates', () => {
    expect(daysBetween('2026-12-18', '2026-12-22')).toBe(4)
    expect(daysBetween('2026-12-22', '2026-12-18')).toBe(-4)
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2) // across a clock change
  })
})
