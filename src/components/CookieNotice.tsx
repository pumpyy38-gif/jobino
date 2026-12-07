'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

/** Уведомление об использовании cookie (152-ФЗ, ст. 6, и требования Роскомнадзора). */
export function CookieNotice() {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const ok = document.cookie.split('; ').some((c) => c.startsWith('cookie_ok='))
    if (!ok) setShown(true)
  }, [])

  if (!shown) return null

  return (
    <div className="cookie-note" role="dialog" aria-label="Использование cookie" aria-live="polite">
      <p>
        Мы используем cookie: без них не работает выбор города и отклик, а ещё мы считаем статистику посещений. Данные
        передаются только по выбранной вакансии — подробности в{' '}
        <Link href="/policy">политике конфиденциальности</Link>.
      </p>
      <div className="cookie-note-actions">
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => {
            const maxAge = 60 * 60 * 24 * 365
            document.cookie = `cookie_ok=1; path=/; max-age=${maxAge}; samesite=lax`
            window.dispatchEvent(new Event('cookie-ok'))
            setShown(false)
          }}
        >
          Понятно
        </button>
        <Link href="/policy" className="btn btn-sm btn-outline">
          Подробнее
        </Link>
      </div>
    </div>
  )
}
