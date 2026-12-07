'use client'

import { useEffect } from 'react'

declare global {
  interface Window {
    ym?: (...args: unknown[]) => void
    __ymLoaded?: string
  }
}

/** Яндекс Метрика подключается только после согласия на cookie (152-ФЗ). */
export function Analytics({ id }: { id: string }) {
  useEffect(() => {
    const load = () => {
      if (window.__ymLoaded === id) return
      window.__ymLoaded = id
      const s = document.createElement('script')
      s.async = true
      s.src = 'https://mc.yandex.ru/metrika/tag.js'
      document.head.appendChild(s)
      window.ym =
        window.ym ||
        function (...args: unknown[]) {
          ;(window.ym as unknown as { a: unknown[] }).a = (window.ym as unknown as { a: unknown[] }).a || []
          ;(window.ym as unknown as { a: unknown[] }).a.push(args)
        }
      window.ym(id, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true })
    }

    const allowed = document.cookie.split('; ').some((c) => c.startsWith('cookie_ok='))
    if (allowed) load()
    window.addEventListener('cookie-ok', load)
    return () => window.removeEventListener('cookie-ok', load)
  }, [id])

  return null
}
