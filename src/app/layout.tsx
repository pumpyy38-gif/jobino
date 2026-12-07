import type { Metadata } from 'next'
import Script from 'next/script'
import './globals.css'
import { Header, Footer, MobileNav, SITE_NAME } from '@/components/Site'
import { JsonLd, SITE_URL, organizationLd } from '@/lib/seo'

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
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const metrika = process.env.METRIKA_ID
  return (
    <html lang="ru">
      <body>
        <Header />
        <main className="main">{children}</main>
        <Footer />
        <MobileNav />
        <JsonLd data={organizationLd()} />
        {metrika ? (
          <Script id="ya-metrika" strategy="afterInteractive">{`
            (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
            m[i].l=1*new Date();k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
            (window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");
            ym(${JSON.stringify(metrika)}, "init", {clickmap:true,trackLinks:true,accurateTrackBounce:true});
          `}</Script>
        ) : null}
      </body>
    </html>
  )
}
