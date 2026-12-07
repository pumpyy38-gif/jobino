'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export interface LinkRow {
  id: string
  title: string
  city: string | null
  provider: string | null
  url: string
  active: boolean
}

/** Список вакансий, где достаточно вставить партнёрскую ссылку. */
export function LinksEditor({ rows }: { rows: LinkRow[] }) {
  const router = useRouter()
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(rows.map((r) => [r.id, r.url])),
  )
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [error, setError] = useState('')

  async function save() {
    setState('saving')
    setError('')
    const items = rows.map((r) => ({ id: r.id, url: values[r.id] ?? '' }))
    try {
      const res = await fetch('/api/admin/vacancies/links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || json?.errors?.length) {
        setError((json?.errors || []).join('; ') || json?.error || 'Не удалось сохранить')
        setState('error')
        return
      }
      setState('saved')
      router.refresh()
      setTimeout(() => setState('idle'), 2500)
    } catch {
      setError('Нет связи с сервером')
      setState('error')
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {rows.map((r) => (
          <div key={r.id} className="card" style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{r.title}</div>
                <div className="small muted">
                  {r.city || '—'} · {r.provider || 'партнёр'} ·{' '}
                  {r.active ? 'опубликована' : 'скрыта'} ·{' '}
                  <a href={`/go/${r.id}`} target="_blank" rel="noreferrer">
                    /go/{r.id}
                  </a>
                </div>
              </div>
              <a href={`/admin/vacancies/${r.id}/edit`} className="btn btn-outline btn-sm">
                Редактировать
              </a>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                value={values[r.id] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [r.id]: e.target.value }))}
                placeholder="https://партнёрская-ссылка"
                inputMode="url"
                style={{ flex: '1 1 380px', height: 42, padding: '0 12px', border: '1px solid var(--border)', borderRadius: 10 }}
              />
              {values[r.id] ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setValues((v) => ({ ...v, [r.id]: '' }))}
                >
                  Очистить
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {error && <div className="notice-err" style={{ marginTop: 12 }}>{error}</div>}

      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 16 }}>
        <button className="btn btn-primary" onClick={save} disabled={state === 'saving'}>
          {state === 'saving' ? 'Сохраняю…' : 'Сохранить все ссылки'}
        </button>
        {state === 'saved' && <span className="small" style={{ color: '#0b6b45' }}>Сохранено</span>}
      </div>
    </div>
  )
}
