import { describe, it, expect } from 'vitest'
import { formToInput, setDueDate, dueDateOf } from './item-form'

function fd(o: Record<string, string | string[]>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x)
  return f
}

describe('formToInput', () => {
  it('requires a title', () => {
    const r = formToInput(fd({ title: '  ' }))
    expect(r).toMatchObject({ ok: false, errors: { title: expect.any(String) } })
  })
  it('requires end on or after start', () => {
    expect(formToInput(fd({ title: 'x', start: '2026-12-20', end: '2026-12-18' }))).toMatchObject({ ok: false, errors: { end: expect.any(String) } })
  })
  it('requires a start when there is an end', () => {
    expect(formToInput(fd({ title: 'x', end: '2026-12-18' }))).toMatchObject({ ok: false, errors: { start: expect.any(String) } })
  })
  it('collapses a same-day range', () => {
    const r = formToInput(fd({ title: 'x', start: '2026-12-18', end: '2026-12-18' }))
    expect(r).toMatchObject({ ok: true, input: { start: '2026-12-18', end: null } })
  })
  it('reads every field and drops unknown options', () => {
    const r = formToInput(fd({
      title: ' Teaser ', line: '()gu', type: 'Content', status: 'Ready', start: '2026-12-18', end: '',
      collectionId: 'c1', link: ' https://bluugu.com ', client: '', stage: 'Nope', format: 'reel', hook: 'Wait', platform: 'instagram',
      notes: 'Owner: me', newUploadIds: ['u1', 'u2'], keepImageKeys: ['k1'],
    }))
    expect(r).toEqual({ ok: true, input: {
      title: 'Teaser', line: '()gu', type: 'Content', status: 'Ready', start: '2026-12-18', end: null,
      collectionId: 'c1', link: 'https://bluugu.com', client: null, stage: null, format: 'reel', hook: 'Wait', platform: 'instagram',
      notes: 'Owner: me', newUploadIds: ['u1', 'u2'], keepImageKeys: ['k1'], colour: null,
    } })
  })
  it('rejects a malformed date', () => {
    expect(formToInput(fd({ title: 'x', start: '18/12/2026' }))).toMatchObject({ ok: false, errors: { start: expect.any(String) } })
  })
})

describe('setDueDate', () => {
  it('fills the start when there is none', () => {
    expect(setDueDate({ start: null, end: null }, '2026-12-17')).toEqual({ start: '2026-12-17', end: null })
  })
  it('sets the end after a start', () => {
    expect(setDueDate({ start: '2026-12-01', end: null }, '2026-12-17')).toEqual({ start: '2026-12-01', end: '2026-12-17' })
  })
  it('moves the start when due is before it', () => {
    expect(setDueDate({ start: '2026-12-20', end: null }, '2026-12-17')).toEqual({ start: '2026-12-17', end: null })
  })
  it('clearing due clears the end', () => {
    expect(setDueDate({ start: '2026-12-01', end: '2026-12-17' }, '')).toEqual({ start: '2026-12-01', end: null })
  })
  it('reads the due date', () => {
    expect(dueDateOf({ start: '2026-12-01', end: '2026-12-17' })).toBe('2026-12-17')
    expect(dueDateOf({ start: '2026-12-01', end: null })).toBe('2026-12-01')
  })
})

describe('event colour', () => {
  it('keeps the chosen colour for events', () => {
    expect(formToInput(fd({ title: 'Trip', type: 'Event', colour: 'Blue' }))).toMatchObject({ ok: true, input: { colour: 'Blue' } })
  })
  it('drops a colour on other types, and unknown colours', () => {
    expect(formToInput(fd({ title: 'x', type: 'Content', colour: 'Blue' }))).toMatchObject({ ok: true, input: { colour: null } })
    expect(formToInput(fd({ title: 'x', type: 'Event', colour: 'Teal' }))).toMatchObject({ ok: true, input: { colour: null } })
  })
})
