import { describe, it, expect } from 'vitest'
import { calculateUserLevel } from '../level-calculator'

describe('calculateUserLevel', () => {
  it('0 XP → level 0, currentLevelXP 0, nextLevelXP 150', () => {
    expect(calculateUserLevel(0)).toEqual({
      level: 0,
      currentLevelXP: 0,
      nextLevelXP: 150,
    })
  })

  it('149 XP → level 0, currentLevelXP 149, nextLevelXP 150', () => {
    expect(calculateUserLevel(149)).toEqual({
      level: 0,
      currentLevelXP: 149,
      nextLevelXP: 150,
    })
  })

  it('150 XP → level 1, currentLevelXP 0, nextLevelXP 150', () => {
    expect(calculateUserLevel(150)).toEqual({
      level: 1,
      currentLevelXP: 0,
      nextLevelXP: 150,
    })
  })

  it('299 XP → level 1, currentLevelXP 149, nextLevelXP 150', () => {
    expect(calculateUserLevel(299)).toEqual({
      level: 1,
      currentLevelXP: 149,
      nextLevelXP: 150,
    })
  })

  it('300 XP → level 2, currentLevelXP 0, nextLevelXP 150', () => {
    expect(calculateUserLevel(300)).toEqual({
      level: 2,
      currentLevelXP: 0,
      nextLevelXP: 150,
    })
  })

  it('1500 XP → level 10, currentLevelXP 0, nextLevelXP 150', () => {
    expect(calculateUserLevel(1500)).toEqual({
      level: 10,
      currentLevelXP: 0,
      nextLevelXP: 150,
    })
  })

  it('negative XP → handles gracefully without throwing', () => {
    expect(() => calculateUserLevel(-50)).not.toThrow()
    expect(calculateUserLevel(-50)).toEqual({
      level: 0,
      currentLevelXP: -50,
      nextLevelXP: 150,
    })
  })

  it('large XP → calculates correctly', () => {
    expect(calculateUserLevel(100000)).toEqual({
      level: 666,
      currentLevelXP: 100,
      nextLevelXP: 150,
    })
  })

  it('1 XP (minimum positive) → level 0, currentLevelXP 1, nextLevelXP 150', () => {
    expect(calculateUserLevel(1)).toEqual({
      level: 0,
      currentLevelXP: 1,
      nextLevelXP: 150,
    })
  })

  it('float XP → floors to the correct level', () => {
    expect(calculateUserLevel(149.9)).toEqual({
      level: 0,
      currentLevelXP: 149.9,
      nextLevelXP: 150,
    })

    expect(calculateUserLevel(150.5)).toEqual({
      level: 1,
      currentLevelXP: 0.5,
      nextLevelXP: 150,
    })
  })
})
