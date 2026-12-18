import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SeasonImages } from './SeasonImages'
import { DEFAULT_VIEW } from '@/lib/view-state'
import { item } from '@/lib/test-helpers'

describe('SeasonImages', () => {
  const items = [item({ id: 'x', type: 'Product drop', line: 'bluu', status: 'Ready', title: 'Look 01', start: '2026-12-21' })]
  it('shows the season, summary, tiles and group switch', () => {
    render(<SeasonImages season="SS27" items={items} state={{ ...DEFAULT_VIEW, season: 'SS27' }} />)
    expect(screen.getByRole('heading', { name: 'SS27' })).toBeInTheDocument()
    expect(screen.getByText('1 piece · 1 line · drops Dec 2026 – Dec 2026')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Look 01/ })).toHaveAttribute('href', '/items/x')
    expect(screen.getByText('Ready')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Drop date' })).toHaveAttribute('href', '/season-images?season=SS27&group=date')
    expect(screen.getByRole('link', { name: 'Line' })).toHaveAttribute('aria-current', 'true')
  })
  it('explains an empty season', () => {
    render(<SeasonImages season={null} items={[]} state={DEFAULT_VIEW} />)
    expect(screen.getByText(/No product drops or development/)).toBeInTheDocument()
  })
})
