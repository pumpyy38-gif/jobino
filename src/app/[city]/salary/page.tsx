import { permanentRedirect } from 'next/navigation'

/** Статистика зарплат по городу убрана — ведём на список вакансий города. */
export default async function CitySalaryRedirect({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params
  permanentRedirect(`/${city}/vacancies`)
}
