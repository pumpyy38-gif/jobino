/**
 * Мгновенное уведомление поисковиков об изменениях (IndexNow: Яндекс + Bing).
 *
 * Запуск: node scripts/indexnow.mjs [url ...]
 * Без аргументов берёт адреса из карты сайта и отправляет всё разом.
 */
import { readFileSync } from 'node:fs'

const HOST = 'jobino.ru'
const KEY = readFileSync(new URL('../data/indexnow-key.txt', import.meta.url), 'utf8').trim()
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`
const ENDPOINTS = ['https://yandex.com/indexnow', 'https://api.indexnow.org/indexnow']

async function collectUrls() {
  const urls = []
  const idx = await fetch(`https://${HOST}/sitemap.xml`).then((r) => r.text())
  const maps = [...idx.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
  for (const map of maps) {
    const xml = await fetch(map).then((r) => r.text()).catch(() => '')
    for (const m of xml.matchAll(/<loc>(.*?)<\/loc>/g)) urls.push(m[1])
  }
  return [...new Set(urls)]
}

const args = process.argv.slice(2)
const urlList = args.length ? args : await collectUrls()
console.log('Адресов к отправке:', urlList.length)

for (const endpoint of ENDPOINTS) {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList }),
    })
    console.log(endpoint, '->', res.status, res.statusText)
  } catch (e) {
    console.log(endpoint, '-> ошибка:', e.message)
  }
}
