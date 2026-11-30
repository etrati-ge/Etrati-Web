import assert from 'node:assert/strict'
import { test } from 'node:test'
import { authorsOf, countBy, noFilters, visibleBooks } from './library.js'

const books = [
  { title: 'ოთარაანთ ქვრივი', author: 'ილია ჭავჭავაძე', category: 'prose' },
  { title: 'გლახის ნაამბობი', author: 'ილია ჭავჭავაძე', category: 'prose' },
  { title: 'ვეფხისტყაოსანი', author: 'შოთა რუსთაველი', category: 'poetry' },
]
const titles = (list) => list.map((b) => b.title)

test('search matches title or author, ignoring case and spaces around', () => {
  assert.deepEqual(titles(visibleBooks(books, { ...noFilters, q: ' რუსთაველი ' }, 'new')), ['ვეფხისტყაოსანი'])
  assert.deepEqual(titles(visibleBooks(books, { ...noFilters, q: 'გლახ' }, 'new')), ['გლახის ნაამბობი'])
})

test('filters combine', () => {
  const f = { ...noFilters, author: 'ილია ჭავჭავაძე', category: 'poetry' }
  assert.deepEqual(visibleBooks(books, f, 'new'), [])
})

test('a-z sorts in Georgian alphabet order without touching the input', () => {
  assert.deepEqual(titles(visibleBooks(books, noFilters, 'az')), ['გლახის ნაამბობი', 'ვეფხისტყაოსანი', 'ოთარაანთ ქვრივი'])
  assert.equal(books[0].title, 'ოთარაანთ ქვრივი')
})

test('author sort groups by author, then title', () => {
  const extra = [...books, { title: 'აჩრდილი', author: 'ილია ჭავჭავაძე', category: 'poetry' }]
  assert.deepEqual(titles(visibleBooks(extra, noFilters, 'author')),
    ['აჩრდილი', 'გლახის ნაამბობი', 'ოთარაანთ ქვრივი', 'ვეფხისტყაოსანი'])
})

test('menu counts ignore their own filter but respect the others', () => {
  const f = { ...noFilters, category: 'poetry' }
  assert.equal(countBy(books, f, 'category', 'prose'), 2)
  assert.equal(countBy(books, f, 'author', 'ილია ჭავჭავაძე'), 0)
  assert.equal(countBy(books, f, 'author', ''), 1)
})

test('authors are unique and sorted', () => {
  assert.deepEqual(authorsOf(books), ['ილია ჭავჭავაძე', 'შოთა რუსთაველი'])
})
