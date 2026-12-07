/** Текстовые утилиты: транслитерация, склонения, форматирование. */

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '',
  э: 'e', ю: 'yu', я: 'ya',
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[ъь]/g, '')
    .split('')
    .map((c) => TRANSLIT[c] ?? c)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
}

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"„“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 5 вакансий / 1 вакансия / 2 вакансии */
export function plural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (last > 1 && last < 5) return forms[1]
  if (last === 1) return forms[0]
  return forms[2]
}

export function fmtMoney(n: number | null | undefined): string {
  if (!n || n <= 0) return '—'
  return new Intl.NumberFormat('ru-RU').format(Math.round(n))
}

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return ''
  const date = typeof d === 'string' ? new Date(d) : d
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`
}

export function monthLabel(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d
  return `${MONTHS_SHORT[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`
}

export function timeAgo(d: Date | string | null | undefined): string {
  if (!d) return ''
  const date = typeof d === 'string' ? new Date(d) : d
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000)
  if (days <= 0) {
    const hh = String(date.getHours()).padStart(2, '0')
    const mm = String(date.getMinutes()).padStart(2, '0')
    return `сегодня, ${hh}:${mm}`
  }
  if (days === 1) return 'вчера'
  if (days < 7) return `${days} ${plural(days, ['день', 'дня', 'дней'])} назад`
  if (days < 30) {
    const w = Math.floor(days / 7)
    return `${w} ${plural(w, ['неделю', 'недели', 'недель'])} назад`
  }
  return fmtDateYear(date)
}

/** «12 мая» в текущем году, «12 мая 2025» в прошлых. */
export function fmtDateYear(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d
  const base = `${date.getDate()} ${MONTHS[date.getMonth()]}`
  return date.getFullYear() === new Date().getFullYear() ? base : `${base} ${date.getFullYear()}`
}

/** Первая буква заглавная — для названий из фидов, где встречается «продавец». */
export function capFirst(s: string): string {
  if (!s) return s
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function truncate(s: string, max: number): string {
  if (s.length <= max) return s
  const cut = s.slice(0, max)
  const sp = cut.lastIndexOf(' ')
  return `${cut.slice(0, sp > 40 ? sp : max).replace(/[.,;:\-–—\s]+$/, '')}…`
}

/** Убирает HTML и лишние пробелы из текста вакансии. */
export function plainText(s: string | null | undefined): string {
  if (typeof s !== 'string') return ''
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&laquo;|&raquo;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}
