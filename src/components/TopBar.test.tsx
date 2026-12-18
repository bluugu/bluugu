import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { navMock } from './test-utils'
vi.mock('next/navigation', () => navMock())
vi.mock('@/app/actions', () => ({ refreshNow: vi.fn() }))
import { TopBar } from './TopBar'

describe('TopBar', () => {
  it('warns when showing last synced data', () => {
    render(<TopBar stale />)
    expect(screen.getByText(/Couldn't reach Notion — showing last synced data/)).toBeInTheDocument()
  })
  it('shows sync age, month label, Today and the view switch', () => {
    const syncedAt = new Date(Date.now() - 2 * 60_000).toISOString()
    render(<TopBar syncedAt={syncedAt} label="December 2026" view="week" />)
    expect(screen.getByText('Synced with Notion · 2m ago')).toBeInTheDocument()
    expect(screen.getByText('December 2026')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Month' })).toHaveAttribute('href', '/?view=month')
    expect(screen.getByRole('link', { name: 'Week' })).toHaveAttribute('aria-current', 'true')
  })
})
