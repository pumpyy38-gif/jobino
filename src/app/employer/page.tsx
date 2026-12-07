import Link from 'next/link'
import { Breadcrumbs } from '@/components/Site'
import { EmployerRequestForm } from '@/components/EmployerRequestForm'
import { IconCheck } from '@/components/Icons'
import { siteTotals, listCities } from '@/lib/queries'
import { plural } from '@/lib/text'
import { pageMeta, JsonLd, faqLd } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export const metadata = pageMeta({
  title: 'Разместить вакансию — 200 ₽ за 30 дней',
  description:
    'Размещение вакансии на агрегаторе «JOBINO»: 200 ₽ за 30 дней, приоритет — 350 ₽. Оплата картой, отклики приходят на телефон, без договора и бухгалтерии.',
  path: '/employer',
})

const FAQ = [
  {
    q: 'Кому подходит размещение?',
    a: 'Магазинам, складам, кафе, производствам, автосервисам и небольшим компаниям, которым нужны люди «на вчера»: курьеры, грузчики, продавцы, повара, водители, сварщики.',
  },
  {
    q: 'Как происходит оплата?',
    a: 'Картой онлайн через ЮKassa, 200 ₽ за 30 дней (350 ₽ — с закреплением в топе выдачи). Для юрлиц — счёт на оплату по заявке.',
  },
  {
    q: 'Что приходит работодателю?',
    a: 'Отклики приходят на телефон и e-mail сразу: имя, телефон кандидата, город. Резюме не требуется — соискатель заполняет короткую форму.',
  },
  {
    q: 'Можно ли редактировать вакансию?',
    a: 'Да, в кабинете работодателя: текст, зарплата, график и контакты меняются в любой момент, пока размещение активно.',
  },
]

export default async function EmployerPage() {
  const [totals, cities] = await Promise.all([siteTotals(), listCities(8)])

  return (
    <div className="container">
      <JsonLd data={faqLd(FAQ)} />
      <Breadcrumbs items={[{ label: 'Работодателям' }]} />

      <div className="page-head">
        <h1>Разместите вакансию за 200 ₽</h1>
        <p className="sub">
          30 дней показа на страницах города и профессии. Без договора, бухгалтерии и менеджера: оплата картой,
          отклики — сразу на телефон.
        </p>
      </div>

      <div className="grid grid-3" style={{ marginBottom: 28 }}>
        <div className="card">
          <div className="small muted">Сейчас на сайте</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 600 }}>
            {totals.vacancies} {plural(totals.vacancies, ['вакансия', 'вакансии', 'вакансий'])}
          </div>
          <div className="small muted">
            в {totals.cities} {plural(totals.cities, ['городе', 'городах', 'городах'])} и по всей России
          </div>
        </div>
        <div className="card">
          <div className="small muted">Срок размещения</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 600 }}>
            30 дней
          </div>
          <div className="small muted">продление в один клик</div>
        </div>
        <div className="card">
          <div className="small muted">Отклики</div>
          <div className="tabular" style={{ fontSize: 22, fontWeight: 600 }}>
            на телефон
          </div>
          <div className="small muted">без резюме и лишних полей</div>
        </div>
      </div>

      <section id="tariffs" className="section" style={{ marginTop: 0 }}>
        <div className="section-head">
          <h2>Тарифы</h2>
          <span className="small muted">оплата картой или по счёту</span>
        </div>
        <div className="grid grid-2">
          <div className="card" style={{ padding: 22 }}>
            <div className="small muted">Базовый</div>
            <div className="tabular" style={{ fontSize: 28, fontWeight: 700, margin: '4px 0' }}>
              200 ₽ <span className="small muted">/ 30 дней</span>
            </div>
            <ul className="prose" style={{ fontSize: 15, paddingLeft: 20, marginTop: 10 }}>
              <li>Показ на странице города и профессии</li>
              <li>Отклики на телефон и e-mail</li>
              <li>Редактирование в кабинете</li>
            </ul>
            <a href="#request" className="btn btn-outline btn-block" style={{ marginTop: 14 }}>
              Выбрать «Базовый»
            </a>
          </div>
          <div className="card" style={{ padding: 22, borderColor: 'var(--accent)' }}>
            <div className="small muted">Приоритет</div>
            <div className="tabular" style={{ fontSize: 28, fontWeight: 700, margin: '4px 0' }}>
              350 ₽ <span className="small muted">/ 30 дней</span>
            </div>
            <ul className="prose" style={{ fontSize: 15, paddingLeft: 20, marginTop: 10 }}>
              <li>Всё из базового тарифа</li>
              <li>Закрепление в начале выдачи города</li>
              <li>Метка «Приоритет» в карточке</li>
              <li>Приоритет в поиске по профессии</li>
            </ul>
            <a href="#request" className="btn btn-primary btn-block" style={{ marginTop: 14 }}>
              Выбрать «Приоритет»
            </a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="layout">
          <div>
            <h2>Что получаете</h2>
            <div className="prose" style={{ marginTop: 12 }}>
              <p className="muted">
                Вакансия попадает в выдачу города и профессии и в поиск — её находят те, кто уже ищет работу. Мы не
                накручиваем показы: в карточке видно название компании, зарплату и условия.
              </p>
              <ul>
                <li>Кандидат оставляет имя, телефон и согласие — звонок приходит вам, а не в колл-центр.</li>
                <li>Можно принимать отклики на несколько вакансий одновременно.</li>
                <li>Модерация в течение рабочего дня: без дискриминационных требований и «зарплат-приманок».</li>
                <li>Города с аудиторией: {cities.slice(0, 6).map((c) => c.name).join(', ')} и другие города России.</li>
              </ul>
            </div>

            <h2 style={{ marginTop: 26 }}>Как это работает</h2>
            <div className="grid grid-3" style={{ marginTop: 12 }}>
              {[
                ['Заявка', 'Присылаете текст вакансии или заполняете форму ниже.'],
                ['Публикация', 'Проверяем и публикуем в течение рабочего дня.'],
                ['Отклики', 'Кандидаты звонят и оставляют заявки — вы выбираете.'],
              ].map(([title, text]) => (
                <div className="card" key={title}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: 'var(--accent)' }}>
                      <IconCheck size={18} />
                    </span>
                    <strong>{title}</strong>
                  </div>
                  <p className="small muted" style={{ marginTop: 6 }}>
                    {text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <aside className="side">
            <div className="card" id="request">
              <h3>Оставить заявку</h3>
              <p className="small muted" style={{ margin: '4px 0 12px' }}>
                Ответим в рабочее время и поможем с текстом объявления.
              </p>
              <EmployerRequestForm />
            </div>
            <div className="note">
              Оплата картой подключается через ЮKassa: после получения ключей магазина в кабинете здесь появится
              кнопка «Оплатить». Пока доступны заявка и счёт для юрлица.
            </div>
          </aside>
        </div>
      </section>

      <section id="faq" className="section">
        <h2 style={{ marginBottom: 12 }}>Вопросы и ответы</h2>
        <div className="faq">
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 16 }}>
          Ищете работу, а не сотрудников? <Link href="/poisk">Перейти к вакансиям</Link>
        </p>
      </section>
    </div>
  )
}
