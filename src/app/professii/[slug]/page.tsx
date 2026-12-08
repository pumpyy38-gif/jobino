import Link from 'next/link'
import { notFound } from 'next/navigation'
import { q } from '@/lib/db'
import { getProfession } from '@/lib/queries'
import { PROFESSIONS } from '@/lib/professions'
import { Breadcrumbs } from '@/components/Site'
import { VacancyCard } from '@/components/VacancyCard'
import { JsonLd, breadcrumbLd, faqLd, pageMeta } from '@/lib/seo'
import { fmtMoney, plural } from '@/lib/text'
import type { VacancyListItem } from '@/lib/queries'

export const dynamic = 'force-dynamic'

interface Row extends VacancyListItem {
  city_slug: string
  city_name: string
  company_name: string | null
  image_url: string | null
  schedule: string | null
  employment: string | null
  tags: string[] | null
  provider_code: string | null
}

function instr(slug: string, name: string) {
  const entry = PROFESSIONS.find((p) => p.slug === slug)
  return entry?.instrumental || name.toLowerCase()
}

async function loadProfession(slug: string) {
  const prof = await getProfession(slug)
  if (!prof) return null

  const [stats] = await q<{ total: number; with_salary: number; med: number | null; p25: number | null; p75: number | null }>(
    `with s as (
       select coalesce(v.salary_from, v.salary_to) as lo, coalesce(v.salary_to, v.salary_from) as hi,
              case v.salary_period when 'hour' then 165 when 'shift' then 21 when 'day' then 21 else 1 end as k
       from vacancies v
       where v.status = 'active' and v.profession_id = $1 and (v.salary_from is not null or v.salary_to is not null)
     )
     select (select count(*)::int from vacancies where status = 'active' and profession_id = $1) as total,
            count(*)::int as with_salary,
            percentile_cont(0.5) within group (order by (lo + hi) / 2 * k) as med,
            percentile_cont(0.25) within group (order by (lo + hi) / 2 * k) as p25,
            percentile_cont(0.75) within group (order by (lo + hi) / 2 * k) as p75
     from s`,
    [prof.id],
  )

  const vacancies = await q<Row>(
    `select v.id::text as id, v.title, v.salary_from, v.salary_to, v.salary_period, v.published_at,
            ci.slug as city_slug, ci.name as city_name, c.name as company_name,
            v.image_url, v.schedule, v.employment, v.tags, v.provider_code
     from vacancies v
     join cities ci on ci.id = v.city_id
     left join companies c on c.id = v.company_id
     where v.status = 'active' and v.profession_id = $1
     order by v.published_at desc
     limit 12`,
    [prof.id],
  )

  const cities = await q<{ slug: string; name: string; n: number }>(
    `select ci.slug, ci.name, count(*)::int as n
     from vacancies v join cities ci on ci.id = v.city_id
     where v.status = 'active' and v.profession_id = $1 and ci.slug <> 'rossiya'
     group by ci.slug, ci.name
     order by n desc, ci.name
     limit 24`,
    [prof.id],
  )

  return { prof, stats, vacancies, cities }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await loadProfession(slug)
  if (!data) return { title: 'Профессия не найдена' }
  const { prof, stats } = data
  const total = stats?.total ?? 0
  const med = stats?.med ? `медиана ${fmtMoney(Math.round(Number(stats.med)))} ₽` : 'актуальные зарплаты'
  return pageMeta({
    title: `Работа ${instr(prof.slug, prof.name)} в России — ${total} ${plural(total, ['вакансия', 'вакансии', 'вакансий'])}, ${med}`,
    description: `Вакансии ${instr(prof.slug, prof.name)} по России: ${total} ${plural(total, ['предложение', 'предложения', 'предложений'])}, ${med}. Требования, график и отклик без резюме.`,
    path: `/professii/${prof.slug}`,
  })
}

