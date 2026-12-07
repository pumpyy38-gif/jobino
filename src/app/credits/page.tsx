import { Breadcrumbs } from '@/components/Site'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Фото и лицензии',
  description: 'Источники и лицензии фотографий, использованных на сайте JOBINO.',
  path: '/credits',
})

const PHOTOS = [
  {
    file: 'work-warehouse-2.jpg',
    use: 'Склад и логистика',
    author: 'USDA / FNS',
    license: 'Public domain',
    source:
      'https://commons.wikimedia.org/wiki/File:The_Emergency_Food_Assistance_Program_(TEFAP)_(20250110-USDA-FNS-UNK-014).jpg',
  },
  {
    file: 'work-warehouse-3.jpg',
    use: 'Склад, база знаний',
    author: 'USDA / FNS',
    license: 'Public domain',
    source: 'https://commons.wikimedia.org/wiki/File:Pennsylvania_Food_Bank_(20241017-USDA-FNS-CDP-1070).jpg',
  },
  {
    file: 'work-courier-2.jpg',
    use: 'Доставка и курьеры',
    author: 'Wikimedia Commons',
    license: 'CC BY 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Bicycle_Courier_During_Winter_Storm.jpg',
  },
  {
    file: 'work-shop-2.jpg',
    use: 'Торговля',
    author: 'Wikimedia Commons',
    license: 'CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:A_cashier_cashing_out_the_customers_goods.jpg',
  },
  {
    file: 'work-med-2.jpg',
    use: 'Медицина',
    author: 'US Army / Fort Belvoir Community Hospital',
    license: 'Public domain',
    source:
      'https://commons.wikimedia.org/wiki/File:Fort_Belvoir_Community_Hospital_astounds_with_groundbreaking_technology_and_devotion_to_patient_care_120530-A-AJ780-011.jpg',
  },
  {
    file: 'work-truck-2.jpg',
    use: 'Водители и перевозки',
    author: 'Wikimedia Commons',
    license: 'CC BY 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:2026_Chalmers_Cort%C3%A8ge_39.jpg',
  },
  {
    file: 'work-build-2.jpg',
    use: 'Строительство',
    author: 'Fons Heijnsbroek',
    license: 'CC0',
    source:
      'https://commons.wikimedia.org/wiki/File:Construction_workers_are_watching_and_controlling_the_sheet_piling_in_the_old_quay_of_the_canal_street_Nieuwe_Herengracht_in_Amsterdam_downtown._The_quay_has_to_be_renovated_completely;_free_photo_Amsterdam,_Fons_Heijnsbroek_July_2022.tif',
  },
]

export default function CreditsPage() {
  return (
    <div className="container" style={{ maxWidth: 880 }}>
      <Breadcrumbs items={[{ label: 'Фото и лицензии' }]} />
      <h1>Фото и лицензии</h1>
      <p className="sub muted" style={{ marginBottom: 18 }}>
        Фотографии на главной странице взяты из Wikimedia Commons и используются по свободным лицензиям. Ниже —
        авторы, лицензии и ссылки на исходные файлы.
      </p>

      <div className="prose">
        <table className="legal-table">
          <tbody>
            <tr>
              <th>Файл</th>
              <th>Раздел</th>
              <th>Автор</th>
              <th>Лицензия</th>
            </tr>
            {PHOTOS.map((p) => (
              <tr key={p.file}>
                <td>
                  <a href={p.source} rel="nofollow noopener" target="_blank">
                    {p.file}
                  </a>
                </td>
                <td>{p.use}</td>
                <td>{p.author}</td>
                <td>{p.license}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p>
          Лицензии CC BY и CC BY-SA разрешают коммерческое использование при указании автора и лицензии — эти
          сведения опубликованы на этой странице. Изображения в файлах не изменялись, кроме кадрирования и
          уменьшения размера.
        </p>
      </div>
    </div>
  )
}
