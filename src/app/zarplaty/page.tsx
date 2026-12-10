import { permanentRedirect } from 'next/navigation'

/** Раздел статистики зарплат убран с сайта — старые ссылки уводим в вакансии. */
export default function ZarplatyRedirect() {
  permanentRedirect('/poisk')
}
