import type { Metadata } from 'next'

export const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
export const SITE_NAME = process.env.SITE_NAME || 'JOBINO'

export function abs(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function pageMeta({
  title,
  description,
  path,
  noindex,
}: {
  title: string
  description: string
  path: string
  noindex?: boolean
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: abs(path) },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: abs(path),
      siteName: SITE_NAME,
      locale: 'ru_RU',
      type: 'website',
    },
  }
}

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: abs('/icon.svg'),
    description: 'Агрегатор вакансий по всей России: рабочие специальности, склад, производство, торговля, медицина и офис.',
  }
}

export function breadcrumbLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: abs(it.path),
    })),
  }
}

const RF_CITIES = ['Москва', 'Санкт-Петербург', 'Новосибирск', 'Екатеринбург', 'Казань']

function plainText(md: string): string {
  return md
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^\s*[-*]\s+/gm, '— ')
    .replace(/\[(.+?)\]\((.+?)\)/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function jobPostingLd(v: {
  title: string
  description: string
  published_at: string | Date
  city_name: string | null
  company_name: string | null
  salary_from: number | null
  salary_to: number | null
  salary_period: string
  url: string
  employment?: string | null
  id?: string | number
}) {
  const unit = v.salary_period === 'hour' ? 'HOUR' : v.salary_period === 'shift' ? 'DAY' : 'MONTH'
  const salary: Record<string, unknown> = {
    '@type': 'MonetaryAmount',
    currency: 'RUB',
    value: {
      '@type': 'QuantitativeValue',
      ...(v.salary_from ? { minValue: v.salary_from } : {}),
      ...(v.salary_to ? { maxValue: v.salary_to } : {}),
      unitText: unit,
    },
  }

  const posted = new Date(v.published_at)
  const validThrough = new Date(posted.getTime() + 60 * 24 * 3600 * 1000).toISOString().slice(0, 10)
  const countryWide = !v.city_name || /росси/i.test(v.city_name)
  const cities = countryWide ? RF_CITIES : [v.city_name as string]

  const place = (locality: string) => ({
    '@type': 'Place',
    address: { '@type': 'PostalAddress', addressCountry: 'RU', addressLocality: locality },
  })

  const employmentMap: Record<string, string> = {
    'Частичная занятость': 'PART_TIME',
    'Подработка': 'PART_TIME',
    'Временная работа': 'TEMPORARY',
    'Стажировка': 'INTERN',
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    identifier: v.id ? { '@type': 'PropertyValue', name: SITE_NAME, value: String(v.id) } : undefined,
    title: v.title,
    description: plainText(v.description).slice(0, 5000),
    datePosted: posted.toISOString().slice(0, 10),
    validThrough,
    employmentType: employmentMap[v.employment || ''] || 'FULL_TIME',
    hiringOrganization: { '@type': 'Organization', name: v.company_name || 'Работодатель' },
    jobLocation: cities.length === 1 ? place(cities[0]) : cities.map(place),
    ...(v.salary_from || v.salary_to ? { baseSalary: salary } : {}),
    url: v.url,
    directApply: true,
  }
}

export function faqLd(items: Array<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: { '@type': 'Answer', text: it.a },
    })),
  }
}

export function JsonLd({ data }: { data: unknown | unknown[] }) {
  const list = Array.isArray(data) ? data : [data]
  return (
    <>
      {list.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d) }} />
      ))}
    </>
  )
}