export default async function ProfessionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await loadProfession(slug)
  if (!data) notFound()

  const { prof, stats, vacancies, cities } = data
  const name = prof.name.toLowerCase()
  const instrName = instr(prof.slug, prof.name)
  const med = stats?.med ? Math.round(Number(stats.med)) : null
  const p25 = stats?.p25 ? Math.round(Number(stats.p25)) : null
  const p75 = stats?.p75 ? Math.round(Number(stats.p75)) : null
  const total = stats?.total ?? 0

  const faq = [
    {
      q: `Сколько зарабатывает ${name} в России?`,
      a: med
        ? `По вакансиям с указанной зарплатой медиана — ${fmtMoney(med)} ₽ в месяц. Половина предложений в диапазоне ${fmtMoney(p25 || med)}–${fmtMoney(p75 || med)} ₽. Итоговый доход зависит от графика, переработок и региона.`
        : `Сумма зависит от города и графика: часть работодателей указывает доход только на собеседовании. Смотрите конкретные предложения в списке — там указаны условия.`,
    },
    {
      q: 'Берут ли на эту работу без опыта?',
      a: 'Да, для большинства массовых позиций опыт не требуется: обучение занимает от одного дня до недели. В объявлениях такие вакансии помечены «без опыта» и «без резюме».',
    },
    {
      q: 'Нужно ли резюме?',
      a: 'Для отклика достаточно имени и телефона. Резюме может попросить работодатель на этапе оформления, но решение о выходе принимается по документам и короткому разговору.',
    },
  ]

  return (
    <div className="wrap">
      <Breadcrumbs items={[{ label: 'Профессии', href: '/professii' }, { label: prof.name }]} />
      <JsonLd
        data={[
          breadcrumbLd([
            { name: 'Главная', path: '/' },
            { name: 'Профессии', path: '/professii' },
            { name: prof.name, path: `/professii/${prof.slug}` },
          ]),
          faqLd(faq),
        ]}
      />

      <h1>Работа {instrName} в России</h1>
      <p className="lead">
        {total} {plural(total, ['вакансия', 'вакансии', 'вакансий'])} по стране
        {med ? `, медиана зарплаты — ${fmtMoney(med)} ₽ в месяц` : ''}. Отклик без резюме, ответ работодателя в течение рабочего дня.
      </p>

      {med && (
        <div className="card" style={{ marginTop: 18 }}>
          <h3>Сколько платят</h3>
          <div className="stat-row" style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginTop: 10 }}>
            <div>
              <div className="muted small">нижняя четверть</div>
              <b>{fmtMoney(p25 || med)} ₽</b>
            </div>
            <div>
              <div className="muted small">медиана</div>
              <b style={{ fontSize: 22 }}>{fmtMoney(med)} ₽</b>
            </div>
            <div>
              <div className="muted small">верхняя четверть</div>
              <b>{fmtMoney(p75 || med)} ₽</b>
            </div>
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>
            Расчёт по {stats?.with_salary ?? 0} вакансиям с указанной зарплатой. Это ориентир по рынку, а не данные Росстата.
          </p>
        </div>
      )}

      <section className="section">
        <div className="section-head">
          <h2>Свежие вакансии</h2>
          <Link href={`/poisk?q=${encodeURIComponent(prof.name)}`}>Все вакансии {instrName}</Link>
        </div>
        {vacancies.length ? (
          <div className="grid-2">
            {vacancies.map((v) => (
              <VacancyCard key={v.id} v={v} />
            ))}
          </div>
        ) : (
          <p className="muted">Сейчас активных вакансий нет — загляните позже или посмотрите другие направления.</p>
        )}
      </section>

      {cities.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Города с вакансиями {instrName}</h2>
          </div>
          <div className="chips">
            {cities.map((c) => (
              <Link key={c.slug} href={`/${c.slug}/vacancies/${prof.slug}`} className="chip">
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <h2>Частые вопросы</h2>
        <div className="faq">
          {faq.map((f) => (
            <details key={f.q} className="faq-item">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
