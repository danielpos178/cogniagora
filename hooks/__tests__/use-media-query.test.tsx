import { render, screen, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useMediaQuery } from '../use-media-query'

const QUERY = '(min-width: 1024px)'

describe('useMediaQuery', () => {
  let matchMediaMock: ReturnType<typeof vi.fn>
  let mql: { matches: boolean; media: string }

  beforeEach(() => {

    mql = { matches: true, media: QUERY }

    matchMediaMock = vi.fn((query: string) => {
      mql.media = query
      mql.matches = query === QUERY ? mql.matches : false
      return mql
    })

    vi.spyOn(window, 'matchMedia').mockImplementation(matchMediaMock as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const TestComponent = ({ query }: { query: string }) => {
    const matches = useMediaQuery(query)
    return <div data-testid="matches">{String(matches)}</div>

  }

  it('returns the initial matchMedia result', () => {
    render(<TestComponent query={QUERY} />)
    expect(screen.getByTestId('matches')).toHaveTextContent('true')
  })

  it('returns false when the query does not match', () => {
    render(<TestComponent query='(min-width: 9999px)' />)
    expect(screen.getByTestId('matches')).toHaveTextContent('false')
  })

  it('updates when the media query status changes', () => {
    render(<TestComponent query={QUERY} />)
    expect(screen.getByTestId('matches')).toHaveTextContent('true')

    mql.matches = false
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })

    expect(screen.getByTestId('matches')).toHaveTextContent('false')
  })
})
