import { fmtMoney } from './text'

export const TAGS: Record<string, string> = {
  vahta: 'Вахта',
  podrabotka: 'Подработка',
  'bez-opyta': 'Без опыта',
  's-prozhivaniem': 'С проживанием',
  udalyonka: 'Удалённо',
  'ezhednevnaya-oplata': 'Ежедневная оплата',
  pochasovaya: 'Почасовая',
}

/** Порядок чипов-фильтров на страницах выдачи. */
export const FILTER_TAGS = ['vahta', 'podrabotka', 'bez-opyta', 's-prozhivaniem', 'udalyonka', 'ezhednevnaya-oplata']

/** Как тег звучит в заголовке: «Работа вахтой в Ижевске». */
export const TAG_HEADLINE: Record<string, string> = {
  vahta: 'вахтой',
  podrabotka: 'подработкой',
  'bez-opyta': 'без опыта',
  's-prozhivaniem': 'с проживанием',
  udalyonka: 'удалённо',
  'ezhednevnaya-oplata': 'с ежедневной оплатой',
  pochasovaya: 'с почасовой оплатой',
}

export function tagHref(basePath: string, tag?: string | null) {
  return tag ? `${basePath}/${tag}` : basePath
}


const PERIOD: Record<string, string> = {
  month: 'в месяц',
  day: 'в день',
  hour: 'в час',
  shift: 'за смену',
}

export interface SalaryLike {
  salary_from: number | null
  salary_to: number | null
  salary_period?: string
}

/** «60 000 – 90 000 ₽» + период. Зарплата никогда не «до 300 000» из одной вакансии. */
export function salaryLabel(v: SalaryLike): { main: string; period: string } {
  const from = Number(v.salary_from) || 0
  const to = Number(v.salary_to) || 0
  const period = PERIOD[v.salary_period || 'month'] || PERIOD.month
  if (from && to && from !== to) return { main: `${fmtMoney(from)} – ${fmtMoney(to)} ₽`, period }
  if (from && to) return { main: `${fmtMoney(from)} ₽`, period }
  if (from) return { main: `от ${fmtMoney(from)} ₽`, period }
  if (to) return { main: `до ${fmtMoney(to)} ₽`, period }
  return { main: 'Оплата по договорённости', period: '' }
}

/** Месячный эквивалент для сортировок и медиан. */
export function monthlySalary(v: SalaryLike): number | null {
  const from = Number(v.salary_from) || 0
  const to = Number(v.salary_to) || 0
  const base = from && to ? (from + to) / 2 : to || from
  if (!base) return null
  const k =
    v.salary_period === 'hour' ? 164 : v.salary_period === 'shift' ? 21 : v.salary_period === 'day' ? 21 : 1
  return Math.round(base * k)
}

const LOGO_COLORS = ['#2f5fd0', '#0f766e', '#9a5b13', '#5b3fa8', '#a13a4f', '#1d6fa5', '#4d6b1f', '#7b4bb5']

/** Монограмма компании: буква + стабильный цвет по названию. */
const LEGAL_FORM = /^(ООО|ОАО|ЗАО|ПАО|АО|ИП|МУП|ГУП|ФГУП|НКО|АНО|ОО|ТД|ТК)\s+/i

export function monogram(name: string | null | undefined): { letter: string; color: string } {
  // «ООО "FixPrice"» → «FixPrice», чтобы в кружке была буква бренда, а не «О»
  const clean = (name || '?')
    .replace(LEGAL_FORM, '')
    .replace(/[«»"']/g, '')
    .trim() || '?'
  const letter = clean.slice(0, 1).toUpperCase()
  // одинаковый цвет для одного бренда: «Яндекс.Еда» и «Яндекс.Лавка» → «Яндекс»
  const brand = clean.split(/[.\s«»"-]/).filter(Boolean)[0] || clean
  let sum = 0
  for (let i = 0; i < brand.length; i++) sum = (sum + brand.charCodeAt(i)) % 9973
  return { letter, color: LOGO_COLORS[sum % LOGO_COLORS.length] }
}
