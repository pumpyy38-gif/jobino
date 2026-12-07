/**
 * Новогоднее оформление логотипа: шапка Деда Мороза на последней букве «O».
 * Показывается только в декабре и первой половине января — чтобы в марте
 * на сайте не висела ёлка.
 */
export function isNewYearSeason(now = new Date()): boolean {
  const m = now.getMonth()
  const d = now.getDate()
  return m === 11 || (m === 0 && d <= 20)
}

export function NewYearHat() {
  if (!isNewYearSeason()) return null
  return (
    <svg
      className="logo-hat"
      viewBox="0 0 72 62"
      aria-hidden="true"
      focusable="false"
    >
      {/* помпон */}
      <circle cx="63" cy="14" r="8.5" fill="#fff" />
      <circle cx="63" cy="14" r="8.5" fill="none" stroke="#dfe6f2" strokeWidth="1.4" />
      {/* конус шапки */}
      <path
        d="M8 44c2-14 10-27 24-33 9-4 19-4 25 2 4 4 5 9 3 13-3 6-10 8-16 9-11 2-22 4-30 12z"
        fill="#d6223c"
      />
      <path
        d="M8 44c2-14 10-27 24-33 5-2 10-3 15-3-9 4-16 11-20 19-3 6-4 11-3 16-6 1-12 2-16 1z"
        fill="#e5354f"
      />
      {/* меховая опушка */}
      <path
        d="M4 42c-2 0-3 2-2 4 1 3 5 5 10 5h30c4 0 7-2 7-5s-3-5-7-5H12c-3 0-5 0-8 1z"
        fill="#fff"
      />
      <path
        d="M6 44c8 2 20 3 30 3 6 0 11 0 13-2-1 3-4 5-7 5H12c-4 0-6-2-6-6z"
        fill="#eef2f9"
      />
      {/* тень по низу опушки */}
      <path d="M4 49h41c3 0 6-1 7-3-1 3-4 5-7 5H12c-4 0-7-1-8-2z" fill="#d8e0ee" opacity="0.85" />
    </svg>
  )
}
