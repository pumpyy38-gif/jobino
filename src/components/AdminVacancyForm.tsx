'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

export interface Option {
  value: string
  label: string
}

export type VacancyInitial = {
  title?: string
  company?: string
  city?: string
  salary_from?: string
  salary_to?: string
  salary_period?: string
  profession?: string
  schedule?: string
  description?: string
  link?: string
}

export function AdminVacancyForm({
  cities,
  professions,
  initial,
  vacancyId,
}: {
  cities: string[]
  professions: Option[]
  initial?: VacancyInitial
  vacancyId?: string
}) {
  const router = useRouter()
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string>('')
  const [link, setLink] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setState('sending')
    setError('')
    const fd = new FormData(e.currentTarget)
    try {
      const url = vacancyId ? `/api/admin/vacancies?id=${vacancyId}` : '/api/admin/vacancies'
      const res = await fetch(url, { method: vacancyId ? 'PATCH' : 'POST', body: fd })
      const raw = await res.text()
      let json: { error?: string; url?: string } = {}
      try {
        json = JSON.parse(raw)
      } catch {
        json = { error: `Сервер вернул ошибку ${res.status}. Попробуйте ещё раз или проверьте размер картинки (до 5 МБ).` }
      }
      if (!res.ok) {
        setError(json?.error || `Не удалось сохранить вакансию (код ${res.status})`)
        setState('error')
        return
      }
      setState('done')
      setLink(window.location.origin + json.url)
      router.refresh()
    } catch {
      setError('Нет связи с сервером')
      setState('error')
    }
  }

  if (state === 'done') {
    return (
      <div className="notice-ok">
        <strong>Вакансия опубликована.</strong>
        <p style={{ marginTop: 6 }}>
          Открыть: <a href={link} target="_blank" rel="noreferrer">{link}</a>
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <a href="/admin/vacancies/new" className="btn btn-primary btn-sm">Добавить ещё</a>
          <a href="/admin/vacancies" className="btn btn-outline btn-sm">Все вакансии</a>
        </div>
      </div>
    )
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="title">Название вакансии <span className="req">*</span></label>
        <input id="title" name="title" required minLength={3} maxLength={200} placeholder="Курьер на своём автомобиле" defaultValue={initial?.title} />
      </div>

      <div className="grid grid-2" style={{ gap: 12 }}>
        <div className="field">
          <label htmlFor="company">Компания</label>
          <input id="company" name="company" maxLength={200} placeholder="ООО «Ромашка»" defaultValue={initial?.company} />
        </div>
        <div className="field">
          <label htmlFor="city">Город <span className="req">*</span></label>
          <input id="city" name="city" required list="cities" maxLength={60} placeholder="Ижевск" defaultValue={initial?.city} />
          <datalist id="cities">
            {cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="grid grid-3" style={{ gap: 12 }}>
        <div className="field">
          <label htmlFor="salary_from">Зарплата от (₽)</label>
          <input id="salary_from" name="salary_from" inputMode="numeric" placeholder="60000" defaultValue={initial?.salary_from} />
        </div>
        <div className="field">
          <label htmlFor="salary_to">Зарплата до (₽)</label>
          <input id="salary_to" name="salary_to" inputMode="numeric" placeholder="90000" defaultValue={initial?.salary_to} />
        </div>
        <div className="field">
          <label htmlFor="salary_period">Период</label>
          <select id="salary_period" name="salary_period" defaultValue={initial?.salary_period || 'month'}>
            <option value="month">в месяц</option>
            <option value="shift">за смену</option>
            <option value="hour">в час</option>
          </select>
        </div>
      </div>

      <div className="grid grid-2" style={{ gap: 12 }}>
        <div className="field">
          <label htmlFor="profession">Профессия</label>
          <select id="profession" name="profession" defaultValue={initial?.profession || ''}>
            <option value="">Определить автоматически</option>
            {professions.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="schedule">График</label>
          <input id="schedule" name="schedule" maxLength={80} placeholder="2/2, полный день, вахта" defaultValue={initial?.schedule} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="description">Описание <span className="req">*</span></label>
        <textarea
          defaultValue={initial?.description}
          id="description"
          name="description"
          required
          maxLength={6000}
          placeholder="Что делать, условия, требования. Без дискриминационных требований."
          style={{ minHeight: 140 }}
        />
        <span className="hint">Этот текст увидит соискатель. 2–5 абзацев достаточно.</span>
      </div>

      <div className="field">
        <label htmlFor="link">Ссылка для отклика</label>
        <input id="link" name="link" inputMode="url" placeholder="https://ваша-партнёрская-ссылка" defaultValue={initial?.link} />
        <span className="hint">Партнёрская или своя форма. Если пусто — покажем форму отклика на сайте.</span>
      </div>

      <div className="field">
        <label htmlFor="image">Картинка вакансии</label>
        <label className="file-drop" htmlFor="image">
          <input
            id="image"
            name="image"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            ref={fileRef}
            onChange={(e) => {
              const f = e.target.files?.[0]
              setPreview(f ? URL.createObjectURL(f) : '')
            }}
          />
          {preview ? (
            <img src={preview} alt="Предпросмотр" className="file-preview" />
          ) : (
            <span>
              <b>Загрузить с компьютера</b>
              <span className="hint">Необязательно. PNG, JPG или WebP, до 5 МБ — покажем в карточке вакансии.</span>
            </span>
          )}
        </label>
        {preview && (
          <button type="button" className="btn btn-outline btn-sm" style={{ alignSelf: 'flex-start' }}
            onClick={() => { setPreview(''); if (fileRef.current) fileRef.current.value = '' }}>
            Убрать картинку
          </button>
        )}
      </div>

      {state === 'error' && <div className="notice-err">{error}</div>}

      <p className="small muted" style={{ margin: 0 }}><span className="req">*</span> — обязательные поля</p>
      <button className="btn btn-primary" type="submit" disabled={state === 'sending'}>
        {state === 'sending' ? 'Сохраняю…' : vacancyId ? 'Сохранить изменения' : 'Опубликовать вакансию'}
      </button>
    </form>
  )
}
