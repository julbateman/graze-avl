import { describe, expect, it } from 'vitest'
import { htmlToLines, parseDayExpression, parseTimeToken } from './types'

describe('parseTimeToken', () => {
  it.each([
    ['noon', '12:00'],
    ['Noon', '12:00'],
    ['midnight', '00:00'],
    ['2pm', '14:00'],
    ['4:30 PM', '16:30'],
    ['12pm', '12:00'],
    ['12am', '00:00'],
    ['8AM', '08:00'],
    ['17:00', '17:00'],
  ])('parses %j as %s', (raw, expected) => {
    expect(parseTimeToken(raw)).toBe(expected)
  })

  it('reads a bare 1–11 as afternoon, since venues list food hours that way', () => {
    // "Blue Collar Diner: 4-9PM" — the 4 has no meridiem of its own.
    expect(parseTimeToken('4')).toBe('16:00')
    expect(parseTimeToken('11')).toBe('23:00')
  })

  it.each(['', 'soon', '25:00', '9:75pm', 'two'])('rejects %j', (raw) => {
    expect(parseTimeToken(raw)).toBeNull()
  })
})

describe('parseDayExpression', () => {
  it('reads a single day', () => {
    expect(parseDayExpression('Sunday:')).toEqual([0])
  })

  it('expands an en-dash range inclusively', () => {
    expect(parseDayExpression('Monday – Wednesday')).toEqual([1, 2, 3])
  })

  it('expands a range that wraps past Saturday', () => {
    expect(parseDayExpression('Friday-Sunday')).toEqual([5, 6, 0])
  })

  it('treats "&" as a list, not a range', () => {
    expect(parseDayExpression('Monday & Friday')).toEqual([1, 5])
  })

  it('returns nothing when no day is named', () => {
    expect(parseDayExpression('Weekends')).toEqual([])
  })
})

describe('htmlToLines', () => {
  it('splits block elements into trimmed lines and decodes common entities', () => {
    const html = '<p>Sunday:</p><ul><li>Happy&nbsp;Belly: Noon&#8211;3PM</li></ul><br/>Rock &amp; Roll'
    expect(htmlToLines(html)).toEqual(['Sunday:', 'Happy Belly: Noon-3PM', 'Rock & Roll'])
  })

  it('drops script and style contents entirely', () => {
    const html = '<style>.x{color:red}</style><script>alert("hi")</script><p>Kept</p>'
    expect(htmlToLines(html)).toEqual(['Kept'])
  })
})
