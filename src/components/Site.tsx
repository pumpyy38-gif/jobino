import { NewYearHat } from './NewYearHat'
import Link from 'next/link'
import { IconBriefcase, IconSearch, IconPin, IconChart, IconUser } from './Icons'
import { Nav } from './Nav'
import { getOperator } from '@/lib/legal'
import { CityButton } from './CityButton'

export const SITE_NAME = process.env.SITE_NAME || 'JOBINO'

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label={`${SITE_NAME} — на главную`}>
      <span className="logo-wrap">
        <img src="/logo-jobino.png" alt={SITE_NAME} className="logo-img" width={126} height={30} />
        <NewYearHat />
      </span>
    </Link>
  )
}

export function Header() {
  return (
    <header className="header">
      <div className="container header-inner">
        <Logo />
        <Nav />
        <span className="header-spacer" />
        <CityButton />
        <Link href="/employer" className="btn btn-primary btn-sm">
          Разместить вакансию
        </Link>
      </div>
    </header>
  )
}

export function MobileNav({ active }: { active?: 'vacancies' | 'salaries' | 'cities' | 'employer' }) {
  const item = (key: string, href: string, label: string, icon: React.ReactNode) => (
    <Link href={href} className={active === key ? 'is-active' : undefined} aria-current={active === key ? 'page' : undefined}>
      {icon}
      <span>{label}</span>
    </Link>
  )
  return (
    <nav className="mobile-nav" aria-label="Мобильная навигация">
      {item('vacancies', '/poisk', 'Вакансии', <IconSearch size={20} />)}
      {item('salaries', '/zarplaty', 'Зарплаты', <IconChart size={20} />)}
      {item('cities', '/goroda', 'Города', <IconPin size={20} />)}
      {item('employer', '/employer', 'Работодателю', <IconUser size={20} />)}
    </nav>
  )
}

export function Footer() {
  const OPERATOR = getOperator()
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p className="small muted" style={{ maxWidth: 300, marginTop: 12 }}>
              Вакансии от проверенных партнёров: склад, доставка, производство, торговля, медицина и офис.
            </p>
          </div>
          <div>
            <h4>Соискателям</h4>
            <ul>
              <li><Link href="/poisk">Поиск вакансий</Link></li>
              <li><Link href="/professii">Профессии</Link></li>
              <li><Link href="/zarplaty">Зарплаты</Link></li>
              <li><Link href="/goroda">Города</Link></li>
              <li><Link href="/blog">Журнал</Link></li>
            </ul>
          </div>
          <div>
            <h4>Работодателям</h4>
            <ul>
              <li><Link href="/employer">Разместить вакансию</Link></li>
              <li><Link href="/employer#tariffs">Условия размещения</Link></li>
              <li><Link href="/employer#faq">Вопросы и ответы</Link></li>
            </ul>
          </div>
          <div>
            <h4>Документы</h4>
            <ul>
              <li><Link href="/policy">Политика конфиденциальности</Link></li>
              <li><Link href="/policy#consent">Согласие на обработку данных</Link></li>
              <li><Link href="/policy#ads">О партнёрских предложениях</Link></li>
              <li><Link href="/credits">Фото и лицензии</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-legal">
          <span>
            Владелец сайта: {OPERATOR.name}
            {OPERATOR.inn ? ` · ИНН ${OPERATOR.inn}` : ''}
          </span>
          <span>
            Обращения: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
          </span>
        </div>
        <p className="disclaimer">
          {SITE_NAME} — агрегатор вакансий. Вакансии размещаются партнёрскими программами и работодателями: сайт
          получает вознаграждение за отклики. Зарплаты указаны партнёром и не являются гарантией дохода.
        </p>
      </div>
    </footer>
  )
}

export function PageStats({ items }: { items: Array<{ value: string | number; label: string }> }) {
  return (
    <div className="page-stats">
      {items.map((it, i) => (
        <div className="page-stat" key={i}>
          <b>{it.value}</b>
          <span>{it.label}</span>
        </div>
      ))}
    </div>
  )
}

export function Breadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav className="breadcrumbs" aria-label="Хлебные крошки">
      <Link href="/">Главная</Link>
      {items.map((it, i) => (
        <span key={i} style={{ display: 'contents' }}>
          <span className="sep">/</span>
          {it.href ? <Link href={it.href}>{it.label}</Link> : <span>{it.label}</span>}
        </span>
      ))}
    </nav>
  )
}
