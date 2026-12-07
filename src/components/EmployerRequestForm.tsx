'use client'

import { useState } from 'react'

export function EmployerRequestForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setState('sending')
    setError('')
    try {
      const res = await fetch('/api/employer-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: data.get('company'),
          contact_name: data.get('contact_name'),
          phone: data.get('phone'),
          email: data.get('email'),
          city: data.get('city'),
          message: data.get('message'),
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(json?.error || 'Не получилось отправить заявку.')
        setState('error')
        return
      }
      setState('done')
    } catch {
      setError('Нет связи с сервером. Повторите попытку.')
      setState('error')
    }
  }

  if (state === 'done') {
    return (
      <div className="notice-ok" role="status">
        <strong>Заявка принята.</strong>
        <p style={{ marginTop: 6 }}>
          Свяжемся в рабочее время, поможем с текстом вакансии и пришлём счёт или ссылку на оплату.
        </p>
      </div>
    )
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="company">Компания</label>
        <input id="company" name="company" placeholder="ООО «Пример»" maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor="contact_name">Контактное лицо</label>
        <input id="contact_name" name="contact_name" required placeholder="Имя" maxLength={60} />
      </div>
      <div className="field">
        <label htmlFor="req_phone">Телефон</label>
        <input id="req_phone" name="phone" type="tel" required placeholder="+7 (900) 000-00-00" maxLength={20} />
      </div>
      <div className="field">
        <label htmlFor="req_email">E-mail</label>
        <input id="req_email" name="email" type="email" placeholder="hr@company.ru" maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor="req_city">Город</label>
        <input id="req_city" name="city" placeholder="Ижевск" maxLength={60} />
      </div>
      <div className="field">
        <label htmlFor="req_message">Кого ищете</label>
        <textarea id="req_message" name="message" placeholder="Например: два грузчика, смены 2/2, 65 000 ₽" maxLength={1000} />
      </div>
      {state === 'error' && <div className="notice-err">{error}</div>}
      <button className="btn btn-primary btn-block" type="submit" disabled={state === 'sending'}>
        {state === 'sending' ? 'Отправляем…' : 'Отправить заявку'}
      </button>
      <p className="small muted">
        Нажимая кнопку, вы соглашаетесь на обработку персональных данных согласно{' '}
        <a href="/policy">политике конфиденциальности</a>.
      </p>
    </form>
  )
}
