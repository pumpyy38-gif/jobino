import { permanentRedirect } from 'next/navigation'

/** Статистика по профессии убрана — ведём на вакансии этой профессии в городе. */
export default async function SalaryProfRedirect({ params }: { params: Promise<{ city: string; prof: string }> }) {
  const { city, prof } = await params
  permanentRedirect(`/${city}/vacancies/${prof}`)
}
