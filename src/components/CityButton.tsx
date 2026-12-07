'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { IconPin } from './Icons'

interface CityHit {
  name: string
  slug: string
}

const RESERVED = new Set([
  'poisk', 'zarplaty', 'goroda', 'blog', 'employer', 'policy', 'admin',
  'company', 'api', 'go', 'sitemaps', 'vacancy', '_next', 'icon.png', 'logo-jobino.png',
])

function readCookie(name: string): string {
  if (typeof document === 'undefined') return ''
  const hit = document.cookie.split('; ').find((c) => c.startsWith(name + '='))
  return hit ? decodeURIComponent(hit.split('=').slice(1).join('=')) : ''
}

function saveCity(slug: string) {
  document.cookie = `city_ok=${encodeURIComponent(slug)}; path=/; max-age=15552000; samesite=lax`
}

function slugFromPath(path: string): string {
  const first = (path || '/').split('?')[0].split('/').filter(Boolean)[0]
  if (!first || RESERVED.has(first)) return ''
  return first
}

/** Кнопка города в шапке + всплывающее подтверждение «Вы находитесь в …?» */
export function CityButton() {
  const pathname = usePathname() || '/'
  const router = useRouter()
  const [slug, setSlug] = useState('')
  const [name, setName] = useState('')
  const [open, setOpen] = useState(false)
  const [picking, setPicking] = useState(false)
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<CityHit[]>([])
  const [asked, setAsked] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const pathSlug = slugFromPath(pathname)

  // Какой город показывать: из адреса страницы, иначе — подтверждённый в cookie
  useEffect(() => {
    const cookieCity = readCookie('city_ok')
    const active = pathSlug || cookieCity
    if (pathSlug && pathSlug !== 'rossiya') {
      setSlug(pathSlug)
      // автопоказ вопроса при первом заходе на чужой город
      if (!asked && cookieCity !== pathSlug) {
        setOpen(true)
        setAsked(true)
      }
    } else {
      setSlug(cookieCity)
    }
  }, [pathSlug, asked])

  // Имя города по slug
  useEffect(() => {
    if (!slug) {
      setName('')
      return
    }
    let alive = true
    fetch(`/api/cities?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((j) => {
        if (alive) setName(j?.city?.name || '')
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [slug])

  // Подсказки при выборе другого города
  useEffect(() => {
    if (!picking) return
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(query)}`)
        const json = await res.json()
        setItems(Array.isArray(json?.items) ? json.items : [])
      } catch {
        setItems([])
      }
    }, 180)
    return () => clearTimeout(t)
  }, [query, picking])

  // Закрытие по клику вне и по Escape
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (open && picking) setTimeout(() => inputRef.current?.focus(), 40)
  }, [open, picking])

  function confirm() {
    if (slug) saveCity(slug)
    setOpen(false)
    setPicking(false)
  }

  function pick(next: string, label: string) {
    saveCity(next)
    setSlug(next)
    setName(label)
    setOpen(false)
    setPicking(false)
    setQuery('')
    router.push(`/${next}`)
  }

  const label = name || (slug ? 'Город' : 'Выбрать город')

  return (
    <div className="city-wrap" ref={wrapRef}>
      <button
        type="button"
        className="city-btn"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v)
          setPicking(false)
        }}
      >
        <IconPin size={16} />
        <span className="city-name">{label}</span>
      </button>

      {open && (
        <div className="city-pop" role="dialog" aria-label="Ваш город">
          {name && !picking ? (
            <>
              <p className="city-pop-q">
                Вы находитесь в <b>{name}</b>?
              </p>
              <div className="city-pop-actions">
                <button type="button" className="btn btn-sm btn-primary" onClick={confirm}>
                  Да, верно
                </button>
                <button type="button" className="btn btn-sm btn-outline" onClick={() => setPicking(true)}>
                  Другой
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="city-pop-q">{picking ? 'Выберите город' : 'В каком городе ищете работу?'}</p>
              <div className="city-pop-pick">
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Название города"
                  aria-label="Название города"
                  autoComplete="off"
                />
                {items.length > 0 && (
                  <div className="city-pop-list" role="listbox">
                    {items.map((c) => (
                      <button type="button" key={c.slug} role="option" aria-selected="false" onClick={() => pick(c.slug, c.name)}>
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
