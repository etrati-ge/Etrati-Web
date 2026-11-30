import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import Library from './Library.jsx'

const catalogue = {
  books: [
    { slug: 'ოთარაანთ-ქვრივი', title: 'ოთარაანთ ქვრივი', author: 'ილია ჭავჭავაძე', year: 1887, category: 'prose', cover: '/c1.png', epub: '/books/1/download/' },
    { slug: 'გლახის-ნაამბობი', title: 'გლახის ნაამბობი', author: 'ილია ჭავჭავაძე', year: null, category: 'prose', cover: '/c2.png', epub: '/books/2/download/' },
    { slug: 'ვეფხისტყაოსანი', title: 'ვეფხისტყაოსანი', author: 'შოთა რუსთაველი', year: null, category: 'poetry', cover: '/c3.png', epub: '/books/3/download/' },
  ],
  categories: [
    { id: 'prose', label: 'პროზა' },
    { id: 'poetry', label: 'პოეზია' },
    { id: 'drama', label: 'დრამა' },
  ],
}

function respondWith(response) {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(response)))
}

beforeEach(() => respondWith({ ok: true, json: () => Promise.resolve(catalogue) }))

const shownTitles = () => screen.queryAllByRole('heading', { level: 2 }).map((h) => h.textContent)

test('lists every book with its read and download links', async () => {
  render(<Library />)
  expect(await screen.findByText('3 წიგნი')).toBeTruthy()
  expect(shownTitles()).toEqual(['ოთარაანთ ქვრივი', 'გლახის ნაამბობი', 'ვეფხისტყაოსანი'])
  const epub = screen.getByRole('link', { name: 'ჩამოტვირთეთ „ოთარაანთ ქვრივი“ EPUB ფორმატში' })
  expect(epub.getAttribute('href')).toBe('/books/1/download/')
  expect(screen.getAllByRole('link', { name: 'კითხვა' })[0].getAttribute('href')).toBe('/books/ოთარაანთ-ქვრივი/read/')
})

test('search narrows the list, and a miss offers to suggest the book', async () => {
  const user = userEvent.setup()
  render(<Library />)
  await screen.findByText('3 წიგნი')

  await user.type(screen.getByRole('searchbox', { name: 'ძიება' }), 'რუსთაველი')
  expect(shownTitles()).toEqual(['ვეფხისტყაოსანი'])

  await user.type(screen.getByRole('searchbox', { name: 'ძიება' }), 'xyz')
  expect(shownTitles()).toEqual([])
  expect(screen.getByRole('link', { name: 'შემოგვთავაზეთ წიგნი' }).getAttribute('href')).toBe('/request/')
})

test('picking a category filters, shows a removable tag, and closes the menu', async () => {
  const user = userEvent.setup()
  render(<Library />)
  await screen.findByText('3 წიგნი')

  await user.click(screen.getByRole('button', { name: 'კატეგორია' }))
  const menu = screen.getByRole('group', { name: 'კატეგორია' })
  // Empty categories can't be picked.
  expect(within(menu).getByRole('button', { name: /დრამა/ }).disabled).toBe(true)
  await user.click(within(menu).getByRole('button', { name: /პოეზია/ }))

  expect(screen.queryByRole('group', { name: 'კატეგორია' })).toBeNull()
  expect(shownTitles()).toEqual(['ვეფხისტყაოსანი'])

  await user.click(screen.getByRole('button', { name: 'ფილტრის მოხსნა: პოეზია' }))
  expect(shownTitles()).toHaveLength(3)
})

test('the author menu can be searched', async () => {
  const user = userEvent.setup()
  render(<Library />)
  await screen.findByText('3 წიგნი')

  await user.click(screen.getByRole('button', { name: 'ავტორი' }))
  await user.type(screen.getByRole('searchbox', { name: 'ავტორის ძიება' }), 'შოთა')
  const menu = screen.getByRole('group', { name: 'ავტორი' })
  expect(within(menu).getAllByRole('button').map((b) => b.textContent)).toEqual(['შოთა რუსთაველი1'])

  await user.click(within(menu).getByRole('button', { name: /შოთა/ }))
  expect(shownTitles()).toEqual(['ვეფხისტყაოსანი'])
})

test('sorting by title follows the Georgian alphabet', async () => {
  const user = userEvent.setup()
  render(<Library />)
  await screen.findByText('3 წიგნი')

  await user.click(screen.getByRole('button', { name: /^დალაგება/ }))
  await user.click(screen.getByRole('button', { name: 'სათაური, ა–ჰ' }))
  expect(shownTitles()).toEqual(['გლახის ნაამბობი', 'ვეფხისტყაოსანი', 'ოთარაანთ ქვრივი'])
})

test('Escape and an outside click close a menu', async () => {
  const user = userEvent.setup()
  render(<Library />)
  await screen.findByText('3 წიგნი')
  const trigger = screen.getByRole('button', { name: 'კატეგორია' })

  await user.click(trigger)
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('group', { name: 'კატეგორია' })).toBeNull()
  expect(document.activeElement).toBe(trigger)

  await user.click(trigger)
  await user.click(document.body)
  expect(screen.queryByRole('group', { name: 'კატეგორია' })).toBeNull()
})

test('a failed load says so', async () => {
  respondWith({ ok: false, status: 500 })
  render(<Library />)
  expect((await screen.findByRole('alert')).textContent).toContain('ვერ ჩაიტვირთა')
})
