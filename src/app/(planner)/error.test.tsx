import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PlannerError from './error'

describe('planner error screen', () => {
  it('explains in plain words and offers Retry', async () => {
    const retry = vi.fn()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<PlannerError error={new Error('boom')} retry={retry} />)
    expect(screen.getByText(/couldn.t reach notion/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(retry).toHaveBeenCalled()
  })
})
