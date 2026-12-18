import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ViewToggle } from './ViewToggle'
import { DEFAULT_VIEW } from '@/lib/view-state'

describe('ViewToggle', () => {
  it('offers Season images from the timeline, keeping lines and season', () => {
    render(<ViewToggle page="timeline" state={{ ...DEFAULT_VIEW, lines: ['INS'], season: 'SS27', anchor: '2026-12-01', view: 'month' }} />)
    const link = screen.getByRole('link', { name: /Season images/ })
    expect(link.getAttribute('href')).toMatch(/^\/season-images/)
    expect(link).toHaveAttribute('href', '/season-images?lines=INS&season=SS27')
  })
  it('offers Timeline from season images', () => {
    render(<ViewToggle page="season-images" state={DEFAULT_VIEW} />)
    expect(screen.getByRole('link', { name: /Timeline/ })).toHaveAttribute('href', '/')
  })
})
