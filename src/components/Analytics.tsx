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
      window.ym(id, 'init', {
        ssr: true,
        webvisor: true,
        clickmap: true,
        ecommerce: 'dataLayer',
        referrer: document.referrer,
        url: location.href,
        accurateTrackBounce: true,
        trackLinks: true,
      })
    }

    const allowed = document.cookie.split('; ').some((c) => c.startsWith('cookie_ok='))
    if (allowed) load()
    window.addEventListener('cookie-ok', load)

    // Цели: переход к партнёру и отправка заявки — то, за что платят сети.
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      const link = target?.closest?.('a[href^="/go/"]') as HTMLAnchorElement | null
      if (link && window.ym) window.ym(id, 'reachGoal', 'partner_click')
    }
    const onApply = () => {
      if (window.ym) window.ym(id, 'reachGoal', 'apply_sent')
    }
    document.addEventListener('click', onClick, true)
    window.addEventListener('jobino:apply', onApply)

    return () => {
      window.removeEventListener('cookie-ok', load)
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('jobino:apply', onApply)
    }
  }, [id])

  return (
    <noscript>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://mc.yandex.ru/watch/${id}`}
        style={{ position: 'absolute', left: '-9999px' }}
        alt=""
      />
    </noscript>
  )
}
