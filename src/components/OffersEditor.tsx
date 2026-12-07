'use client'

import { useState } from 'react'

export interface OfferRow {
  id: number
  title: string
  provider_code: string
  payout: string
  landing_url: string
  is_active: boolean
  vacancies: number
}

export function OffersEditor({ offers }: { offers: OfferRow[] }) {
  const [links, setLinks] = useState<Record<number, string>>(
    Object.fromEntries(offers.map((o) => [o.id, o.landing_url.startsWith('https://pampadu.ru/hr-offers') ? '' : o.landing_url])),
  )
  const [state, setState] = useState<Record<number, 'idle' | 'saving' | 'saved' | 'error'>>({})

  async function save(id: number) {
    setState((s) => ({ ...s, [id]: 'saving' }))
    try {
      const res = await fetch('/api/admin/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, url: links[id] || '', is_active: true }),
      })
      setState((s) => ({ ...s, [id]: res.ok ? 'saved' : 'error' }))
    } catch {
      setState((s) => ({ ...s, [id]: 'error' }))
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {offers.map((o) => {
        const st = state[o.id] || 'idle'
        return (
          <div key={o.id} className="card offer-row">
            <div>
              <div style={{ fontWeight: 600 }}>{o.title}</div>
              <div className="small muted">
                {o.provider_code} · выплата {Number(o.payout).toLocaleString('ru-RU')} ₽ · вакансий: {o.vacancies}
              </div>
            </div>
            <div className="field" style={{ margin: 0 }}>
              <input
                value={links[o.id] || ''}
                onChange={(e) => setLinks({ ...links, [o.id]: e.target.value })}
                placeholder="Вставьте свою партнёрскую ссылку"
                aria-label={`Партнёрская ссылка для ${o.title}`}
                style={{ height: 42 }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button className="btn btn-sm btn-primary" onClick={() => save(o.id)} disabled={st === 'saving'}>
                {st === 'saving' ? 'Сохраняю…' : 'Сохранить'}
              </button>
              {st === 'saved' && <span className="small" style={{ color: 'var(--money)' }}>ссылка принята</span>}
              {st === 'error' && <span className="small" style={{ color: '#b3261e' }}>ошибка</span>}
            </div>
          </div>
        )
      })}
      {!offers.length && (
        <div className="note">
          Офферов пока нет. Загрузите каталог: <code>npm run offers:pampadu</code>.
        </div>
      )}
    </div>
  )
}
