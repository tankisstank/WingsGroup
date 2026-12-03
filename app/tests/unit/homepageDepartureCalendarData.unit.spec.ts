import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  countHomepageWorkingDays,
  defaultHomepageDeparturePolicy,
  isCalendarConfirmed,
  parseHomepageDeparturePolicy,
  type HomepageHolidayCalendar,
} from '@/tours/homepageDeparturePolicy'

const calendarPath = resolve(
  process.cwd(),
  '../docs/stories/epics/E07-tour-product-platform/US-094-wingsgo-homepage-working-day-departures/calendar-vn-public-sector-2026-2027.json',
)
const calendars = JSON.parse(readFileSync(calendarPath, 'utf8')) as HomepageHolidayCalendar[]

describe('US094 approved Vietnam public-sector calendars', () => {
  it('accepts the source-backed calendar bundle without changing route defaults', () => {
    const policy = parseHomepageDeparturePolicy({ ...defaultHomepageDeparturePolicy, calendars })

    expect(policy).not.toBeNull()
    expect(policy?.routes).toEqual(defaultHomepageDeparturePolicy.routes)
    expect(calendars.map((calendar) => calendar.year)).toEqual([2026, 2027])
    for (const calendar of calendars) {
      expect(calendar.holidays).toHaveLength(12)
      expect(calendar.substituteHolidays).toHaveLength(3)
      expect(new Set([...calendar.holidays, ...calendar.substituteHolidays]).size).toBe(15)
      expect(calendar.confirmedBy).toContain('Người dùng')
      expect(isCalendarConfirmed(calendar, '2026-11-05T00:00:00+07:00')).toBe(true)
    }
  })

  it.each([
    ['2026-11-05', '2026-11-26', 13],
    ['2026-11-05', '2026-11-27', 14],
    ['2026-12-31', '2027-01-05', 1],
    ['2027-02-03', '2027-02-11', 0],
    ['2027-04-29', '2027-05-04', 0],
    ['2027-11-23', '2027-11-25', 0],
  ])('counts %s to %s as %i exclusive working days', (today, departure, expected) => {
    expect(countHomepageWorkingDays(today, departure, calendars)).toBe(expected)
  })

  it('records approved swaps and compensations rather than rejected extended proposals', () => {
    const [calendar2026, calendar2027] = calendars

    expect(calendar2026.substituteHolidays).toEqual([
      '2026-01-02',
      '2026-04-27',
      '2026-08-31',
    ])
    expect(calendar2026.holidays).toContain('2026-11-24')
    expect(calendar2026.substituteHolidays).not.toContain('2026-11-23')
    expect(calendar2027.substituteHolidays).toEqual([
      '2027-02-09',
      '2027-02-10',
      '2027-05-03',
    ])
    expect(calendar2027.holidays).toContain('2027-04-16')
    expect(calendar2027.holidays).toContain('2027-11-24')
    expect(calendar2027.substituteHolidays).not.toContain('2027-02-12')
  })

  it('does not assume a calendar for 2028', () => {
    expect(countHomepageWorkingDays('2027-12-30', '2028-01-04', calendars)).toBeNull()
  })
})
