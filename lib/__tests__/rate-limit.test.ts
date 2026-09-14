import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createRateLimiter, rateLimitedResponse } from '../rate-limit'

describe('createRateLimiter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-15T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('allows the first request for a key', () => {
    const check = createRateLimiter(3, 60_000)
    const result = check('user-1')
    expect(result.limited).toBe(false)
    expect(result.retryAfterSeconds).toBe(0)
  })

  it('allows requests up to the max within the window', () => {
    const check = createRateLimiter(3, 60_000)
    expect(check('user-1').limited).toBe(false)
    expect(check('user-1').limited).toBe(false)
    expect(check('user-1').limited).toBe(false)
  })

  it('limits the request that exceeds the max', () => {
    const check = createRateLimiter(2, 60_000)
    check('user-1')
    check('user-1')
    const result = check('user-1')
    expect(result.limited).toBe(true)
    expect(result.retryAfterSeconds).toBeGreaterThan(0)
    expect(result.retryAfterSeconds).toBeLessThanOrEqual(60)
  })

  it('tracks different keys independently', () => {
    const check = createRateLimiter(1, 60_000)
    check('user-1')
    expect(check('user-1').limited).toBe(true)
    expect(check('user-2').limited).toBe(false)
  })

  it('resets the counter after the window expires', () => {
    const check = createRateLimiter(1, 60_000)
    check('user-1')
    expect(check('user-1').limited).toBe(true)

    vi.advanceTimersByTime(60_001)
    expect(check('user-1').limited).toBe(false)
    expect(check('user-1').limited).toBe(true)
  })

  it('calculates retryAfterSeconds from the remaining window', () => {
    const check = createRateLimiter(1, 60_000)
    check('user-1')
    vi.advanceTimersByTime(30_000)
    const result = check('user-1')
    expect(result.limited).toBe(true)
    expect(result.retryAfterSeconds).toBe(30)
  })

  it('uses a minimum retryAfterSeconds of 1', () => {
    const check = createRateLimiter(1, 1_000)
    check('user-1')
    vi.advanceTimersByTime(500)
    const result = check('user-1')
    expect(result.limited).toBe(true)
    expect(result.retryAfterSeconds).toBe(1)
  })
})

describe('rateLimitedResponse', () => {
  it('returns a 429 response with a Retry-After header', () => {
    const response = rateLimitedResponse(42)
    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBe('42')

    return response.json().then((body) => {
      expect(body).toEqual({
        error: 'Prea multe încercări. Te rugăm să aștepți puțin și să încerci din nou.',
      })
    })
  })
})
