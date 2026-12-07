/**
 * Реквизиты оператора персональных данных (152-ФЗ).
 * Заполняются переменными окружения, чтобы не хардкодить данные владельца в коде.
 */
export const OPERATOR = {
  name: process.env.OPERATOR_NAME || 'Владелец сайта JOBINO',
  status: process.env.OPERATOR_STATUS || '',
  inn: process.env.OPERATOR_INN || '',
  ogrnip: process.env.OPERATOR_OGRNIP || '',
  address: process.env.OPERATOR_ADDRESS || '',
  region: process.env.OPERATOR_REGION || '',
  email: process.env.OPERATOR_EMAIL || 'support@jobino.ru',
  phone: process.env.OPERATOR_PHONE || '',
  site: 'jobino.ru',
  siteUrl: process.env.SITE_URL || 'https://jobino.ru',
}

export const POLICY_DATE = process.env.POLICY_DATE || '7 декабря 2026 года'

/** Хватает ли реквизитов, чтобы политика была юридически корректной. */
export function operatorIsComplete(): boolean {
  return Boolean(OPERATOR.inn && OPERATOR.address && OPERATOR.email && OPERATOR.name !== 'Владелец сайта JOBINO')
}

export const OPERATOR_ROWS = (): { label: string; value: string }[] =>
  [
    { label: 'Оператор', value: OPERATOR.name },
    { label: 'Статус', value: OPERATOR.status },
    { label: 'ИНН', value: OPERATOR.inn },
    { label: 'ОГРНИП', value: OPERATOR.ogrnip },
    { label: 'Адрес для обращений', value: OPERATOR.address },
    { label: 'Электронная почта', value: OPERATOR.email },
    { label: 'Телефон', value: OPERATOR.phone },
  ].filter((r) => r.value)
