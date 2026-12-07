'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { IconPin, IconSearch } from './Icons'

interface City { name: string; slug: string; vacancies_count: number }

/** Города ищут, а не читают списком: поле + короткая выдача. */
export function CityList({ cities }: { cities: City[] }) {
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()

  const items = useMemo(() => {
    if (!term) return cities.slice(0, 40)
    return cities.filter((c) => c.name.toLowerCase().startsWith(term)).slice(0, 60)
  }, [cities, term])

  const other = useMemo(() => {
    if (!term) return []
    return cities.filter((c) => !c.name.toLowerCase().startsWith(term) && c.name.toLowerCase().includes(term)).slice(0, 20)
  }, [cities, term])

  return (
    <>
      <div className="search" style={{ gridTemplateColumns: '1fr', maxWidth: 560, marginTop: 0 }}>
        <div className="search-field">
          <IconSearch size={18} />
          <label className="sr-only" htmlFor="city-filter">Поиск города</label>
          <input
            id="city-filter"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Начните вводить город: Ижевск, Казань, Сочи"
            autoComplete="off"
          />
        </div>
      </div>

      <p className="small muted" style={{ margin: '14px 0 12px' }}>
        {term ? `Найдено: ${items.length + other.length}` : 'Популярные города — там больше всего вакансий'}
      </p>

      <div className="chips">
        {items.map((c) => (
          <Link key={c.slug} href={`/${c.slug}`} className="chip">
            <IconPin size={14} /> {c.name} <span className="count">{c.vacancies_count}</span>
          </Link>
        ))}
      </div>

      {other.length > 0 && (
        <>
          <p className="small muted" style={{ margin: '18px 0 10px' }}>Похожие названия</p>
          <div className="chips">
            {other.map((c) => (
              <Link key={c.slug} href={`/${c.slug}`} className="chip">
                {c.name} <span className="count">{c.vacancies_count}</span>
              </Link>
            ))}
          </div>
        </>
      )}

      {!items.length && !other.length && (
        <div className="empty" style={{ marginTop: 8 }}>
          <h3>Город не найден</h3>
          <p className="muted">Попробуйте первые буквы названия или ищите сразу по всей России.</p>
          <div className="chips">
            <Link href="/poisk" className="chip">Искать по всей России</Link>
          </div>
        </div>
      )}
    </>
  )
}
