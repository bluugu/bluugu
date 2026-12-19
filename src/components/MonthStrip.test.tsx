import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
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

  it('shows a small text tile when an item has no image', () => {
    render(<MonthStrip items={[item({ start: '2026-12-21', title: 'Plain' })]} month="2026-12-01" />)
    expect(within(screen.getByTestId('mday-2026-12-21')).getByText('Plain')).toBeInTheDocument()
    expect(screen.queryByTestId('image-placeholder')).not.toBeInTheDocument()
  })
  it('tints event days and names the event once', () => {
    const trip = item({ id: 'trip', type: 'Event', title: 'China trip', start: '2026-11-28', end: '2026-12-03' })
    render(<MonthStrip items={[trip]} month="2026-12-01" />)
    expect(screen.getByTestId('mday-2026-12-03')).toHaveAttribute('data-periods', '1')
    expect(screen.getByTestId('mday-2026-12-04')).not.toHaveAttribute('data-periods')
    expect(within(screen.getByTestId('mday-2026-12-01')).getByRole('link', { name: /China trip/ })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /China trip/ })).toHaveLength(1)
  })
  it('zooms in', () => {
    render(<MonthStrip items={[]} month="2026-12-01" />)
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByTestId('mday-2026-12-01')).toHaveStyle({ zoom: '1.25' })
  })
})
