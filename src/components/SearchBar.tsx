'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { IconPin, IconSearch } from './Icons'

interface City { name: string; slug: string; vacancies_count: number }

/** Выбор города с подсказками: города не вываливаются простынёй, их ищут. */
export function CityCombo({
  initialName = '',
  initialSlug = '',
  onPick,
  placeholder = 'Город',
}: {
  initialName?: string
  initialSlug?: string
  onPick?: (city: { name: string; slug: string } | null) => void
  placeholder?: string
}) {
  const [value, setValue] = useState(initialName)
  const [slug, setSlug] = useState(initialSlug)
  const [items, setItems] = useState<City[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const id = useId()

  // Подхватываем город, выбранный в шапке (кнопка «Ижевск») или подтверждённый в попапе.
  useEffect(() => {
    const apply = async () => {
      const hit = document.cookie.split('; ').find((c) => c.startsWith('city_ok='))
      const cookieSlug = hit ? decodeURIComponent(hit.split('=').slice(1).join('=')) : ''
      if (!cookieSlug) return
      setSlug(cookieSlug)
      try {
        const j = await fetch(`/api/cities?slug=${encodeURIComponent(cookieSlug)}`).then((r) => r.json())
        if (j?.city?.name) setValue(j.city.name)
      } catch {
        /* оставим как есть */
      }
    }
    if (!initialName) apply()
    window.addEventListener('city-changed', apply)
    return () => window.removeEventListener('city-changed', apply)
  }, [initialName])

  useEffect(() => {
    if (!open) return
    const q = value.trim()
    // Пустой запрос не дёргаем: иначе в список вываливаются все 1150 городов.
    if (q.length < 2) {
      setItems([])
      return
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(q)}`)
        const json = await res.json()
        const list: City[] = (json.items || []).filter((c: City) => c.slug !== 'rossiya')
        setItems(list)
        setActive(0)
      } catch {
        setItems([])
      }
    }, 140)
    return () => clearTimeout(t)
  }, [value, open])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  function pick(c: City | null) {
    setValue(c ? c.name : '')
    setSlug(c ? c.slug : '')
    setOpen(false)
    onPick?.(c ? { name: c.name, slug: c.slug } : null)
  }

  return (
    <div className="combo" ref={box}>
      <div className="search-field" style={{ width: '100%' }}>
        <IconPin size={18} />
        <input
          id={id}
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          aria-label="Город"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setValue(e.target.value)
            setSlug('')
            onPick?.(null)
            setOpen(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, items.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
            if (e.key === 'Enter' && open && items[active]) { e.preventDefault(); pick(items[active]) }
            if (e.key === 'Escape') setOpen(false)
          }}
        />
      </div>
      <input type="hidden" name="city" value={slug} />
      {open && (
        <div className="combo-panel" id={`${id}-list`} role="listbox">
          <div className="combo-item" onMouseDown={() => pick(null)}>
            <span>Вся Россия</span>
          </div>
          {items.map((c, i) => (
            <div
              key={c.slug}
              role="option"
              aria-selected={i === active}
              className={`combo-item${i === active ? ' is-active' : ''}`}
              onMouseDown={() => pick(c)}
            >
              <span>{c.name}</span>
            </div>
          ))}
          {open && value.trim().length < 2 && (
            <div className="combo-empty">Начните вводить название города — покажем совпадения</div>
          )}
          {open && value.trim().length >= 2 && !items.length && (
            <div className="combo-empty">Город не найден — проверьте написание</div>
          )}
        </div>
      )}
    </div>
  )
}

/** Поиск вакансий: профессия + город с подсказками. */
export function SearchBar({
  action = '/poisk',
  defaultQuery = '',
  defaultCity = '',
  defaultCityName = '',
}: {
  action?: string
  defaultQuery?: string
  defaultCity?: string
  defaultCityName?: string
}) {
  const router = useRouter()
  return (
    <form
      className="search"
      action={action}
      method="get"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        const params = new URLSearchParams()
        const qv = String(fd.get('q') || '').trim()
        const cv = String(fd.get('city') || '').trim()
        if (qv) params.set('q', qv)
        if (cv) params.set('city', cv)
        router.push(`${action}${params.toString() ? `?${params}` : ''}`)
      }}
    >
      <div className="search-field">
        <IconSearch size={18} />
        <label className="sr-only" htmlFor="job-query">
          Профессия или ключевое слово
        </label>
        <input id="job-query" name="q" defaultValue={defaultQuery} placeholder="Профессия или компания" autoComplete="off" />
      </div>
      <div className="search-divider" />
      <CityCombo initialName={defaultCityName} initialSlug={defaultCity} placeholder="Ваш город" />
      <button type="submit" className="btn btn-primary">
        Найти
      </button>
    </form>
  )
}
