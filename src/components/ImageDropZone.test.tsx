import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ImageDropZone } from './ImageDropZone'

const img = { pageId: 'p1', fileKey: 'k1', name: 'front.jpg', src: '/api/img/p1/k1' }

describe('ImageDropZone', () => {
  it('shows the grey placeholder, not a broken icon, when an image fails to load', () => {
    const { container } = render(<ImageDropZone initial={[img]} onBusyChange={() => {}} />)
    for (const el of Array.from(container.querySelectorAll('img'))) fireEvent.error(el)
    expect(container.querySelectorAll('img')).toHaveLength(0)
    expect(screen.getAllByTestId('image-placeholder')).toHaveLength(2)
  })
})
