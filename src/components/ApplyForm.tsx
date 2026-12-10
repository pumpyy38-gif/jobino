'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Props {
  vacancyId?: string
  cityName?: string
  vacancyTitle?: string
  compact?: boolean
}

type State = 'idle' | 'sending' | 'done' | 'error'

export function ApplyForm({ vacancyId, cityName, vacancyTitle, compact }: Props) {
  const [state, setState] = useState<State>('idle')
  const [error, setError] = useState('')
  const [phone, setPhone] = useState('')

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (state === 'sending') return
    const form = e.currentTarget
    const data = new FormData(form)
    setState('sending')
    setError('')
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          phone: data.get('phone'),
          city: data.get('city'),
          vacancyId,
          consent: data.get('consent') === 'on',
          company_site: data.get('company_site'),
          utm: new URLSearchParams(location.search).get('utm_source') || null,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(json?.error || 'Не получилось отправить заявку. Попробуйте ещё раз.')
        setState('error')
        return
      }
      setState('done')
      window.dispatchEvent(new Event('jobino:apply'))
    } catch {
      setError('Нет связи с сервером. Проверьте интернет и повторите.')
      setState('error')
    }
  }

  if (state === 'done') {
    return (
      <div className="notice-ok" role="status">
        <strong>Заявка принята.</strong>
        <p style={{ marginTop: 6 }}>
          Работодатель позвонит в течение рабочего дня. Если не дозвонились — откликнитесь на похожую вакансию ниже.
        </p>
        {vacancyTitle && <p className="small">Вакансия: {vacancyTitle}</p>}
      </div>
    )
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate={false}>
      <div className="field">
        <label htmlFor={`name-${vacancyId || 'x'}`}>Имя</label>
        <input id={`name-${vacancyId || 'x'}`} name="name" autoComplete="name" required minLength={2} maxLength={60} placeholder="Как к вам обращаться" />
      </div>
      <div className="field">
        <label htmlFor={`phone-${vacancyId || 'x'}`}>Телефон</label>
        <input
          id={`phone-${vacancyId || 'x'}`}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          placeholder="+7 (900) 000-00-00"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <span className="hint">Позвонит работодатель. Номер не публикуется и не передаётся третьим лицам.</span>
      </div>
      {!compact && (
        <div className="field">
          <label htmlFor={`city-${vacancyId || 'x'}`}>Город</label>
          <input
            id={`city-${vacancyId || 'x'}`}
            name="city"
            defaultValue={cityName || ''}
            placeholder="Город, где ищете работу"
            maxLength={60}
          />
        </div>
      )}
      {compact && <input type="hidden" name="city" value={cityName || ''} />}

      <div className="hp" aria-hidden="true">
        <label htmlFor={`hp-${vacancyId || 'x'}`}>Не заполняйте</label>
        <input id={`hp-${vacancyId || 'x'}`} name="company_site" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="checkbox">
        <input type="checkbox" name="consent" required />
        <span>
          Согласен на обработку персональных данных и на передачу моего имени и телефона работодателю или
          партнёрской сети по этой вакансии. Принимаю{' '}
          <Link href="/policy">политику конфиденциальности</Link>
        </span>
      </label>

      {state === 'error' && <div className="notice-err">{error}</div>}

      <button type="submit" className="btn btn-primary btn-block" disabled={state === 'sending'}>
        {state === 'sending' ? 'Отправляем…' : 'Отправить заявку'}
      </button>
      <p className="small muted" style={{ marginTop: -4 }}>
        Отклик бесплатный. Резюме не нужно — работодатель уточнит детали по телефону.
      </p>
    </form>
  )
}
