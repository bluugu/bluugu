import { describe, it, expect } from 'vitest'
import { seasonItems, groupSeasonItems, seasonSummary } from './season-images'
import { item } from './test-helpers'
import type { Collection } from './domain'

const col = (id: string, season: string | null): Collection => ({ id, name: id, line: null, season, cover: null, link: null })
const cols = [col('a', 'SS27'), col('b', 'SS27'), col('c', 'AW27')]
const items = [
  item({ collectionId: 'a', type: 'Product drop', line: 'bluu', start: '2026-12-21', title: 'Drop 1' }),
  item({ collectionId: 'a', type: 'Content', line: 'bluu', start: '2026-12-18' }),
  item({ collectionId: 'b', type: 'Product dev', line: 'bluugu', start: '2027-02-10', title: 'Coat' }),
  item({ collectionId: 'b', type: 'Product dev', line: 'INS', start: null, title: 'Last' }),
  item({ collectionId: 'c', type: 'Product drop', line: 'bluu', start: '2027-08-01' }),
  item({ collectionId: null, type: 'Product drop', line: 'bluu', start: '2026-12-01' }),
]

describe('season images', () => {
  it('keeps only drops and dev in the season’s collections', () => {
    const got = seasonItems('SS27', cols, items)
    expect(got.map((i) => i.type)).not.toContain('Content')
    expect(got.map((i) => i.title)).toEqual(['Drop 1', 'Coat', 'Last'])
  })
  it('groups by drop month, undated last', () => {
    expect(groupSeasonItems(seasonItems('SS27', cols, items), 'date').map((g) => g.heading)).toEqual(['Dec 2026', 'Feb 2027', 'No date'])
  })
  it('groups by line in line order', () => {
    expect(groupSeasonItems(seasonItems('SS27', cols, items), 'line').map((g) => g.heading)).toEqual(['bluugu', 'bluu', 'INS'])
  })
  it('summarises pieces, lines and drop span', () => {
    expect(seasonSummary(seasonItems('SS27', cols, items))).toBe('3 pieces · 3 lines · drops Dec 2026 – Feb 2027')
    expect(seasonSummary([])).toBe('0 pieces')
  })
})
