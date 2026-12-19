import { describe, it, expect, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { navMock } from './test-utils'
vi.mock('next/navigation', () => navMock())
const moveItem = vi.fn()
vi.mock('@/app/actions', () => ({ moveItem: (...a: unknown[]) => moveItem(...a) }))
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
  it('zooms in smoothly', async () => {
    render(<MonthStrip items={[]} month="2026-12-01" />)
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    await waitFor(() => expect(screen.getByLabelText('Month').style.getPropertyValue('--zoom')).toBe('1.25'))
  })
  it('moves a thumbnail to another day with press and hold', () => {
    vi.useFakeTimers()
    moveItem.mockResolvedValue({ ok: true })
    render(<MonthStrip items={[item({ id: 'tee', start: '2026-12-18', title: 'Eye tee', lastEdited: 'V1' })]} month="2026-12-01" />)
    const thumb = screen.getByRole('link', { name: /Eye tee/ })
    fireEvent.mouseDown(thumb, { button: 0, clientX: 100, clientY: 200 })
    act(() => { vi.advanceTimersByTime(300) })
    document.elementFromPoint = () => screen.getByTestId('mday-2026-12-03')
    fireEvent.mouseMove(window, { clientX: 40, clientY: 200 })
    fireEvent.mouseUp(window, { clientX: 40, clientY: 200 })
    expect(moveItem).toHaveBeenCalledWith('tee', '2026-12-03', 'V1')
    expect(within(screen.getByTestId('mday-2026-12-03')).getByRole('link', { name: /Eye tee/ })).toBeInTheDocument()
    vi.useRealTimers()
  })
})
