import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { navMock } from './test-utils'
vi.mock('next/navigation', () => navMock())
const saveItem = vi.fn()
const deleteItem = vi.fn()
vi.mock('@/app/actions', () => ({
  saveItem: (...a: unknown[]) => saveItem(...a),
  deleteItem: (...a: unknown[]) => deleteItem(...a),
  createCollection: vi.fn(),
}))
import { ItemForm } from './ItemForm'
import { item } from '@/lib/test-helpers'

beforeEach(() => { saveItem.mockReset(); deleteItem.mockReset() })

describe('ItemForm', () => {
  it('shows Content fields only for Content', async () => {
    render(<ItemForm collections={[]} />)
    expect(screen.queryByLabelText('Hook')).toBeNull()
    await userEvent.click(screen.getByRole('radio', { name: 'Content' }))
    expect(screen.getByLabelText('Hook')).toBeInTheDocument()
  })
  it('shows the commission box with a stage stepper and percent', async () => {
    render(<ItemForm collections={[]} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Commission / Collab' }))
    expect(screen.getByText('Stage')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Revisions' }))
    expect(screen.getByText(/Progress: 50%/)).toBeInTheDocument()
  })
  it('keeps what was typed after a conflict and offers Reload', async () => {
    saveItem.mockResolvedValue({ ok: false, reason: 'conflict', message: 'This item changed in Notion since you opened it' })
    render(<ItemForm collections={[]} item={item({ id: 'i1', title: 'Old' })} />)
    const title = screen.getByLabelText('Title')
    await userEvent.clear(title)
    await userEvent.type(title, 'My new title')
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }))
    await waitFor(() => expect(screen.getByText('This item changed in Notion since you opened it')).toBeInTheDocument())
    expect(screen.getByLabelText('Title')).toHaveValue('My new title')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    const sent = saveItem.mock.calls[0][1] as FormData
    expect(sent.get('id')).toBe('i1')
    expect(sent.get('title')).toBe('My new title')
  })
  it('keeps input and shows the message on a Notion error', async () => {
    saveItem.mockResolvedValue({ ok: false, reason: 'notion', message: "Couldn't reach Notion. Please try again." })
    render(<ItemForm collections={[]} />)
    await userEvent.type(screen.getByLabelText('Title'), 'Draft')
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }))
    await waitFor(() => expect(screen.getByText("Couldn't reach Notion. Please try again.")).toBeInTheDocument())
    expect(screen.getByLabelText('Title')).toHaveValue('Draft')
  })
  it('asks before deleting', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<ItemForm collections={[]} item={item({ id: 'i1' })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(confirm).toHaveBeenCalledWith("Move this item to Notion's trash?")
    expect(deleteItem).not.toHaveBeenCalled()
  })
  it('keeps due date and date range in step', async () => {
    render(<ItemForm collections={[]} initialDate="2026-12-01" />)
    await userEvent.click(screen.getByRole('radio', { name: 'Commission / Collab' }))
    const due = screen.getByLabelText('Due date')
    fireEvent.change(due, { target: { value: '2026-12-17' } })
    expect(screen.getByLabelText('End date')).toHaveValue('2026-12-17')
  })
})

describe('event colour', () => {
  it('shows 8 colours only for events, pink chosen by default', async () => {
    render(<ItemForm collections={[]} />)
    expect(screen.queryByRole('radio', { name: 'Blue' })).toBeNull()
    await userEvent.click(screen.getByRole('radio', { name: 'Event' }))
    const group = screen.getByRole('group', { name: /Colour/ })
    expect(within(group).getAllByRole('radio')).toHaveLength(8)
    expect(within(group).getByRole('radio', { name: 'Pink' })).toBeChecked()
  })
  it('saves the chosen colour', async () => {
    saveItem.mockResolvedValue(null)
    render(<ItemForm collections={[]} item={item({ id: 'trip', title: 'China trip', type: 'Event', colour: 'Green' })} />)
    expect(screen.getByRole('radio', { name: 'Green' })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: 'Blue' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }))
    await waitFor(() => expect(saveItem).toHaveBeenCalled())
    expect((saveItem.mock.calls[0][1] as FormData).get('colour')).toBe('Blue')
  })
})
