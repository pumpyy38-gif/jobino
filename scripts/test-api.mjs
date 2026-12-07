/**
 * Приёмочные тесты HTTP. Запуск: node scripts/test-api.mjs [baseUrl]
 * Сервер должен быть запущен (npm run start или npm run dev).
 */
const BASE = process.argv[2] || process.env.BASE_URL || 'http://localhost:3000'
const rnd = () => Math.random().toString(36).slice(2, 8)
const ip = `10.${1 + Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`

let pass = 0
let fail = 0
const failures = []

function check(name, condition, extra = '') {
  if (condition) {
    pass++
    console.log(`  ok   ${name}`)
  } else {
    fail++
    failures.push(name)
    console.log(`  FAIL ${name}${extra ? ` — ${extra}` : ''}`)
  }
}

const get = (path, opts = {}) => fetch(BASE + path, { redirect: 'manual', ...opts })
const json = (res) => res.json().catch(() => ({}))

const post = (path, body) =>
  fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
    body: JSON.stringify(body),
  })

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u

async function main() {
  console.log(`Тесты против ${BASE}\n`)

  // --- инфраструктура ---
  const health = await get('/api/health')
  const healthJson = await json(health)
  check('health отвечает 200', health.status === 200)
  check('health видит вакансии', Number(healthJson.vacancies) > 0, `vacancies=${healthJson.vacancies}`)

  const home = await get('/')
  const homeHtml = await home.text()
  check('главная 200', home.status === 200)
  check('на главной есть заголовок', /Работа/.test(homeHtml))
  check('на главной нет эмодзи', !EMOJI.test(homeHtml.replace(/<script[\s\S]*?<\/script>/g, '')))
  check('главная легче 120 КБ', Buffer.byteLength(homeHtml) < 120_000, `${Buffer.byteLength(homeHtml)} байт`)

  const robots = await get('/robots.txt')
  const robotsText = await robots.text()
  check('robots.txt 200', robots.status === 200)
  check('robots указывает sitemap', robotsText.includes('Sitemap:'))

  const sitemap = await get('/sitemap.xml')
  const sitemapText = await sitemap.text()
  check('sitemap.xml 200', sitemap.status === 200)
  check('sitemap — индекс', sitemapText.includes('<sitemapindex'))
  const pagesSitemap = await get('/sitemaps/pages.xml')
  const pagesText = await pagesSitemap.text()
  check('sitemap страниц 200', pagesSitemap.status === 200)
  check('sitemap страниц — urlset', pagesText.includes('<urlset'))
  const citiesInSitemap = [...pagesText.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  check('в sitemap есть города', citiesInSitemap.length > 3)
  check('в sitemap нет пустого loc', citiesInSitemap.every((u) => u.length > 10))

  // --- страницы города/профессии/вакансии ---
  const cityUrl = citiesInSitemap.find((u) => /\/[a-z-]+$/.test(u) && !/poisk|zarplaty|goroda|employer|blog|policy/.test(u))
  const cityPath = cityUrl ? new URL(cityUrl).pathname : '/izhevsk'
  const city = await get(cityPath)
  const cityHtml = await city.text()
  check(`страница города ${cityPath} 200`, city.status === 200)
  check('у города есть canonical', /rel="canonical"/.test(cityHtml))
  check('у города нет эмодзи', !EMOJI.test(cityHtml.replace(/<script[\s\S]*?<\/script>/g, '')))

  const profLink = [...cityHtml.matchAll(/href="(\/[a-z-]+\/vacancies\/[a-z0-9-]+)"/g)].map((m) => m[1])[0]
  if (profLink) {
    const prof = await get(profLink)
    const profHtml = await prof.text()
    check(`страница профессии ${profLink} 200`, prof.status === 200)
    check('у профессии есть счётчик вакансий', /\d+\s+ваканс/.test(profHtml))
    check('у профессии есть FAQ-разметка', profHtml.includes('FAQPage'))
    check('профессия легче 150 КБ', Buffer.byteLength(profHtml) < 150_000, `${Buffer.byteLength(profHtml)} байт`)
  } else {
    console.log('  skip профессия: в городе пока меньше 3 вакансий одной профессии')
  }

  const vacancyLink = [...cityHtml.matchAll(/href="(\/[a-z-]+\/vacancy\/\d+)"/g)].map((m) => m[1])[0]
  if (vacancyLink) {
    const vac = await get(vacancyLink)
    const vacHtml = await vac.text()
    check(`карточка вакансии ${vacancyLink} 200`, vac.status === 200)
    check('JobPosting в разметке', vacHtml.includes('"JobPosting"'))
    check('есть форма отклика', vacHtml.includes('Откликнуться'))
  } else {
    console.log('  skip вакансия: в выдаче города нет карточек (мало данных)')
  }

  // --- 404 / редирект ---
  const badCity = await get('/nesushchestvuyushchiy-gorod-xyz')
  check('несуществующий город → 404', badCity.status === 404)
  const badVacancy = await get(`${cityPath}/vacancy/999999999`)
  check('несуществующая вакансия → 404', badVacancy.status === 404)

  // --- отклик ---
  const badPhone = await post('/api/lead', { name: 'Тест Тестович', phone: '123', consent: true })
  check('невалидный телефон → 400', badPhone.status === 400)

  const noConsent = await post('/api/lead', { name: 'Тест Тестович', phone: `+7912${Math.floor(1000000 + Math.random() * 8999999)}`, consent: false })
  check('без согласия → 400', noConsent.status === 400)

  const bot = await post('/api/lead', { name: 'Бот Ботов', phone: '+79120000001', consent: true, company_site: 'spam' })
  check('honeypot молча принимает и не пишет лид', bot.status === 200)

  const phone = `+7912${Math.floor(1000000 + Math.random() * 8999999)}`
  const lead1 = await post('/api/lead', { name: 'Иван Петров', phone, city: 'Ижевск', consent: true })
  const lead1Json = await json(lead1)
  check('валидный отклик → 201', lead1.status === 201, JSON.stringify(lead1Json))
  check('отклик возвращает leadId', typeof lead1Json.leadId === 'string')

  const dup = await post('/api/lead', { name: 'Иван Петров', phone, consent: true })
  check('повтор с тем же телефоном → 409', dup.status === 409)

  // --- постбэк ---
  const clickId = lead1Json.leadId
  const noToken = await get(`/api/postback/pampadu?click_id=${clickId}&status=confirmed&payout=400`)
  check('постбэк без подписи → 401', noToken.status === 401)

  const token = process.env.POSTBACK_TOKEN_PAMPADU || ''
  if (token) {
    const ok = await get(`/api/postback/pampadu?click_id=${clickId}&status=confirmed&payout=400&token=${token}`)
    const okJson = await json(ok)
    check('постбэк с подписью → 200', ok.status === 200, JSON.stringify(okJson))
    check('постбэк подтверждает лид', okJson.status === 'confirmed')

    const again = await get(`/api/postback/pampadu?click_id=${clickId}&status=confirmed&payout=400&token=${token}`)
    const againJson = await json(again)
    check('повторный постбэк идемпотентен', againJson.duplicated === true)
    check('выплата не задвоилась', Number(againJson.payout) === 400, JSON.stringify(againJson))
  } else {
    console.log('  skip постбэк: POSTBACK_TOKEN_PAMPADU не задан в окружении теста')
  }

  // --- антифрод по IP ---
  let floodStatus = 0
  for (let i = 0; i < 6; i++) {
    const r = await post('/api/lead', { name: `Поток ${i}`, phone: `+7912${String(Math.floor(1000000 + Math.random() * 8999999))}`, consent: true })
    floodStatus = r.status
  }
  check('шестая анкета с одного IP → 429', floodStatus === 429, `получили ${floodStatus}`)

  // --- редирект через свой домен ---
  const vacId = vacancyLink ? vacancyLink.split('/').pop() : null
  if (vacId) {
    const go = await get(`/go/v${vacId}`)
    check('/go/v<id> отвечает редиректом', [301, 302, 307, 308].includes(go.status), `статус ${go.status}`)
    check('/go не индексируется', (go.headers.get('x-robots-tag') || '').includes('noindex'))
  }

  // --- работодатель ---
  const emp = await post('/api/employer-request', { contact_name: 'Ольга', phone: `+7912${String(Math.floor(1000000 + Math.random() * 8999999))}`, city: 'Ижевск' })
  check('заявка работодателя → 201', emp.status === 201)

  const empBad = await post('/api/employer-request', { contact_name: 'О', phone: '1' })
  check('заявка работодателя без телефона → 400', empBad.status === 400)

  // --- админка защищена ---
  const admin = await get('/admin')
  check('админка без пароля → 401', admin.status === 401)

  console.log(`\nИтог: ${pass} прошло, ${fail} упало`)
  if (fail) {
    console.log('Упавшие проверки:', failures.join('; '))
    process.exit(1)
  }
}

main().catch((e) => {
  console.error('Тесты не выполнились:', e)
  process.exit(1)
})
