// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { planSchemaChanges, planBackfill, progressFormula, progressForFormula, COLLECTIONS_SCHEMA } from './notion-plan'

const contentPlanSchema = {
  title: 'Content Plan',
  properties: {
    Title: { type: 'title' }, Date: { type: 'date' }, Format: { type: 'select' }, Hook: { type: 'rich_text' },
    Platform: { type: 'select' }, Posted: { type: 'checkbox' },
  },
}
const alreadyMigratedSchema = {
  title: 'Planner',
  properties: {
    ...contentPlanSchema.properties,
    Line: { type: 'select' }, Type: { type: 'select' }, Status: { type: 'select' }, Collection: { type: 'relation' },
    Images: { type: 'files' }, Link: { type: 'url' }, Client: { type: 'rich_text' }, Stage: { type: 'select' }, Progress: { type: 'formula' },
  },
}

describe('planSchemaChanges', () => {
  it('adds every planner property and renames the database', () => {
    const changes = planSchemaChanges(contentPlanSchema)
    expect(changes.filter((c) => c.kind === 'addProperty').map((c) => c.name)).toEqual(
      expect.arrayContaining(['Line', 'Type', 'Status', 'Collection', 'Images', 'Link', 'Client', 'Stage', 'Progress']),
    )
    expect(changes).toContainEqual(expect.objectContaining({ kind: 'renameDatabase', name: 'Planner' }))
  })
  it('is empty when already migrated', () => {
    expect(planSchemaChanges(alreadyMigratedSchema)).toEqual([])
  })
  it('flags a property of the wrong type instead of changing it', () => {
    const changes = planSchemaChanges({ ...alreadyMigratedSchema, properties: { ...alreadyMigratedSchema.properties, Status: { type: 'status' } } })
    expect(changes).toEqual([expect.objectContaining({ kind: 'warning', name: 'Status' })])
  })
  it('uses the exact select options', () => {
    const line = planSchemaChanges(contentPlanSchema).find((c) => c.kind === 'addProperty' && c.name === 'Line')!
    expect(JSON.stringify(line)).toContain('Commission & Collab')
  })
})

describe('progressFormula', () => {
  it('matches the planner percentages', () => {
    const f = progressFormula()
    for (const [stage, p] of [['Brief', 0], ['Concept', 17], ['3D / Sampling', 33], ['Revisions', 50], ['Final', 67], ['Delivered', 100]] as const) {
      expect(f).toContain(`prop("Stage") == "${stage}", ${p}`)
      expect(progressForFormula(stage)).toBe(p)
    }
  })
})

describe('planBackfill', () => {
  it('fills only blank fields, status from Posted', () => {
    expect(planBackfill([{ id: '1', title: 'a', Posted: true, Type: null, Line: null, Status: null }])[0].set).toEqual({ Type: 'Content', Line: 'bluugu', Status: 'Done / Live' })
    expect(planBackfill([{ id: '3', title: 'b', Posted: false, Type: null, Line: 'INS', Status: null }])[0].set).toEqual({ Type: 'Content', Status: 'Idea' })
  })
  it('skips complete rows', () => {
    expect(planBackfill([{ id: '2', title: 'c', Posted: false, Type: 'Product dev', Line: 'INS', Status: 'Ready' }])).toEqual([])
  })
})

describe('COLLECTIONS_SCHEMA', () => {
  it('has the collection fields', () => {
    expect(Object.keys(COLLECTIONS_SCHEMA)).toEqual(['Name', 'Line', 'Season', 'Cover', 'Link'])
  })
})
