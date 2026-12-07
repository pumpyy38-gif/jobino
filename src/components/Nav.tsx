'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ITEMS: { href: string; label: string; match: (p: string) => boolean }[] = [
  { href: '/poisk', label: 'Вакансии', match: (p) => p === '/poisk' || p.includes('/vacanc') || /^\/[^/]+$/.test(p) },
  { href: '/zarplaty', label: 'Зарплаты', match: (p) => p.startsWith('/zarplaty') || p.includes('/salary') },
  { href: '/goroda', label: 'Города', match: (p) => p.startsWith('/goroda') },
  { href: '/blog', label: 'Журнал', match: (p) => p.startsWith('/blog') },
]

export function Nav() {
  const path = usePathname() || '/'
  const isCityPath = /^\/[^/]+$/.test(path) && !['/poisk', '/zarplaty', '/goroda', '/blog', '/employer', '/policy'].includes(path)

  return (
    <nav className="nav" aria-label="Основная навигация">
      {ITEMS.map((item) => {
        const active = item.href === '/poisk' ? path === '/poisk' || isCityPath || path.includes('/vacanc') : item.match(path)
        return (
          <Link key={item.href} href={item.href} className={active ? 'is-active' : undefined} aria-current={active ? 'page' : undefined}>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
