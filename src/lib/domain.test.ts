import { describe, it, expect } from 'vitest'
import { STAGES, LINES, TYPES, STATUSES, progressFor, typeColour } from './domain'

describe('domain', () => {
  it('has the exact lines, types, statuses and stages', () => {
    expect(STAGES).toEqual(['Brief', 'Concept', '3D / Sampling', 'Revisions', 'Final', 'Delivered'])
    expect(LINES).toEqual(['bluugu', 'bluu', '()gu', 'INS', 'Commission & Collab'])
    expect(TYPES).toEqual(['Content', 'Product drop', 'Product dev', 'Website live', 'Commission / Collab', 'Event'])
    expect(STATUSES).toEqual(['Idea', 'In progress', 'Ready', 'Done / Live'])
  })

  it('maps stage to progress percent, Delivered is 100', () => {
    expect(progressFor('Brief')).toBe(0)
    expect(progressFor('Concept')).toBe(17)
    expect(progressFor('3D / Sampling')).toBe(33)
    expect(progressFor('Revisions')).toBe(50)
    expect(progressFor('Final')).toBe(67)
    expect(progressFor('Delivered')).toBe(100)
    expect(progressFor(null)).toBeNull()
  })

  it('colours types, unknown is grey', () => {
    expect(typeColour('Content')).toBe('#2F6BFF')
    expect(typeColour('Product drop')).toBe('#111111')
    expect(typeColour('Product dev')).toBe('#E8890C')
    expect(typeColour('Website live')).toBe('#19A463')
    expect(typeColour('Commission / Collab')).toBe('#8A4DFF')
    expect(typeColour(null)).toBe('#BDBDBD')
  })
})

import { stageStep } from './domain'
describe('stageStep', () => {
  it('counts steps done out of 6', () => {
    expect(stageStep('Brief')).toBe(0)
    expect(stageStep('Revisions')).toBe(3)
    expect(stageStep('Delivered')).toBe(6)
  })
})

describe('event colours', () => {
  it('offers 8 distinct colours, pink first', async () => {
    const { EVENT_COLOURS, eventColourHex } = await import('./domain')
    expect(EVENT_COLOURS).toEqual(['Pink', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Grey'])
    expect(new Set(EVENT_COLOURS.map(eventColourHex)).size).toBe(8)
  })
  it('tints a period in its chosen colour, or Event pink when none is chosen', async () => {
    const { periodColour, periodTint, eventColourHex } = await import('./domain')
    expect(periodColour({ type: 'Event', colour: 'Blue' })).toBe(eventColourHex('Blue'))
    expect(periodColour({ type: 'Event', colour: null })).toBe(eventColourHex('Pink'))
    expect(periodTint({ type: 'Event', colour: 'Green' })).toBe(`${eventColourHex('Green')}1F`)
  })
})
