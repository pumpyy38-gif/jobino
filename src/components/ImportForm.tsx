'use client'

import { useState } from 'react'

export function ImportForm() {
  const [provider, setProvider] = useState('pampadu')
  const [url, setUrl] = useState('')
  const [raw, setRaw] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [result, setResult] = useState<string>('')
  const [skipped, setSkipped] = useState<string[]>([])

  async function send() {
    setState('busy')
    setResult('')
    setSkipped([])
    try {
      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(url.trim() ? { provider, url: url.trim() } : { provider, json: raw }),
      })
      const json = await res.json()
      if (!res.ok) {
        setResult(json?.error || 'Ошибка импорта')
        setState('error')
        return
      }
      setResult(`Офферов: ${json.offers}. Новых вакансий: ${json.vacanciesInserted}. Обновлено: ${json.vacanciesUpdated}.`)
      setSkipped(json.skipped || [])
      setState('done')
    } catch {
      setResult('Нет связи с сервером')
      setState('error')
    }
  }

  return (
    <div className="form">
      <div className="field">
        <label htmlFor="provider">Партнёрская программа</label>
        <select id="provider" value={provider} onChange={(e) => setProvider(e.target.value)}>
          <option value="pampadu">Pampadu</option>
          <option value="leads">Leads.su</option>
          <option value="workle">Workle Pro</option>
          <option value="direct">Прямой работодатель</option>
        </select>
      </div>

      <div className="field">
        <label htmlFor="feed-url">Ссылка на фид</label>
        <input id="feed-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://api.pampadu.ru/...feed?token=..." />
        <span className="hint">Если ссылка есть — JSON ниже не нужен.</span>
      </div>

      <div className="field">
        <label htmlFor="feed-json">Или вставьте JSON выгрузки</label>
        <textarea
          id="feed-json"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder='[{"id":"123","name":"Курьер","city":"Ижевск","link":"https://...","payout":450}]'
          style={{ minHeight: 160, fontFamily: 'monospace', fontSize: 13 }}
        />
      </div>

      {result && <div className={state === 'error' ? 'notice-err' : 'notice-ok'}>{result}</div>}
      {skipped.length > 0 && (
        <div className="note">
          Пропущено {skipped.length}: {skipped.slice(0, 5).join('; ')}
        </div>
      )}

      <button className="btn btn-primary" type="button" onClick={send} disabled={state === 'busy'}>
        {state === 'busy' ? 'Импортируем…' : 'Импортировать'}
      </button>
    </div>
  )
}
