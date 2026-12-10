import Link from 'next/link'
import { IconSearch } from '@/components/Icons'

export default function NotFound() {
  return (
    <div className="container">
      <div style={{ padding: '48px 0 24px', maxWidth: 640 }}>
        <div className="small muted" style={{ letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Страница не найдена
        </div>
        <h1 style={{ marginTop: 8 }}>Такой страницы нет</h1>
        <p className="lead muted" style={{ marginTop: 10 }}>
          Возможно, вакансию уже закрыли или адрес набран с ошибкой. Ниже — что можно сделать вместо этого.
        </p>

        <div className="grid grid-3" style={{ marginTop: 22 }}>
          <Link href="/poisk" className="card card-link">
            <strong>Найти работу</strong>
            <p className="small muted" style={{ marginTop: 6 }}>
              Поиск по профессии и городу
            </p>
          </Link>
          <Link href="/goroda" className="card card-link">
            <strong>Выбрать город</strong>
            <p className="small muted" style={{ marginTop: 6 }}>
              Вакансии рядом с вами
            </p>
          </Link>
          <Link href="/professii" className="card card-link">
            <strong>Зарплаты</strong>
            <p className="small muted" style={{ marginTop: 6 }}>
              Медианы по профессиям
            </p>
          </Link>
        </div>

        <Link href="/poisk" className="btn btn-primary" style={{ marginTop: 22 }}>
          <IconSearch size={18} /> К поиску вакансий
        </Link>
      </div>
    </div>
  )
}
