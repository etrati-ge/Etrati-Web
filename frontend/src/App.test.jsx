import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import App from './App.jsx'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ books: [], categories: [] }) })))
})

test('the theme button switches themes and remembers the choice', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('button', { name: 'მუქ თემაზე გადართვა' }))
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(localStorage.getItem('theme')).toBe('dark')

  await user.click(screen.getByRole('button', { name: 'ღია თემაზე გადართვა' }))
  expect(document.documentElement.dataset.theme).toBe('light')
})

test('the menu button opens the nav, and Escape or a link closes it', async () => {
  const user = userEvent.setup()
  render(<App />)
  const button = screen.getByRole('button', { name: 'მენიუ' })
  const nav = screen.getByRole('navigation', { name: 'მთავარი მენიუ' })

  await user.click(button)
  expect(button.getAttribute('aria-expanded')).toBe('true')
  expect(nav.className).toContain('is-open')

  await user.keyboard('{Escape}')
  expect(button.getAttribute('aria-expanded')).toBe('false')

  await user.click(button)
  nav.querySelector('a[href="/about/"]').addEventListener('click', (e) => e.preventDefault())
  await user.click(screen.getByRole('link', { name: 'ჩვენ შესახებ' }))
  expect(button.getAttribute('aria-expanded')).toBe('false')
})
