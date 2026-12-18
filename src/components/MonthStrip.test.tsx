import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MonthStrip } from './MonthStrip'
import { item } from '@/lib/test-helpers'

describe('MonthStrip', () => {
  it('shows one column per day of the month', () => {
    render(<MonthStrip items={[]} month="2026-12-01" />)
    expect(screen.getAllByTestId(/^mday-/)).toHaveLength(31)
  })
  it('links thumbnails to their items, on the right day', () => {
    render(<MonthStrip items={[item({ id: 'x', start: '2026-12-21', title: 'Drop' })]} month="2026-12-01" />)
    const link = within(screen.getByTestId('mday-2026-12-21')).getByRole('link')
    expect(link).toHaveAttribute('href', '/items/x')
  })
  it('gives commissions a thin progress bar', () => {
    render(<MonthStrip items={[item({ type: 'Commission / Collab', stage: 'Final', start: '2026-12-02' })]} month="2026-12-01" />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '67')
  })
})
