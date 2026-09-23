// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { EmptyRepositoryState } from './EmptyRepositoryState'

afterEach(cleanup)

describe('EmptyRepositoryState', () => {
  it('links users to GitHub repository creation', () => {
    render(<EmptyRepositoryState />)

    expect(screen.getByRole('link', { name: /create a repository/i })).toHaveProperty(
      'href', 'https://github.com/new',
    )
  })
})
