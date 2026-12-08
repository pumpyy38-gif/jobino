"""Проставляет зарплаты в фид Pampadu.

Источники:
- offer — оффер прямо называет доход (Яндекс.Еда, Яндекс Смена);
- market — медиана по открытым вакансиям Роструда (data/salary-market.json),
  в описании появляется пометка, что это оценка по рынку.
"""
import json
from pathlib import Path

FEED = Path('data/pampadu-feed.json')

# oid: (from, to, period, источник)
SALARIES = {
    '2304': (None, 8500, 'day', 'offer'),
    '1570': (None, 3400, 'day', 'offer'),
    '2866': (44000, 73500, 'month', 'market'),
    '1124': (55000, 80000, 'month', 'market'),
    '2682': (33000, 50000, 'month', 'market'),
    '1891': (33000, 50000, 'month', 'market'),
    '1109': (52000, 74000, 'month', 'market'),
    '3011': (65000, 93000, 'month', 'market'),
    '1940': (44000, 73500, 'month', 'market'),
    '1279': (36000, 52000, 'month', 'market'),
    '2920': (32000, 35000, 'month', 'market'),
    '2501': (44000, 73500, 'month', 'market'),
    '2085': (53000, 60000, 'month', 'market'),
    '2465': (52000, 74000, 'month', 'market'),
    '1044': (31000, 40000, 'month', 'market'),
    '1534': (45000, 52000, 'month', 'market'),
    '2542': (35000, 45000, 'month', 'market'),
    '1034': (85000, 120000, 'month', 'market'),
    '1781': (48000, 68000, 'month', 'market'),
}

NOTE = ('_Зарплата — оценка по рынку: медиана по похожим вакансиям Роструда. '
        'Точную сумму называет работодатель на собеседовании._')


def main():
    feed = json.loads(FEED.read_text(encoding='utf-8'))
    for item in feed:
        data = SALARIES.get(item['oid'])
        if not data:
            continue
        s_from, s_to, period, source = data
        item['salary_from'] = s_from
        item['salary_to'] = s_to
        item['salary_period'] = period
        if source == 'market' and NOTE not in item['description']:
            item['description'] = item['description'].rstrip() + '\n\n' + NOTE
    FEED.write_text(json.dumps(feed, ensure_ascii=False, indent=1), encoding='utf-8')
    print('обновлено вакансий:', sum(1 for i in feed if i['oid'] in SALARIES))
    for i in feed:
        print(f"  {i['oid']:>5} {i['title'][:38]:<38} {i['salary_from'] or '—'}–{i['salary_to'] or '—'} /{i['salary_period']}")


if __name__ == '__main__':
    main()
