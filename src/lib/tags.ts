/**
 * Теги условий из текста вакансии. Эвристики, но узкие: лучше не поставить тег,
 * чем поставить «Подработка» директору магазина с полным днём.
 */
export function buildTags(title: string, text: string, period: string, schedule?: string | null): string[] {
  const t = `${title} ${text}`.toLowerCase().replace(/ё/g, 'е')
  const sched = (schedule || '').toLowerCase()
  const fullTime = /полн(ый|ая) (рабочий день|занятост|смена)/.test(sched)
  const tags: string[] = []

  if (/вахт/.test(t)) tags.push('vahta')

  // Подработка: явное упоминание подработки/совместительства ИЛИ частичная занятость,
  // но не когда график прямо заявлен как полный день.
  const sideJob = /подработ|по совместительств/.test(t)
  const partTime = /неполн(ая|ый|ое) (занятост|день|рабоч)|частичн(ая|ый|ое) (занятост|день)/.test(t)
  if (sideJob || (partTime && !fullTime)) tags.push('podrabotka')
  if (/без опыта|опыт не требуется|не требуется опыт|обучение с нуля|обучим/.test(t)) tags.push('bez-opyta')
  if (/проживан|общежит|жиль|койко-место/.test(t)) tags.push('s-prozhivaniem')
  if (/удален(но|ная|ную|ный)|дистанционн|работа на дому/.test(t)) tags.push('udalyonka')
  if (/ежедневн(ая|ую) оплат|оплата каждый день|выплата каждый день/.test(t)) tags.push('ezhednevnaya-oplata')
  if (period === 'hour') tags.push('pochasovaya')

  return [...new Set(tags)]
}
