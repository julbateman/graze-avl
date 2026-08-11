import {
  type ScrapeSource,
  type ScrapedSlot,
  htmlToLines,
  parseDayExpression,
  parseTimeToken,
} from '../types'

/**
 * Hi-Wire Brewing — RAD Beer Garden.
 *
 * The page carries a "Great Food" section written as prose, with a day heading
 * followed by one or more "Truck: start-end" lines:
 *
 *   Sunday:
 *   - Happy Belly: Noon-3PM
 *   - Blue Collar Diner: 4-9PM
 *   Monday - Wednesday:
 *   - Blue Collar Diner: 2pm-9pm
 *
 * Plus a separate Summit Coffee block ("Open from 8AM - 2PM daily").
 *
 * This is human-edited copy, not structured data, so the parser is deliberately
 * conservative: it only emits a slot when it can resolve both a day expression
 * and a start/end time, and the runner records a slot count so a silent drop to
 * zero is visible in /admin rather than quietly wiping the schedule.
 */

const TIME = '(noon|midnight|\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)?)'
const SLOT_RE = new RegExp(`^[-•*\\s]*(.+?)\\s*:\\s*${TIME}\\s*-\\s*${TIME}\\s*$`, 'i')
const DAY_HEADING_RE =
  /^(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b[^:]*:?\s*$/i

/**
 * The venue's own opening hours are written in the same "label: 12pm-9pm"
 * shape as a truck slot, so they have to be excluded by name.
 */
const NOT_A_TRUCK_RE =
  /^(hours?|every ?day|open|opening hours|taproom|kitchen|bar|happy hour|today|daily)$/i

function parse(html: string): ScrapedSlot[] {
  const lines = htmlToLines(html)
  const slots: ScrapedSlot[] = []

  let currentDays: number[] = []

  for (const line of lines) {
    if (DAY_HEADING_RE.test(line)) {
      currentDays = parseDayExpression(line)
      continue
    }

    const m = line.match(SLOT_RE)
    if (!m) continue

    const [, rawName, rawStart, rawEnd] = m
    const truckName = rawName.replace(/^[-•*\s]+/, '').trim()

    // Guard against prose that happens to look like "Something: 1-2".
    if (!truckName || truckName.length > 60 || /\s(and|or|the)\s*$/i.test(truckName)) {
      continue
    }
    // The venue's own opening hours use the same "label: 12pm-9pm" shape.
    if (NOT_A_TRUCK_RE.test(truckName)) continue
    if (currentDays.length === 0) continue

    const startTime = parseTimeToken(rawStart)
    const endTime = parseTimeToken(rawEnd)
    if (!startTime || !endTime || startTime === endTime) continue

    for (const dayOfWeek of currentDays) {
      slots.push({ truckName, dayOfWeek, startTime, endTime })
    }
  }

  // Summit Coffee sits outside the day-by-day section: it's named in one line
  // ("grab some coffee at Summit Coffee Food Truck!") and its hours appear in a
  // separate bullet a few lines later ("Open from 8AM - 2PM daily"). Look for
  // the name anywhere, then for an everyday time range in the lines after it.
  const summitIndex = lines.findIndex((l) => /summit coffee/i.test(l))

  if (summitIndex !== -1) {
    const RANGE_RE = new RegExp(`${TIME}\\s*-\\s*${TIME}`, 'i')
    const window = lines.slice(summitIndex, summitIndex + 6)
    const isEveryday = window.some((l) => /\bdaily\b|7[- ]days a week/i.test(l))
    const timesLine = window.find((l) => RANGE_RE.test(l) && /open|am|pm/i.test(l))
    const times = timesLine?.match(RANGE_RE)

    if (isEveryday && times) {
      const startTime = parseTimeToken(times[1])
      const endTime = parseTimeToken(times[2])
      if (startTime && endTime && startTime !== endTime) {
        for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
          slots.push({ truckName: 'Summit Coffee', dayOfWeek, startTime, endTime })
        }
      }
    }
  }

  // De-duplicate: the same truck/day/time can appear in more than one section.
  const seen = new Set<string>()
  return slots.filter((s) => {
    const key = `${s.truckName.toLowerCase()}|${s.dayOfWeek}|${s.startTime}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export const hiWireRad: ScrapeSource = {
  key: 'hi-wire-rad',
  name: 'Hi-Wire Brewing RAD Beer Garden',
  url: 'https://hiwirebrewing.com/rad-beer-garden-asheville/',
  parse,
}
