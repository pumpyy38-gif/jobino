import type { Metadata } from 'next'
import './globals.css'
import { Header, Footer, MobileNav, SITE_NAME } from '@/components/Site'
import { JsonLd, SITE_URL, organizationLd } from '@/lib/seo'
import { CookieNotice } from '@/components/CookieNotice'
import { Analytics } from '@/components/Analytics'
import { Snow } from '@/components/Snow'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — вакансии по всей России`,
    template: `%s — ${SITE_NAME}`,
  },
  description:
    'Поиск работы по всей России: вакансии курьером, на складе, на производстве, в торговле, медицине и офисе. Честные зарплаты и отклик в один клик.',
  applicationName: SITE_NAME,
  formatDetection: { telephone: false },
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    locale: 'ru_RU',
    siteName: SITE_NAME,
    url: SITE_URL,
    title: `${SITE_NAME} — вакансии по всей России`,
    description:
      'Вакансии от проверенных партнёров: реальные зарплаты, отклик в один клик, без резюме и собеседований.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'JOBINO — работа рядом' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — вакансии по всей России`,
    description: 'Вакансии от проверенных партнёров: реальные зарплаты и отклик в один клик.',
    images: ['/og.png'],
  },
  alternates: {
    canonical: SITE_URL,
    types: { 'application/rss+xml': `${SITE_URL}/feed.xml` },
  },
  other: {
    'yandex-verification': 'c8f9302645aad021',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const metrika = process.env.METRIKA_ID || '114998923'
  return (
    <html lang="ru">
      <body>
        <Header />
        <Snow />
        <main className="main">{children}</main>
        <Footer />
        <MobileNav />
        <CookieNotice />
        <JsonLd data={organizationLd()} />
        {metrika ? <Analytics id={metrika} /> : null}
      </body>
    </html>
  )
}
