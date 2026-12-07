import { fmtMoney, plural } from './text'

interface ProfRow { name: string; cnt: number; median?: number | null }

/** Абзац для страницы города: только факты из данных, без «воды». */
export function cityIntro(city: { name: string; prepositional: string; region: string | null }, totals: { total: number; companies: number }, profs: ProfRow[]): string[] {
  const top = profs.slice(0, 5)
  const withMedian = top.filter((p) => p.median)
  const parts: string[] = []

  parts.push(
    `Сейчас в ${city.prepositional} ${totals.total} ${plural(totals.total, ['активная вакансия', 'активные вакансии', 'активных вакансий'])} от ${totals.companies} ${plural(totals.companies, ['компании', 'компаний', 'компаний'])}.`,
  )

  if (top.length) {
    parts.push(
      `Чаще всего ищут ${top.slice(0, 3).map((p) => toInstrumental(p.name)).join(', ')}${top.length > 3 ? ` и ${toInstrumental(top[3].name)}` : ''}.`,
    )
  }

  if (withMedian.length) {
    const max = withMedian.reduce((a, b) => (Number(a.median) >= Number(b.median) ? a : b))
    const min = withMedian.reduce((a, b) => (Number(a.median) <= Number(b.median) ? a : b))
    parts.push(
      `По вакансиям с указанной зарплатой медиана выше всего у профессии «${max.name}» — ${fmtMoney(max.median)} ₽ в месяц, ниже всего у профессии «${min.name}» — ${fmtMoney(min.median)} ₽.`,
    )
  }

  parts.push(
    `Вакансии обновляются автоматически из открытых источников и от работодателей${city.region ? ` ${city.region}` : ''}. Отклик занимает минуту: имя, телефон и согласие — работодатель перезвонит сам.`,
  )

  return parts
}

export function professionIntro(
  city: { prepositional: string },
  prof: { name: string; instrumental: string },
  total: number,
  median: number | null,
): string[] {
  const parts: string[] = []
  parts.push(
    `В ${city.prepositional} ${total} ${plural(total, ['вакансия', 'вакансии', 'вакансий'])} ${prof.instrumental}: полная занятость, смены, вахта и подработка.`,
  )
  if (median) {
    parts.push(
      `Медианная зарплата — ${fmtMoney(median)} ₽ в месяц по вакансиям, где работодатель указал сумму. Это половина предложений выше, половина ниже: ориентируйтесь на диапазон, а не на максимальную цифру в объявлении.`,
    )
  } else {
    parts.push(
      `Зарплату указывают не все работодатели. Если суммы нет в карточке — уточняйте её на первом звонке, до собеседования.`,
    )
  }
  parts.push(
    `Ниже — актуальные предложения с фильтрами по графику и опыту. Отклик бесплатный, резюме не нужно.`,
  )
  return parts
}

const INSTRUMENTAL: Record<string, string> = {
  'Курьер': 'курьером',
}

/** «Курьер» → «курьером» для простых названий; в остальных случаях — «на позиции ...». */
export function toInstrumental(name: string): string {
  if (INSTRUMENTAL[name]) return INSTRUMENTAL[name]
  const lower = name.toLowerCase()
  if (/[аеиоуыэюя]$/.test(lower)) return `на позиции «${name}»`
  if (/й$/.test(lower)) return `${lower.slice(0, -1)}ем`
  if (/ь$/.test(lower)) return `${lower.slice(0, -1)}ем`
  return `${lower}ом`
}
