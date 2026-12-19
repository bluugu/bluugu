import { afterEach, describe, it, expect, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { navMock } from './test-utils'
vi.mock('next/navigation', () => navMock())
const moveItem = vi.fn()
vi.mock('@/app/actions', () => ({ moveItem: (...a: unknown[]) => moveItem(...a) }))
import { DayStrip } from './DayStrip'
import { item } from '@/lib/test-helpers'

const column = (d: string) => screen.getByTestId(`day-${d}`)
const hexToRgb = (h: string) => `rgba(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)}`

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

  it('shows an event as a coloured period with its name once, not as a card', () => {
    const trip = item({ id: 'trip', type: 'Event', title: 'China trip', start: '2026-12-14', end: '2026-12-16' })
    render(<DayStrip items={[trip]} anchor="2026-12-18" />)
    for (const d of ['2026-12-14', '2026-12-15', '2026-12-16']) expect(column(d)).toHaveAttribute('data-periods', '1')
    expect(column('2026-12-17')).not.toHaveAttribute('data-periods')
    expect(screen.getAllByText('China trip')).toHaveLength(1)
    expect(within(column('2026-12-14')).getByRole('link', { name: /China trip/ })).toHaveAttribute('href', '/items/trip')
  })
  it('scrolls sideways when dragged with the mouse, and a drag does not open a card', () => {
    const a = item({ id: 'a', start: '2026-12-18', title: 'Card A' })
    render(<DayStrip items={[a]} anchor="2026-12-18" />)
    const strip = screen.getByLabelText('Days')
    let left = 1000
    Object.defineProperty(strip, 'scrollLeft', { configurable: true, get: () => left, set: (v: number) => { left = v } })
    const card = screen.getByRole('link', { name: /Card A/ })
    fireEvent.mouseDown(card, { button: 0, clientX: 500, clientY: 300 })
    fireEvent.mouseMove(window, { clientX: 300, clientY: 300 })
    fireEvent.mouseUp(window, { clientX: 300, clientY: 300 })
    expect(left).toBe(1200)
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    card.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
  })
  it('a plain click is not treated as a drag', () => {
    render(<DayStrip items={[item({ id: 'a', start: '2026-12-18', title: 'Card A' })]} anchor="2026-12-18" />)
    const card = screen.getByRole('link', { name: /Card A/ })
    fireEvent.mouseDown(card, { button: 0, clientX: 500, clientY: 300 })
    fireEvent.mouseUp(window, { clientX: 501, clientY: 300 })
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    card.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(false)
  })
  it('tints an event in its chosen colour', async () => {
    const { eventColourHex } = await import('@/lib/domain')
    render(<DayStrip items={[item({ id: 'trip', type: 'Event', title: 'China trip', start: '2026-12-14', end: '2026-12-16', colour: 'Blue' })]} anchor="2026-12-18" />)
    expect(column('2026-12-15').style.backgroundImage).toContain(hexToRgb(eventColourHex('Blue')))
    expect(screen.getByRole('link', { name: /China trip/ })).toHaveStyle({ color: eventColourHex('Blue') })
  })

  describe('smooth zoom', () => {
    const strip = () => screen.getByLabelText('Days', { exact: true })
    const zoomOf = () => Number(strip().style.getPropertyValue('--zoom'))
    it('glides to the next level with the buttons', async () => {
      render(<DayStrip items={[]} anchor="2026-12-18" />)
      expect(zoomOf()).toBe(1)
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
      await waitFor(() => expect(zoomOf()).toBe(1.25))
      expect(screen.getByText('125%')).toBeInTheDocument()
    })
    it('moves through in-between sizes on the way (not one jump)', async () => {
      render(<DayStrip items={[]} anchor="2026-12-18" />)
      const seen = new Set<number>()
      const watch = new MutationObserver(() => seen.add(zoomOf()))
      watch.observe(strip(), { attributes: true, attributeFilter: ['style'] })
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
      await waitFor(() => expect(zoomOf()).toBe(1.25))
      watch.disconnect()
      expect([...seen].filter((z) => z > 1 && z < 1.25).length).toBeGreaterThan(2)
    })
    it('ctrl + scroll zooms around the pointer, keeping that spot still', async () => {
      render(<DayStrip items={[]} anchor="2026-12-18" />)
      let left = 1000
      Object.defineProperty(strip(), 'scrollLeft', { configurable: true, get: () => left, set: (v: number) => { left = v } })
      fireEvent.wheel(strip(), { ctrlKey: true, deltaY: 100, clientX: 200 })
      await waitFor(() => expect(screen.queryByText('100%')).toBeNull())
      await new Promise((r) => setTimeout(r, 600))
      const z = zoomOf()
      expect(z).toBeLessThan(1)
      expect(z).toBeGreaterThanOrEqual(0.5)
      expect(left).toBeCloseTo((1000 + 200) * z - 200, 0)
    })
    it('stops at the smallest size', async () => {
      render(<DayStrip items={[]} anchor="2026-12-18" />)
      for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
      await waitFor(() => expect(zoomOf()).toBe(0.5))
      expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled()
    })
  })

  describe('press and hold to move a card', () => {
    const pointAt = (el: Element | null) => { document.elementFromPoint = () => el }
    const setup = () => {
      vi.useFakeTimers()
      const tee = item({ id: 'tee', start: '2026-12-18', title: 'Eye tee', lastEdited: 'V1' })
      render(<DayStrip items={[tee]} anchor="2026-12-18" />)
      return screen.getByRole('link', { name: /Eye tee/ })
    }
    const lift = (card: HTMLElement) => {
      fireEvent.mouseDown(card, { button: 0, clientX: 500, clientY: 300 })
      act(() => { vi.advanceTimersByTime(300) })
    }
    afterEach(() => { vi.useRealTimers(); moveItem.mockReset() })

    it('picks the card up after a short hold and drops it on another day', async () => {
      moveItem.mockResolvedValue({ ok: true })
      const card = setup()
      lift(card)
      expect(card).toHaveAttribute('data-lifted')
      pointAt(column('2026-12-21'))
      fireEvent.mouseMove(window, { clientX: 900, clientY: 300 })
      expect(column('2026-12-21')).toHaveAttribute('data-drop-target')
      fireEvent.mouseUp(window, { clientX: 900, clientY: 300 })
      expect(moveItem).toHaveBeenCalledWith('tee', '2026-12-21', 'V1')
      // moves straight away, before Notion answers
      expect(within(column('2026-12-21')).getByText('Eye tee')).toBeInTheDocument()
      expect(within(column('2026-12-18')).queryByText('Eye tee')).toBeNull()
      const click = new MouseEvent('click', { bubbles: true, cancelable: true })
      screen.getByRole('link', { name: /Eye tee/ }).dispatchEvent(click)
      expect(click.defaultPrevented).toBe(true)
    })
    it('puts the card back and says why when the save fails', async () => {
      moveItem.mockResolvedValue({ ok: false, message: 'This item changed in Notion since you opened it' })
      const card = setup()
      lift(card)
      pointAt(column('2026-12-21'))
      fireEvent.mouseMove(window, { clientX: 900, clientY: 300 })
      fireEvent.mouseUp(window, { clientX: 900, clientY: 300 })
      vi.useRealTimers()
      await waitFor(() => expect(within(column('2026-12-18')).getByText('Eye tee')).toBeInTheDocument())
      expect(screen.getByRole('alert')).toHaveTextContent(/changed in Notion/)
    })
    it('dropping back on the same day saves nothing', () => {
      const card = setup()
      lift(card)
      pointAt(column('2026-12-18'))
      fireEvent.mouseMove(window, { clientX: 510, clientY: 300 })
      fireEvent.mouseUp(window, { clientX: 510, clientY: 300 })
      expect(moveItem).not.toHaveBeenCalled()
      expect(card).not.toHaveAttribute('data-lifted')
    })
    it('a quick drag on a card still scrolls instead of picking it up', () => {
      const card = setup()
      fireEvent.mouseDown(card, { button: 0, clientX: 500, clientY: 300 })
      fireEvent.mouseMove(window, { clientX: 400, clientY: 300 })
      act(() => { vi.advanceTimersByTime(500) })
      expect(card).not.toHaveAttribute('data-lifted')
      fireEvent.mouseUp(window, { clientX: 400, clientY: 300 })
      expect(moveItem).not.toHaveBeenCalled()
    })
  })
})
