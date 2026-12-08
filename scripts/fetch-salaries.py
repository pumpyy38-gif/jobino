"""Медианные зарплаты по профессиям из открытых данных Роструда (trudvsem).

Пишет data/salary-market.json: { запрос: {n, p25, med, p75} }.
Запуск: python scripts/fetch-salaries.py
"""
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

OUT = Path('data/salary-market.json')

QUERIES = [
    'курьер', 'кладовщик', 'продавец-консультант', 'комплектовщик',
    'сборщик мебели', 'преподаватель', 'повар-кассир', 'представитель банка',
    'репетитор', 'оператор call-центра', 'страховой агент', 'специалист банка',
    'кредитный брокер',
]


def fetch(text, limit=100, offset=0):
    url = ('http://opendata.trudvsem.ru/api/v1/vacancies?text=' + urllib.parse.quote(text)
           + f'&limit={limit}&offset={offset}')
    req = urllib.request.Request(url, headers={'User-Agent': 'jobino/1.0'})
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.load(r)


def main():
    result = {}
    for q in QUERIES:
        vals = []
        try:
            data = fetch(q)
        except Exception as e:
            print(q, 'ошибка запроса:', str(e)[:60])
            continue
        items = data.get('results', {}).get('vacancies', []) or []
        key = q.split()[0].lower()[:6]
        for it in items:
            v = it.get('vacancy', {})
            name = (v.get('job-name') or '').lower()
            if 'call' in q and 'оператор' in q:
                if 'оператор' not in name:
                    continue
            elif key not in name:
                continue
            lo, hi = v.get('salary_min'), v.get('salary_max')
            if lo and hi:
                mid = (lo + hi) // 2
            elif lo:
                mid = lo
            elif hi:
                mid = hi
            else:
                continue
            if 10000 <= mid <= 500000:
                vals.append(mid)
        vals.sort()
        if len(vals) < 5:
            print(f'{q:<24} мало данных ({len(vals)})')
            continue
        stat = {
            'n': len(vals),
            'p25': vals[len(vals) // 4],
            'med': vals[len(vals) // 2],
            'p75': vals[3 * len(vals) // 4],
        }
        result[q] = stat
        print(f"{q:<24} n={stat['n']:<3} p25={stat['p25']:<7} med={stat['med']:<7} p75={stat['p75']}")
        time.sleep(0.6)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding='utf-8')
    print('сохранено:', OUT)


if __name__ == '__main__':
    main()
