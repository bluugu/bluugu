import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ItemCard } from './ItemCard'
import { item } from '@/lib/test-helpers'

const commission = (o = {}) => item({ type: 'Commission / Collab', title: 'Stage set', client: 'Studio K', start: '2026-12-01', end: '2026-12-17', ...o })

describe('ItemCard', () => {
  it('renders a messy row as a grey Untitled card', () => {
    render(<ItemCard item={item({ title: 'Untitled', start: '2026-12-18' })} />)
    expect(screen.getByText('Untitled')).toBeInTheDocument()
    expect(screen.getByTestId('type-dot')).toHaveStyle({ backgroundColor: '#BDBDBD' })
  })
  it('shows just text when the item has no image', () => {
    render(<ItemCard item={item({ title: 'Plain note', type: 'Content', line: 'bluu' })} />)
    expect(screen.getByText('Plain note')).toBeInTheDocument()
    expect(screen.queryByTestId('image-placeholder')).not.toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
  it('colours the type tag', () => {
    render(<ItemCard item={item({ type: 'Product dev', line: 'INS' })} />)
    expect(screen.getByText('Product dev')).toBeInTheDocument()
    expect(screen.getByTestId('type-dot')).toHaveStyle({ backgroundColor: '#E8890C' })
    expect(screen.getByText('INS')).toBeInTheDocument()
  })
  it('shows stage, step and percent for commissions', () => {
    render(<ItemCard item={commission({ stage: 'Revisions' })} />)
    expect(screen.getByText('Revisions · 3/6')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
  })
  it('has no progress bar without a stage', () => {
    render(<ItemCard item={commission({ stage: null })} />)
    expect(screen.queryByRole('progressbar')).toBeNull()
  })
  it('shows the range end', () => {
    render(<ItemCard item={item({ type: 'Content', start: '2026-12-18', end: '2026-12-26' })} />)
    expect(screen.getByText('→ 26 Dec')).toBeInTheDocument()
  })
  it('links to the item page', () => {
    render(<ItemCard item={item({ id: 'abc' })} />)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/items/abc')
  })
  it('swaps a broken image for the placeholder', () => {
    render(<ItemCard item={item({ images: [{ pageId: 'p', fileKey: 'k', name: 'a.jpg', src: '/api/img/p/k' }] })} />)
    fireEvent.error(screen.getByRole('img'))
    expect(screen.getByTestId('image-placeholder')).toBeInTheDocument()
  })
})
