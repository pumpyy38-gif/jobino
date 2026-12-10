'use client'

import { useState } from 'react'

/** Кнопки «поделиться»: без сторонних скриптов, только ссылки и буфер обмена. */
export function ShareRow({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false)
  const u = encodeURIComponent(url)
  const t = encodeURIComponent(title)

  const links = [
    { href: `https://t.me/share/url?url=${u}&text=${t}`, label: 'Telegram' },
    { href: `https://vk.com/share.php?url=${u}&title=${t}`, label: 'ВКонтакте' },
    { href: `https://wa.me/?text=${t}%20${u}`, label: 'WhatsApp' },
  ]

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="share-row">
      <span className="muted small">Поделиться:</span>
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="nofollow noopener noreferrer"
          className="share-btn"
        >
          {l.label}
        </a>
      ))}
      <button type="button" onClick={copy} className="share-btn">
        {copied ? 'Ссылка скопирована' : 'Скопировать ссылку'}
      </button>
    </div>
  )
}
