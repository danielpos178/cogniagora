import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  getUserStreak,
  getHighestStreak,
  getActivityData,
} from '../streak-calculator'

const TODAY = '2026-01-15'
const YESTERDAY = '2026-01-14'
const DAY_BEFORE = '2026-01-13'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(`${TODAY}T12:00:00Z`))
})

afterEach(() => {
  vi.useRealTimers()
})

function buildMockSupabase(resolved: {
  data: unknown[] | null
  error: unknown
}): SupabaseClient {
  const order = vi.fn().mockResolvedValue(resolved)
  const gte = vi.fn().mockResolvedValue(resolved)

  const eq2 = vi.fn().mockReturnValue({ order, gte })

  const eq1 = vi.fn().mockReturnValue({ eq: eq2, order, gte })
  const select = vi.fn().mockReturnValue({ eq: eq1 })
  const from = vi.fn().mockReturnValue({ select })
  return { from } as unknown as SupabaseClient
}

describe('getUserStreak', () => {
  it('returns 0 when there are no completed lessons', async () => {
    const supabase = buildMockSupabase({ data: [], error: null })
    expect(await getUserStreak(supabase, 'user-1')).toBe(0)
  })

  it('returns 1 for today only', async () => {
    const supabase = buildMockSupabase({
      data: [{ completed_at: `${TODAY}T10:00:00Z` }],
      error: null,
    })
    expect(await getUserStreak(supabase, 'user-1')).toBe(1)
  })

  it('returns 1 for yesterday only', async () => {
    const supabase = buildMockSupabase({
      data: [{ completed_at: `${YESTERDAY}T10:00:00Z` }],
      error: null,
    })
    expect(await getUserStreak(supabase, 'user-1')).toBe(1)
  })

  it('returns 2 for today and yesterday', async () => {
    const supabase = buildMockSupabase({
      data: [
        { completed_at: `${TODAY}T10:00:00Z` },
        { completed_at: `${YESTERDAY}T10:00:00Z` },
      ],
      error: null,
    })
    expect(await getUserStreak(supabase, 'user-1')).toBe(2)
  })

  it('returns 3 for today, yesterday, and the day before', async () => {
    const supabase = buildMockSupabase({
      data: [
        { completed_at: `${TODAY}T10:00:00Z` },
        { completed_at: `${YESTERDAY}T10:00:00Z` },
        { completed_at: `${DAY_BEFORE}T10:00:00Z` },
      ],
      error: null,
    })
    expect(await getUserStreak(supabase, 'user-1')).toBe(3)
  })

  it('breaks the streak when there is a gap (today + day before, no yesterday)', async () => {
    const supabase = buildMockSupabase({
      data: [
        { completed_at: `${TODAY}T10:00:00Z` },
        { completed_at: `${DAY_BEFORE}T10:00:00Z` },
      ],
      error: null,
    })
    expect(await getUserStreak(supabase, 'user-1')).toBe(1)
  })

  it('returns 0 when the query returns an error', async () => {
    const supabase = buildMockSupabase({ data: null, error: new Error('db down') })
    expect(await getUserStreak(supabase, 'user-1')).toBe(0)
  })

  it('returns 0 when the query rejects (unexpected exception)', async () => {
    const order = vi.fn().mockRejectedValue(new Error('boom'))
    const gte = vi.fn()
    const eq2 = vi.fn().mockReturnValue({ order, gte })
    const eq1 = vi.fn().mockReturnValue({ eq: eq2, order, gte })
    const select = vi.fn().mockReturnValue({ eq: eq1 })
    const from = vi.fn().mockReturnValue({ select })
    const supabase = { from } as unknown as SupabaseClient
    expect(await getUserStreak(supabase, 'user-1')).toBe(0)
  })
})

