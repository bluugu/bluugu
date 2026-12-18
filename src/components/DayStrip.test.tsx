import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { navMock } from './test-utils'
vi.mock('next/navigation', () => navMock())
import { DayStrip } from './DayStrip'
import { item } from '@/lib/test-helpers'

const column = (d: string) => screen.getByTestId(`day-${d}`)

describe('DayStrip', () => {
  it('stacks a day’s cards in its column', () => {
    const a = item({ start: '2026-12-18', type: 'Content' })
    const b = item({ start: '2026-12-18', type: 'Product drop' })
    const c = item({ start: '2026-12-18' })
    const other = item({ start: '2026-12-19' })
    render(<DayStrip items={[a, b, c, other]} anchor="2026-12-18" />)
    expect(within(column('2026-12-18')).getAllByRole('link')).toHaveLength(3)
    expect(within(column('2026-12-19')).getAllByRole('link')).toHaveLength(1)
  })
  it('opens a ±60 day window and labels columns', () => {
    render(<DayStrip items={[]} anchor="2026-12-18" />)
    expect(screen.getAllByTestId(/^day-/)).toHaveLength(121)
    expect(within(column('2026-12-18')).getByText('FRI')).toBeInTheDocument()
  })
  it('puts commissions on their due date', () => {
    render(<DayStrip items={[item({ type: 'Commission / Collab', start: '2026-12-01', end: '2026-12-17', title: 'Due thing' })]} anchor="2026-12-18" />)
    expect(within(column('2026-12-17')).getByText('Due thing')).toBeInTheDocument()
  })
})
