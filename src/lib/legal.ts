/**
 * Реквизиты оператора персональных данных (152-ФЗ).
 * Важно: читаем через скобки `process.env['KEY']` — при сборке Next подставляет
 * значения в `process.env.KEY`, и переменные, которых не было на билде, остаются пустыми.
 */
const env = (key: string, fallback = ''): string => {
  const v = process.env[key]
  return v && v.trim() ? v : fallback
}

export interface Operator {
  name: string
  status: string
  inn: string
  ogrnip: string
  address: string
  email: string
  phone: string
  site: string
}

export function getOperator(): Operator {
  return {
    name: env('OPERATOR_NAME', 'Владелец сайта JOBINO'),
    status: env('OPERATOR_STATUS'),
    inn: env('OPERATOR_INN'),
    ogrnip: env('OPERATOR_OGRNIP'),
    address: env('OPERATOR_ADDRESS'),
    email: env('OPERATOR_EMAIL', 'support@jobino.ru'),
    phone: env('OPERATOR_PHONE'),
    site: 'jobino.ru',
  }
}

export function getPolicyDate(): string {
  return env('POLICY_DATE', '7 декабря 2026 года')
}

export function operatorRows(): { label: string; value: string }[] {
  const o = getOperator()
  return [
    { label: 'Оператор', value: o.name },
    { label: 'Статус', value: o.status },
    { label: 'ИНН', value: o.inn },
    { label: 'ОГРНИП', value: o.ogrnip },
    { label: 'Адрес для обращений', value: o.address },
    { label: 'Электронная почта', value: o.email },
    { label: 'Телефон', value: o.phone },
  ].filter((r) => r.value)
}
