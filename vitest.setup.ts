import { vi } from 'vitest'
import '@testing-library/jest-dom/vitest'

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis !== 'undefined' && !('ResizeObserver' in globalThis)) {
  ;(globalThis as unknown as Record<string, unknown>).ResizeObserver =
    ResizeObserverStub
}

if (typeof window !== 'undefined' && !('ResizeObserver' in window)) {
  ;(window as unknown as Record<string, unknown>).ResizeObserver =
    ResizeObserverStub
}

const localStorageMock = (() => {
  let store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value
    },
    removeItem: (key: string) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    },
  }
})()

if (typeof window !== 'undefined') {
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true,
})

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})
}

export const suppressConsoleErrors = () => {
  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const errors: unknown[] = []
  const warns: unknown[] = []

  errorSpy.mockImplementation((...args: unknown[]) => {
    errors.push(args)
  })
  warnSpy.mockImplementation((...args: unknown[]) => {
    warns.push(args)
  })

  return {
    restore: () => {
      errorSpy.mockRestore()
      warnSpy.mockRestore()
    },
    errors,
    warns,
  }
}
