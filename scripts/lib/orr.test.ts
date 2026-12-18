// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { planOrrImport, ORR_TITLE } from './orr'

const rows = [
  ['Fri 27 Nov', 'Direction locked · cadence set · blockers owned', 'Both'],
  ['Fri 4 Dec', 'Design & visuals locked', 'Both'],
  ['w/c 7 Dec', '3D modelling · Disney concept submitted', 'bluugu / ORR'],
  ['w/c 14 Dec', 'Prototype printed · sample to Korea', 'bluugu'],
  ['~14–28 Dec', 'China development — Lucius + Kior on site', 'bluugu'],
  ['Late Dec', 'Final sample complete', 'bluugu'],
  ['Early Jan', 'Pre-production sample to Disney', 'ORR'],
  ['Mid Jan', 'Approval · production input', 'ORR / factory'],
  ['Fri 22 Jan', 'Production complete and shipped — hard deadline', 'Factory'],
  ['6 Feb', 'Chinese New Year — 2 week shutdown', '—'],
  ['Mar wk 2', 'Launch', 'ORR'],
].map(([date, milestone, owner]) => ({ date, milestone, owner }))
const images = Array.from({ length: 10 }, (_, i) => ({ url: `https://files/${i}.jpeg`, name: `${i}.jpeg` }))
const empty = { collections: [], items: [] }

const expected: [string, string, string, string | null][] = [
  ['Direction locked · cadence set · blockers owned', 'Commission / Collab', '2026-11-27', null],
  ['Design & visuals locked', 'Product dev', '2026-12-04', null],
  ['3D modelling · Disney concept submitted', 'Product dev', '2026-12-07', '2026-12-11'],
  ['Prototype printed · sample to Korea', 'Product dev', '2026-12-14', '2026-12-18'],
  ['China development — Lucius + Kior on site', 'Product dev', '2026-12-14', '2026-12-28'],
  ['Final sample complete', 'Product dev', '2026-12-28', null],
  ['Pre-production sample to Disney', 'Commission / Collab', '2027-01-05', null],
  ['Approval · production input', 'Commission / Collab', '2027-01-15', null],
  ['Production complete and shipped — hard deadline', 'Product dev', '2027-01-22', null],
  ['Chinese New Year — 2 week shutdown', 'Commission / Collab', '2027-02-06', '2027-02-20'],
  ['Launch', 'Product drop', '2027-03-08', '2027-03-12'],
]

describe('planOrrImport', () => {
  const plan = planOrrImport(rows, images, empty)
  it('maps all 11 milestones exactly', () => {
    expect(plan.unmapped).toEqual([])
    const milestones = plan.items.slice(1)
    expect(milestones.map((i) => [i.title, i.type, i.start, i.end])).toEqual(expected)
    for (const m of milestones) expect(m).toMatchObject({ line: 'Commission & Collab', status: null })
    expect(milestones[0].notes).toBe('Owner: Both')
    expect(milestones[9].notes).toBeNull()
  })
  it('adds the overall project item with every reference image', () => {
    expect(plan.items[0]).toMatchObject({ title: ORR_TITLE, type: 'Commission / Collab', client: 'ORR', start: '2026-11-27', end: '2027-03-12', stage: '3D / Sampling', line: 'Commission & Collab' })
    expect(plan.overallImages).toEqual(images)
  })
  it('creates the collection with the first footwear image as cover', () => {
    expect(plan.collection).toMatchObject({ name: ORR_TITLE, line: 'Commission & Collab', season: 'SS27', cover: images[0], link: 'https://www.notion.so/4243fcd95e9f817a802ac956fca5afe6', exists: false })
  })
  it('adds nothing new on a second run', () => {
    const existing = { collections: [{ id: 'c1', name: ORR_TITLE }], items: [ORR_TITLE, ...expected.map((e) => e[0])].map((title) => ({ title, collectionId: 'c1' })) }
    const again = planOrrImport(rows, images, existing)
    expect(again.items).toEqual([])
    expect(again.collection.exists).toBe(true)
  })
  it('reports rows it cannot place', () => {
    expect(planOrrImport([{ date: 'Someday', milestone: 'x', owner: '' }], [], empty).unmapped).toEqual(['Someday — x'])
  })
})
