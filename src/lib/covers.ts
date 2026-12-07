/**
 * Обложки статей: фото подбирается по теме (slug), чтобы картинка совпадала
 * с заголовком. Источники и лицензии — на /credits.
 */
const COVERS = [
  '/images/work-warehouse-2.jpg',
  '/images/work-shop-2.jpg',
  '/images/work-med-2.jpg',
  '/images/work-build-2.jpg',
  '/images/work-courier-2.jpg',
]

const BY_TOPIC: [string, string][] = [
  ['medsestr', '/images/work-med-2.jpg'],
  ['medknizhka', '/images/work-med-2.jpg'],
  ['sklad', '/images/work-warehouse-2.jpg'],
  ['sobesedovanie', '/images/work-warehouse-2.jpg'],
  ['voditel', '/images/work-truck-2.jpg'],
  ['vahta', '/images/work-warehouse-3.jpg'],
  ['zarplat', '/images/work-warehouse-2.jpg'],
  ['kurer', '/images/work-courier-2.jpg'],
  ['podrabotka', '/images/work-courier-2.jpg'],
  ['ryadom', '/images/work-shop-2.jpg'],
]

export function coverFor(slug: string, idx = 0): string {
  for (const [key, img] of BY_TOPIC) if (slug.includes(key)) return img
  return COVERS[idx % COVERS.length]
}
