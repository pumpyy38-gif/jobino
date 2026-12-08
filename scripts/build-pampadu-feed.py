"""Сборка фида JOBINO из данных кабинета Pampadu (data/pampadu-raw.json).

Запуск: python scripts/build-pampadu-feed.py
Результат: data/pampadu-feed.json — его читает scripts/import-pampadu.ts
"""
import json
from pathlib import Path

from pd_clean import clean, salary

RAW = Path('data/pampadu-raw.json')
DESC = Path('data/pampadu-desc.json')
OUT = Path('data/pampadu-feed.json')

META = {
    '2304': ('Курьер по доставке заказов', 'Яндекс.Еда', 'yandeks-eda', 'kurier', 'rossiya'),
    '2866': ('Кладовщик на склад', 'Яндекс.Лавка', 'yandeks-lavka', 'kladovshchik', 'rossiya'),
    '1124': ('Продавец-консультант в магазин у дома', 'Заряд от Магнита', 'zaryad-ot-magnita', 'prodavec', 'moskva'),
    '2682': ('Пеший курьер интернет-заказов', 'Купер', 'kuper', 'kurier', 'rossiya'),
    '1570': ('Исполнитель заданий — Яндекс Смена', 'Яндекс Смена', 'yandeks-smena', 'raznoe', 'rossiya'),
    '1891': ('Курьер-партнёр по доставке', 'Достависта', 'dostavista', 'kurier', 'rossiya'),
    '1109': ('Работа в Т-Банке — массовый набор', 'Т-Банк', 't-bank', 'raznoe', 'rossiya'),
    '3011': ('Кладовщик / сборщик заказов', 'Сберлогистика', 'sberlogistika', 'kladovshchik', 'rossiya'),
    '1940': ('Кладовщик на вахту', 'Яндекс.Маркет', 'yandeks-market', 'kladovshchik', 'rossiya'),
    '1279': ('Мастер по установке дверей и сборке кухонь', 'Сервис «Руки»', 'ruki', 'slesar', 'moskva'),
    '2920': ('Преподаватель вводных уроков онлайн', 'Тетрика', 'tetrika', 'repetitor', 'rossiya'),
    '2501': ('Курьер и оператор склада', 'OZON', 'ozon', 'kladovshchik', 'rossiya'),
    '2085': ('Повар-кассир', 'Burger King', 'burger-king', 'povar', 'rossiya'),
    '2465': ('Выездной представитель банка', 'Efin', 'efin', 'meneger', 'rossiya'),
    '1044': ('Репетитор онлайн: русский, математика, физика, английский', 'Тетрика', 'tetrika', 'repetitor', 'rossiya'),
    '1534': ('Оператор call-центра', 'МТС', 'mts', 'operator-call', 'rossiya'),
    '2542': ('Страховой агент', 'Пампаду', 'pampadu', 'meneger', 'rossiya'),
    '1034': ('Affiliate-менеджер', 'Пампаду', 'pampadu', 'meneger', 'rossiya'),
    '1781': ('Кредитный и ипотечный брокер', 'Пампаду', 'pampadu', 'meneger', 'rossiya'),
}

REMOTE = {'2920', '1044', '1034'}


def main():
    raw = json.loads(RAW.read_text(encoding='utf-8'))
    descs = json.loads(DESC.read_text(encoding='utf-8')) if DESC.exists() else {}
    by_id = {item['id']: item for item in raw.values() if item.get('id')}

    feed, skipped = [], []
    for oid, (title, company, slug, prof, city) in META.items():
        item = by_id.get(oid)
        if not item:
            skipped.append((oid, title, 'нет в собранных данных'))
            continue
        if not item.get('link'):
            skipped.append((oid, title, 'оффер не подключён — нет ссылки'))
            continue
        desc = descs.get(oid) or clean(item.get('desc') or '')
        if len(desc) < 80:
            skipped.append((oid, title, f'мало текста после чистки ({len(desc)})'))
            continue
        s_from, s_to, period = salary(item.get('desc') or '')
        feed.append({
            'oid': oid,
            'title': title,
            'company': company,
            'company_slug': slug,
            'profession': prof,
            'city': city,
            'schedule': 'Удалённая работа' if oid in REMOTE else 'Сменный график',
            'salary_from': s_from,
            'salary_to': s_to,
            'salary_period': period,
            'description': desc,
            'logo': item.get('logo'),
            'url': item['link'],
        })

    OUT.write_text(json.dumps(feed, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'В фиде: {len(feed)}')
    for f in feed:
        sal = f"зп {f['salary_to']}" if f['salary_to'] else 'без зп'
        print(f"  {f['oid']:>5} | {f['title'][:44]:<44} | {len(f['description']):>4} | {f['city']:<8} | {sal}")
    if skipped:
        print('\nПропущены:')
        for s in skipped:
            print('  ', s)


if __name__ == '__main__':
    main()