describe('getHighestStreak', () => {
  it('returns 1 for a single lesson', async () => {
    const supabase = buildMockSupabase({
      data: [{ completed_at: `${TODAY}T10:00:00Z` }],
      error: null,
    })
    expect(await getHighestStreak(supabase, 'user-1')).toBe(1)
  })

  it('returns the length of a consecutive streak', async () => {
    const supabase = buildMockSupabase({
      data: [
        { completed_at: `${DAY_BEFORE}T10:00:00Z` },
        { completed_at: `${YESTERDAY}T10:00:00Z` },
        { completed_at: `${TODAY}T10:00:00Z` },
      ],
      error: null,
    })
    expect(await getHighestStreak(supabase, 'user-1')).toBe(3)
  })

  it('returns 1 for non-consecutive days', async () => {
    const supabase = buildMockSupabase({
      data: [
        { completed_at: '2026-01-10T10:00:00Z' },
        { completed_at: '2026-01-12T10:00:00Z' },
        { completed_at: '2026-01-14T10:00:00Z' },
      ],
      error: null,
    })
    expect(await getHighestStreak(supabase, 'user-1')).toBe(1)
  })

  it('returns 0 when the query returns an error', async () => {
    const supabase = buildMockSupabase({ data: null, error: new Error('db down') })
    expect(await getHighestStreak(supabase, 'user-1')).toBe(0)
  })

  it('returns 0 when the query rejects', async () => {
    const order = vi.fn().mockRejectedValue(new Error('boom'))
    const gte = vi.fn()
    const eq2 = vi.fn().mockReturnValue({ order, gte })
    const eq1 = vi.fn().mockReturnValue({ eq: eq2, order, gte })
    const select = vi.fn().mockReturnValue({ eq: eq1 })
    const from = vi.fn().mockReturnValue({ select })
    const supabase = { from } as unknown as SupabaseClient
    expect(await getHighestStreak(supabase, 'user-1')).toBe(0)
  })
})

describe('getActivityData', () => {
  it('returns an empty map when there are no activities', async () => {
    const supabase = buildMockSupabase({ data: [], error: null })
    expect(await getActivityData(supabase, 'user-1', 7)).toEqual({})
  })

  it('returns an activity map for multiple days', async () => {
    const supabase = buildMockSupabase({
      data: [
        { completed_at: `${TODAY}T10:00:00Z` },
        { completed_at: `${TODAY}T14:00:00Z` },
        { completed_at: `${YESTERDAY}T09:00:00Z` },
      ],
      error: null,
    })
    expect(await getActivityData(supabase, 'user-1', 7)).toEqual({
      [TODAY]: 2,
      [YESTERDAY]: 1,
    })
  })

  it('returns an empty map when the query returns an error', async () => {
    const supabase = buildMockSupabase({ data: null, error: new Error('db down') })
    expect(await getActivityData(supabase, 'user-1', 7)).toEqual({})
  })

  it('returns an empty map when the query rejects', async () => {
    const gte = vi.fn().mockRejectedValue(new Error('boom'))
    const order = vi.fn()
    const eq2 = vi.fn().mockReturnValue({ order, gte })
    const eq1 = vi.fn().mockReturnValue({ eq: eq2, order, gte })
    const select = vi.fn().mockReturnValue({ eq: eq1 })
    const from = vi.fn().mockReturnValue({ select })
    const supabase = { from } as unknown as SupabaseClient
    expect(await getActivityData(supabase, 'user-1', 7)).toEqual({})
  })
})

