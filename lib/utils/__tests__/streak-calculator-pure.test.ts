import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  computeCurrentStreak,
  computeHighestStreak,
  computeActivityMap,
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

describe('computeCurrentStreak (pure)', () => {
  it('returns 0 for no completions', () => {
    expect(computeCurrentStreak([])).toBe(0)
  })

  it('returns 1 for today only', () => {
    expect(computeCurrentStreak([new Date(`${TODAY}T10:00:00Z`)])).toBe(1)
  })

  it('returns 1 for yesterday only', () => {
    expect(computeCurrentStreak([new Date(`${YESTERDAY}T10:00:00Z`)])).toBe(1)
  })

  it('returns 2 for today and yesterday', () => {
    expect(
      computeCurrentStreak([
        new Date(`${TODAY}T10:00:00Z`),
        new Date(`${YESTERDAY}T10:00:00Z`),
      ]),
    ).toBe(2)
  })

  it('returns 3 for today, yesterday, and the day before', () => {
    expect(
      computeCurrentStreak([
        new Date(`${TODAY}T10:00:00Z`),
        new Date(`${YESTERDAY}T10:00:00Z`),
        new Date(`${DAY_BEFORE}T10:00:00Z`),
      ]),
    ).toBe(3)
  })

  it('breaks the streak when there is a gap (today + day before, no yesterday)', () => {
    expect(
      computeCurrentStreak([
        new Date(`${TODAY}T10:00:00Z`),
        new Date(`${DAY_BEFORE}T10:00:00Z`),
      ]),
    ).toBe(1)
  })

  it('counts multiple completions on the same day as a single day', () => {
    expect(
      computeCurrentStreak([
        new Date(`${TODAY}T09:00:00Z`),
        new Date(`${TODAY}T17:00:00Z`),
      ]),
    ).toBe(1)
  })

  it('counts a streak across a month boundary (February → March)', () => {
    vi.setSystemTime(new Date('2026-03-01T12:00:00Z'))
    expect(
      computeCurrentStreak([
        new Date('2026-03-01T10:00:00Z'),
        new Date('2026-02-28T10:00:00Z'),
      ]),
    ).toBe(2)
  })

  it('counts a streak across a year boundary (December → January)', () => {
    vi.setSystemTime(new Date('2026-01-01T12:00:00Z'))
    expect(
      computeCurrentStreak([
        new Date('2026-01-01T10:00:00Z'),
        new Date('2025-12-31T10:00:00Z'),
      ]),
    ).toBe(2)
  })

  it('ignores completions older than the streak window', () => {
    expect(
      computeCurrentStreak([
        new Date(`${TODAY}T10:00:00Z`),
        new Date('2026-01-10T10:00:00Z'),
      ]),
    ).toBe(1)
  })
})

describe('computeHighestStreak (pure)', () => {
  it('returns 0 for no completions', () => {
    expect(computeHighestStreak([])).toBe(0)
  })

  it('returns 1 for a single lesson', () => {
    expect(computeHighestStreak([new Date(`${TODAY}T10:00:00Z`)])).toBe(1)
  })

  it('returns the length of a consecutive streak', () => {
    expect(
      computeHighestStreak([
        new Date(`${DAY_BEFORE}T10:00:00Z`),
        new Date(`${YESTERDAY}T10:00:00Z`),
        new Date(`${TODAY}T10:00:00Z`),
      ]),
    ).toBe(3)
  })

  it('returns 1 for non-consecutive days', () => {
    expect(
      computeHighestStreak([
        new Date('2026-01-10T10:00:00Z'),
        new Date('2026-01-12T10:00:00Z'),
        new Date('2026-01-14T10:00:00Z'),
      ]),
    ).toBe(1)
  })

  it('counts multiple completions on the same day as a single day', () => {
    expect(
      computeHighestStreak([
        new Date(`${TODAY}T09:00:00Z`),
        new Date(`${TODAY}T17:00:00Z`),
        new Date(`${YESTERDAY}T10:00:00Z`),
      ]),
    ).toBe(2)
  })

  it('counts a streak across a year boundary (December → January)', () => {
    expect(
      computeHighestStreak([
        new Date('2025-12-31T10:00:00Z'),
        new Date('2026-01-01T10:00:00Z'),
        new Date('2026-01-02T10:00:00Z'),
      ]),
    ).toBe(3)
  })

  it('returns the longest streak when there are multiple runs', () => {
    expect(
      computeHighestStreak([
        new Date('2026-01-01T10:00:00Z'),
        new Date('2026-01-02T10:00:00Z'),
        new Date('2026-01-05T10:00:00Z'),
        new Date('2026-01-06T10:00:00Z'),
        new Date('2026-01-07T10:00:00Z'),
      ]),
    ).toBe(3)
  })

  it('is order-independent (unsorted input still works)', () => {
    expect(
      computeHighestStreak([
        new Date(`${TODAY}T10:00:00Z`),
        new Date(`${DAY_BEFORE}T10:00:00Z`),
        new Date(`${YESTERDAY}T10:00:00Z`),
      ]),
    ).toBe(3)
  })
})

describe('computeActivityMap (pure)', () => {
  it('returns an empty map for no completions', () => {
    expect(computeActivityMap([], 7)).toEqual({})
  })

  it('counts completions per day within the window', () => {
    expect(
      computeActivityMap(
        [
          new Date(`${TODAY}T10:00:00Z`),
          new Date(`${TODAY}T14:00:00Z`),
          new Date(`${YESTERDAY}T09:00:00Z`),
        ],
        7,
      ),
    ).toEqual({
      [TODAY]: 2,
      [YESTERDAY]: 1,
    })
  })

  it('excludes dates outside the requested window', () => {

    expect(
      computeActivityMap(
        [
          new Date(`${TODAY}T10:00:00Z`),
          new Date('2026-01-08T10:00:00Z'),
        ],
        7,
      ),
    ).toEqual({
      [TODAY]: 1,
    })
  })

  it('uses a custom window size', () => {

    expect(
      computeActivityMap(
        [
          new Date(`${TODAY}T10:00:00Z`),
          new Date(`${YESTERDAY}T10:00:00Z`),
          new Date(`${DAY_BEFORE}T10:00:00Z`),
        ],
        2,
      ),
    ).toEqual({
      [TODAY]: 1,
      [YESTERDAY]: 1,
    })
  })
})
