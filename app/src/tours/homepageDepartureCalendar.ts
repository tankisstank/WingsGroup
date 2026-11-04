import { toBusinessCalendarDay } from './businessCalendar'

export type HomepageHolidayCalendar = {
  year: number
  holidays: string[]
  substituteHolidays: string[]
  sourceUrl: string
  preparedBy: string
  confirmedBy: string
  confirmedAt: string
}

export const MAX_ROUTES = 32
export const MAX_CALENDARS = 101
export const MAX_STRING_LENGTH = 200
export const MAX_KEY_LENGTH = 64
export const MAX_MARKETS_PER_ROUTE = 32
export const MAX_PRODUCTS_PER_ROUTE = 200
export const MAX_HOLIDAYS_PER_YEAR = 366
export const MAX_THRESHOLD_DAYS = 366

export const isValidStrictDateParts = (year: number, month: number, day: number): boolean => {
  if (year < 2000 || year > 2100) return false
  if (month < 1 || month > 12) return false
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const daysInMonth = [31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return day >= 1 && day <= daysInMonth[month - 1]
}

export const parseStrictDateOnlyString = (
  value: string,
): { year: number; month: number; day: number } | null => {
  const match = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!isValidStrictDateParts(year, month, day)) return null
  return { year, month, day }
}

export const validateDateStringComponent = (value: string): boolean => {
  const match =
    /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(?:T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.\d+)?)?(?:[zZ]|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?$/.exec(
      value,
    )
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return isValidStrictDateParts(year, month, day)
}

export const isStrictDateValid = (value: unknown): boolean => {
  if (value === null || value === undefined || value === '') return false
  if (typeof value === 'string') {
    return validateDateStringComponent(value.trim())
  }
  if (value instanceof Date) {
    return !Number.isNaN(value.getTime())
  }
  if (typeof value === 'number') {
    const d = new Date(value)
    return !Number.isNaN(d.getTime())
  }
  return false
}

export const isValidHttpUrl = (value: string): boolean => {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export const isValidStrictConfirmationTimestamp = (value: unknown): boolean => {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed) return false

  const match =
    /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.\d+)?)?([zZ]|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(
      trimmed,
    )
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!isValidStrictDateParts(year, month, day)) return false

  const time = new Date(trimmed).getTime()
  return !Number.isNaN(time)
}

export const canonicalTourProductID = (id: unknown): string | null => {
  if (typeof id === 'number') {
    return Number.isSafeInteger(id) && id > 0 ? String(id) : null
  }
  if (typeof id === 'string') {
    if (!/^[1-9][0-9]*$/.test(id)) return null
    const num = Number(id)
    return Number.isSafeInteger(num) && num > 0 ? String(num) : null
  }
  return null
}

export const isCalendarConfirmed = (
  calendar: HomepageHolidayCalendar,
  now: unknown,
): boolean => {
  if (!calendar || typeof calendar !== 'object') return false
  if (typeof calendar.year !== 'number' || calendar.year < 2000 || calendar.year > 2100) {
    return false
  }
  if (
    typeof calendar.sourceUrl !== 'string' ||
    !calendar.sourceUrl.trim() ||
    !isValidHttpUrl(calendar.sourceUrl.trim())
  ) {
    return false
  }
  if (typeof calendar.preparedBy !== 'string' || !calendar.preparedBy.trim()) return false
  if (typeof calendar.confirmedBy !== 'string' || !calendar.confirmedBy.trim()) return false
  if (
    typeof calendar.confirmedAt !== 'string' ||
    !isValidStrictConfirmationTimestamp(calendar.confirmedAt)
  ) {
    return false
  }

  const confirmedTime = new Date(calendar.confirmedAt).getTime()
  if (Number.isNaN(confirmedTime)) return false

  let nowTime: number
  if (now instanceof Date) {
    nowTime = now.getTime()
  } else if (typeof now === 'string' || typeof now === 'number') {
    nowTime = new Date(now).getTime()
  } else {
    nowTime = Date.now()
  }

  if (!Number.isNaN(nowTime) && confirmedTime > nowTime) return false
  return true
}

export const countHomepageWorkingDays = (
  now: unknown,
  departureDate: unknown,
  calendars: HomepageHolidayCalendar[],
): number | null => {
  if (!isStrictDateValid(now) || !isStrictDateValid(departureDate)) return null

  const nowDay = toBusinessCalendarDay(now)
  const depDay = toBusinessCalendarDay(departureDate)
  if (!nowDay || !depDay) return null
  if (depDay <= nowDay) return null

  const nowYear = Number(nowDay.slice(0, 4))
  const depYear = Number(depDay.slice(0, 4))

  const confirmedCalendarByYear = new Map<number, HomepageHolidayCalendar>()
  for (const cal of calendars) {
    if (isCalendarConfirmed(cal, now)) {
      confirmedCalendarByYear.set(cal.year, cal)
    }
  }

  for (let year = nowYear; year <= depYear; year++) {
    if (!confirmedCalendarByYear.has(year)) {
      return null
    }
  }

  const holidaySet = new Set<string>()
  for (let year = nowYear; year <= depYear; year++) {
    const cal = confirmedCalendarByYear.get(year)!
    for (const d of cal.holidays) holidaySet.add(d)
    for (const d of cal.substituteHolidays) holidaySet.add(d)
  }

  const [nY, nM, nD] = nowDay.split('-').map(Number)
  const [dY, dM, dD] = depDay.split('-').map(Number)
  const currentUtc = Date.UTC(nY, nM - 1, nD)
  const endUtc = Date.UTC(dY, dM - 1, dD)

  let workingDays = 0
  for (let t = currentUtc + 86_400_000; t < endUtc; t += 86_400_000) {
    const d = new Date(t)
    const dayOfWeek = d.getUTCDay()
    if (dayOfWeek === 0 || dayOfWeek === 6) continue
    const dateStr = d.toISOString().slice(0, 10)
    if (holidaySet.has(dateStr)) continue
    workingDays++
  }

  return workingDays
}
