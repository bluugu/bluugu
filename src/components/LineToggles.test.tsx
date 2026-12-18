import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LineToggles } from './LineToggles'
import { DEFAULT_VIEW } from '@/lib/view-state'

describe('LineToggles', () => {
  it('picks one line when all are showing', () => {
    render(<LineToggles state={DEFAULT_VIEW} path="/" />)
    expect(screen.getByRole('link', { name: 'bluu' })).toHaveAttribute('href', '/?lines=bluu')
    expect(screen.getByRole('link', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
  })
  it('adds and removes lines, All clears', () => {
    render(<LineToggles state={{ ...DEFAULT_VIEW, lines: ['bluu'], view: 'month' }} path="/" />)
    expect(screen.getByRole('link', { name: 'INS' })).toHaveAttribute('href', '/?view=month&lines=bluu%2CINS')
    expect(screen.getByRole('link', { name: 'bluu' })).toHaveAttribute('href', '/?view=month')
    expect(screen.getByRole('link', { name: 'All' })).toHaveAttribute('href', '/?view=month')
    expect(screen.getByRole('link', { name: 'bluu' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('link', { name: 'INS' })).toHaveAttribute('aria-pressed', 'false')
  })
})
