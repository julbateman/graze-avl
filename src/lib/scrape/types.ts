/**
 * A single recurring weekly slot as advertised on a venue's own website.
 *
 * Scrapers produce these; the runner is responsible for resolving truck names
 * to truck records and writing truck_schedules rows.
 */
export type ScrapedSlot = {
  /** Truck name exactly as printed on the venue's page. */
  truckName: string
  /** 0 = Sunday, matching truck_schedules.day_of_week. */
  dayOfWeek: number
  /** 24h "HH:MM". */
  startTime: string
  /** 24h "HH:MM". */
  endTime: string
  /** Optional social handle found alongside the name, e.g. "happybellyavl". */
  instagramHandle?: string
}

export type ScrapeSource = {
  key: string
  name: string
  url: string
  /**
   * Parse already-fetched HTML into weekly slots.
   *
   * Kept pure and synchronous so each parser can be exercised against a saved
   * copy of the page without touching the network.
   */
  parse: (html: string) => ScrapedSlot[]
}

export const DAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const

/** "noon", "2pm", "4:30 PM", "12am" -> "HH:MM". Returns null if unparseable. */
export function parseTimeToken(raw: string): string | null {
  const token = raw.trim().toLowerCase().replace(/\s+/g, '')

  if (token === 'noon') return '12:00'
  if (token === 'midnight') return '00:00'

  const m = token.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)?$/)
  if (!m) return null

  let hour = parseInt(m[1], 10)
  const minute = m[2] ? parseInt(m[2], 10) : 0
  const meridiem = m[3]

  if (hour > 23 || minute > 59) return null

  if (meridiem === 'pm' && hour < 12) hour += 12
  if (meridiem === 'am' && hour === 12) hour = 0

  // No meridiem: assume a venue means afternoon/evening for 1-11.
  if (!meridiem && hour >= 1 && hour <= 11) hour += 12

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

/**
 * Expands a day expression into day-of-week numbers.
 * Handles "Sunday", "Monday – Wednesday", "Friday-Saturday", "Monday & Friday".
 */
export function parseDayExpression(raw: string): number[] {
  const text = raw.toLowerCase().replace(/[–—]/g, '-')
  // Order by where each day appears in the text, not by calendar order, so
  // "Friday-Sunday" is Fri→Sun rather than Sun→Fri.
  const found = DAYS.map((d, i) => ({ d, i, at: text.indexOf(d) }))
    .filter((x) => x.at !== -1)
    .sort((a, b) => a.at - b.at)

  if (found.length === 0) return []
  if (found.length === 1) return [found[0].i]

  // A hyphen between exactly two day names means an inclusive range.
  if (found.length === 2 && /-/.test(text)) {
    const [a, b] = found
    const out: number[] = []
    for (let i = a.i; ; i = (i + 1) % 7) {
      out.push(i)
      if (i === b.i) break
      if (out.length > 7) break
    }
    return out
  }

  return found.map((x) => x.i)
}

/** Collapses HTML to plain text lines for prose-style schedule sections. */
export function htmlToLines(html: string): string[] {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|br)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#8217;|&rsquo;/gi, "'")
    .replace(/&#8211;|&ndash;/gi, '-')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}
