import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

// jsdom has no matchMedia; pretend the reader prefers light and normal motion.
beforeEach(() => {
  vi.stubGlobal('matchMedia', (query) => ({ matches: false, media: query }))
  document.documentElement.dataset.theme = 'light'
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
