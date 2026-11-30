// Pure catalogue logic, kept apart from React so `npm test` can check it with Node alone.

export const noFilters = { q: '', author: '', category: '' }

// `skip` leaves one filter out, so a menu's counts show what picking that option would give.
export function matches(book, { q, author, category }, skip) {
  const query = q.trim().toLowerCase()
  return (
    (!query || `${book.title} ${book.author}`.toLowerCase().includes(query)) &&
    (skip === 'author' || !author || book.author === author) &&
    (skip === 'category' || !category || book.category === category)
  )
}

const byTitle = (a, b) => a.title.localeCompare(b.title, 'ka')
const byAuthor = (a, b) => a.author.localeCompare(b.author, 'ka') || byTitle(a, b)

// 'new' keeps the API order (newest first); the others follow the Georgian alphabet.
export function visibleBooks(books, filters, sort) {
  const found = books.filter((b) => matches(b, filters))
  const compare = { az: byTitle, author: byAuthor }[sort]
  return compare ? found.sort(compare) : found
}

export function countBy(books, filters, key, value) {
  return books.filter((b) => matches(b, filters, key) && (!value || b[key] === value)).length
}

export function authorsOf(books) {
  return [...new Set(books.map((b) => b.author))].sort((a, b) => a.localeCompare(b, 'ka'))
}
