import { Breadcrumbs } from '@/components/Site'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Фото и лицензии',
  description: 'Источники и лицензии фотографий, использованных на сайте JOBINO.',
  path: '/credits',
})

const PHOTOS = [
  {
    file: 'work-warehouse.jpg',
    use: 'Склад и логистика',
    author: 'USDAgov',
    license: 'Public domain',
    source: 'https://commons.wikimedia.org/wiki/File:Harvest_(20130920-OC-LSC-0112).jpg',
  },
  {
    file: 'work-factory.jpg',
    use: 'Производство',
    author: 'Shixart1985',
    license: 'CC BY 2.0',
    source: 'https://commons.wikimedia.org/wiki/File:Worker_operates_machine_in_factory_to_process_material.jpg',
  },
  {
    file: 'work-shop.jpg',
    use: 'Торговля',
    author: 'Wolfmann',
    license: 'CC BY-SA 4.0',
    source:
      'https://commons.wikimedia.org/wiki/File:REMA_1000_Supermarket_interior_grocery_store_T%C3%B8nsberg,_Norway_2017-11-03_cashier_checkout_a.jpg',
  },
  {
    file: 'work-med.jpg',
    use: 'Медицина',
    author: 'Pittigrilli',
    license: 'CC BY-SA 4.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Patient_lying_in_bed_in_intensive_care_unit_of_hospital_with_apparatuses_and_hemodialysis_machine.jpg',
  },
  {
    file: 'work-build.jpg',
    use: 'Строительство',
    author: 'Grand Canyon NPS',
    license: 'CC BY 2.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Grand_Canyon_NP-_Demolition_of_Maswik_South_Lodging_Complex_1165_-_47990656061.jpg',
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