describe('getUserStreak edge cases', () => {
  it('counts a streak across a month boundary (February → March)', async () => {
    vi.setSystemTime(new Date('2026-03-01T12:00:00Z'))
    const supabase = buildMockSupabase({
      data: [
        { completed_at: '2026-03-01T10:00:00Z' },
        { completed_at: '2026-02-28T10:00:00Z' },
      ],
      error: null,
    })
    expect(await getUserStreak(supabase, 'user-1')).toBe(2)
  })

  it('counts a streak across a year boundary (December → January)', async () => {
    vi.setSystemTime(new Date('2026-01-01T12:00:00Z'))
    const supabase = buildMockSupabase({
      data: [
        { completed_at: '2026-01-01T10:00:00Z' },
        { completed_at: '2025-12-31T10:00:00Z' },
      ],
      error: null,
    })
    expect(await getUserStreak(supabase, 'user-1')).toBe(2)
  })

  it('counts multiple completions on the same day as a single day', async () => {
    const supabase = buildMockSupabase({
      data: [
        { completed_at: `${TODAY}T09:00:00Z` },
        { completed_at: `${TODAY}T17:00:00Z` },
      ],
      error: null,
    })
    expect(await getUserStreak(supabase, 'user-1')).toBe(1)
  })

  it('returns 0 when data is null with no error', async () => {
    const supabase = buildMockSupabase({ data: null, error: null })
    expect(await getUserStreak(supabase, 'user-1')).toBe(0)
  })

  it('returns 0 when the query rejects with a non-Error value', async () => {
    const order = vi.fn().mockRejectedValue('connection string')
    const gte = vi.fn()
    const eq2 = vi.fn().mockReturnValue({ order, gte })
    const eq1 = vi.fn().mockReturnValue({ eq: eq2, order, gte })
    const select = vi.fn().mockReturnValue({ eq: eq1 })
    const from = vi.fn().mockReturnValue({ select })
    const supabase = { from } as unknown as SupabaseClient
    expect(await getUserStreak(supabase, 'user-1')).toBe(0)
  })
})

describe('getHighestStreak edge cases', () => {
  it('counts a streak across a year boundary (December → January)', async () => {
    const supabase = buildMockSupabase({
      data: [
        { completed_at: '2025-12-31T10:00:00Z' },
        { completed_at: '2026-01-01T10:00:00Z' },
        { completed_at: '2026-01-02T10:00:00Z' },
      ],
      error: null,
    })
    expect(await getHighestStreak(supabase, 'user-1')).toBe(3)
  })

  it('counts multiple completions on the same day as a single day', async () => {
    const supabase = buildMockSupabase({
      data: [
        { completed_at: `${TODAY}T09:00:00Z` },
        { completed_at: `${TODAY}T17:00:00Z` },
        { completed_at: `${YESTERDAY}T10:00:00Z` },
      ],
      error: null,
    })
    expect(await getHighestStreak(supabase, 'user-1')).toBe(2)
  })

  it('returns 0 when data is null with no error', async () => {
    const supabase = buildMockSupabase({ data: null, error: null })
    expect(await getHighestStreak(supabase, 'user-1')).toBe(0)
  })

  it('returns 0 when the query rejects with a non-Error value', async () => {
    const order = vi.fn().mockRejectedValue('connection string')
    const gte = vi.fn()
    const eq2 = vi.fn().mockReturnValue({ order, gte })
    const eq1 = vi.fn().mockReturnValue({ eq: eq2, order, gte })
    const select = vi.fn().mockReturnValue({ eq: eq1 })
    const from = vi.fn().mockReturnValue({ select })
    const supabase = { from } as unknown as SupabaseClient
    expect(await getHighestStreak(supabase, 'user-1')).toBe(0)
  })
})

describe('getActivityData edge cases', () => {
  it('returns an empty map when data is null with no error', async () => {
    const supabase = buildMockSupabase({ data: null, error: null })
    expect(await getActivityData(supabase, 'user-1', 7)).toEqual({})
  })

  it('returns an empty map when the query rejects with a non-Error value', async () => {
    const gte = vi.fn().mockRejectedValue('connection string')
    const order = vi.fn()
    const eq2 = vi.fn().mockReturnValue({ order, gte })
    const eq1 = vi.fn().mockReturnValue({ eq: eq2, order, gte })
    const select = vi.fn().mockReturnValue({ eq: eq1 })
    const from = vi.fn().mockReturnValue({ select })
    const supabase = { from } as unknown as SupabaseClient
    expect(await getActivityData(supabase, 'user-1', 7)).toEqual({})
  })
})
