import { useCallback, useEffect, useState } from 'react'
import Dropdown, { Option } from './Dropdown.jsx'
import { Close, Download, Search, Sort } from './icons.jsx'
import { authorsOf, countBy, noFilters, visibleBooks } from './library.js'

const sorts = [
  { id: 'new', label: 'ახალი დამატებული' },
  { id: 'az', label: 'სათაური, ა–ჰ' },
  { id: 'author', label: 'ავტორი, ა–ჰ' },
]

export default function Library() {
  const [catalogue, setCatalogue] = useState({ books: [], categories: [] })
  const [status, setStatus] = useState('loading')
  const [filters, setFilters] = useState(noFilters)
  const [sort, setSort] = useState('new')
  const [menu, setMenu] = useState('')
  const [authorQuery, setAuthorQuery] = useState('')

  useEffect(() => {
    fetch('/api/books/')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        setCatalogue(data)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [])

  const { books, categories } = catalogue
  const shown = visibleBooks(books, filters, sort)
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }))
  const pick = (patch) => {
    set(patch)
    setMenu('')
  }
  const categoryLabel = (id) => categories.find((c) => c.id === id)?.label
  // Stable callbacks, so Dropdown's outside-click listener isn't re-attached on every render.
  const toggleCategory = useCallback((open) => setMenu(open ? 'category' : ''), [])
  const toggleSort = useCallback((open) => setMenu(open ? 'sort' : ''), [])
  const sortLabel = sorts.find((s) => s.id === sort).label
  const toggleAuthor = useCallback((open) => {
    setMenu(open ? 'author' : '')
    setAuthorQuery('')
  }, [])

  const aq = authorQuery.trim().toLowerCase()
  const authors = authorsOf(books).filter((a) => !aq || a.toLowerCase().includes(aq))
  const active = [
    filters.category && { label: categoryLabel(filters.category), clear: { category: '' } },
    filters.author && { label: filters.author, clear: { author: '' } },
  ].filter(Boolean)

  return (
    <main className="wrap main">
      <div className="intro">
        <h1>ბიბლიოთეკა</h1>
        <p>საჯარო საკუთრებაში არსებული ქართული წიგნები. წაიკითხეთ საიტზე ან ჩამოტვირთეთ EPUB — უფასოდ.</p>
      </div>

      <div className="toolbar">
        <div className="toolbar-row">
          <label className="search">
            <Search />
            <span className="visually-hidden">ძიება</span>
            <input type="search" value={filters.q} onChange={(e) => set({ q: e.target.value })}
              placeholder="სათაური ან ავტორი" />
          </label>

          <Dropdown label={categoryLabel(filters.category) || 'კატეგორია'} isSet={!!filters.category}
            open={menu === 'category'} onOpenChange={toggleCategory}>
            <div role="group" aria-label="კატეგორია" className="options">
              {[{ id: '', label: 'ყველა' }, ...categories].map((c) => {
                const n = countBy(books, filters, 'category', c.id)
                return (
                  <Option key={c.id} label={c.label} count={n} selected={filters.category === c.id}
                    disabled={n === 0 && filters.category !== c.id} onPick={() => pick({ category: c.id })} />
                )
              })}
            </div>
          </Dropdown>

          <Dropdown label={filters.author || 'ავტორი'} isSet={!!filters.author} wide
            open={menu === 'author'} onOpenChange={toggleAuthor}>
            <label className="search search-small">
              <Search size={16} />
              <span className="visually-hidden">ავტორის ძიება</span>
              <input type="search" value={authorQuery} onChange={(e) => setAuthorQuery(e.target.value)}
                placeholder="ავტორის ძიება" autoFocus />
            </label>
            <div role="group" aria-label="ავტორი" className="options options-scroll">
              {!aq && (
                <Option label="ყველა ავტორი" count={countBy(books, filters, 'author', '')}
                  selected={!filters.author} onPick={() => pick({ author: '' })} />
              )}
              {authors.map((a) => (
                <Option key={a} label={a} count={countBy(books, filters, 'author', a)}
                  selected={filters.author === a} onPick={() => pick({ author: a })} />
              ))}
              {aq && authors.length === 0 && <p className="options-empty">ასეთი ავტორი არ მოიძებნა</p>}
            </div>
          </Dropdown>

          <Dropdown className="sort" ariaLabel={`დალაგება: ${sortLabel}`}
            label={<><Sort /><span className="sort-label">{sortLabel}</span></>}
            open={menu === 'sort'} onOpenChange={toggleSort}>
            <div role="group" aria-label="დალაგება" className="options">
              {sorts.map((s) => (
                <Option key={s.id} label={s.label} selected={sort === s.id}
                  onPick={() => {
                    setSort(s.id)
                    setMenu('')
                  }} />
              ))}
            </div>
          </Dropdown>
        </div>

        <div className="toolbar-status">
          <p role="status">{status === 'ready' ? `${shown.length} წიგნი` : ''}</p>
          {active.map((f) => (
            <button key={f.label} type="button" className="tag" onClick={() => set(f.clear)}
              aria-label={`ფილტრის მოხსნა: ${f.label}`}>
              <span>{f.label}</span>
              <Close />
            </button>
          ))}
          {active.length > 0 && (
            <button type="button" className="link-button" onClick={() => set({ author: '', category: '' })}>
              ყველას გასუფთავება
            </button>
          )}
        </div>
      </div>

      {status === 'loading' && <p className="notice">იტვირთება…</p>}
      {status === 'error' && <p className="notice" role="alert">ბიბლიოთეკა ვერ ჩაიტვირთა. განაახლეთ გვერდი.</p>}

      {status === 'ready' && shown.length > 0 && (
        <ul className="grid">
          {shown.map((b) => (
            <li key={b.slug} className="book">
              <a href={`/books/${b.slug}/`} className="cover" tabIndex={-1} aria-hidden="true">
                <img src={b.cover} alt="" loading="lazy" />
              </a>
              <div className="book-meta">
                <h2 title={b.title}><a href={`/books/${b.slug}/`}>{b.title}</a></h2>
                <p>{b.author}</p>
                <p className="book-year">{b.year}</p>
              </div>
              <div className="book-actions">
                <a href={`/books/${b.slug}/read/`} className="button button-accent">კითხვა</a>
                <a href={b.epub} className="button" aria-label={`ჩამოტვირთეთ „${b.title}“ EPUB ფორმატში`}>
                  <Download /> EPUB
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}

      {status === 'ready' && shown.length === 0 && (
        <div className="empty">
          <p className="empty-title">ეს წიგნი ეტრატში ჯერ არ არის</p>
          <p>შემოგვთავაზეთ და გასაციფრებელ სიაში დავამატებთ.</p>
          <a href="/request/" className="button button-accent">შემოგვთავაზეთ წიგნი</a>
        </div>
      )}
    </main>
  )
}
