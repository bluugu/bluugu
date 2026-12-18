import { describe, it, expect } from 'vitest'
import { parseViewState, serializeViewState, DEFAULT_VIEW } from './view-state'

describe('view state', () => {
  it('parses known params', () => {
    expect(parseViewState(new URLSearchParams('view=month&lines=bluu,INS'))).toMatchObject({ view: 'month', lines: ['bluu', 'INS'] })
    expect(parseViewState(new URLSearchParams('date=2026-12-21&season=SS27&group=date'))).toMatchObject({ anchor: '2026-12-21', season: 'SS27', group: 'date' })
  })
  it('falls back to defaults on nonsense', () => {
    expect(parseViewState(new URLSearchParams('lines=nonsense')).lines).toBe('all')
    expect(parseViewState(new URLSearchParams('view=year&date=tomorrow&group=x'))).toEqual(DEFAULT_VIEW)
  })
  it('handles the ()gu line name', () => {
    const s = serializeViewState({ ...DEFAULT_VIEW, lines: ['()gu'] })
    expect(parseViewState(new URLSearchParams(s)).lines).toEqual(['()gu'])
  })
  it('omits defaults', () => {
    expect(serializeViewState({ view: 'week', lines: 'all', anchor: null, season: null, group: 'line' })).toBe('')
    expect(serializeViewState({ ...DEFAULT_VIEW, view: 'month', anchor: '2026-12-01' })).toBe('view=month&date=2026-12-01')
  })
})
