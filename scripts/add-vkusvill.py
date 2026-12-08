"""Добавляет вакансии ВкусВилл (Leads.su, оффер 10818) в data/leads-feed.json."""
import json
import pathlib
import subprocess

from PIL import Image

FEED = pathlib.Path('data/leads-feed.json')
OUT = pathlib.Path('public/images/offers')

NEW = [
    {
        "oid": "10818-prodavec",
        "title": "Продавец-консультант",
        "company": "ВкусВилл",
        "company_slug": "vkusvill",
        "profession": "prodavec",
        "city": "moskva",
        "schedule": "Сменный график",
        "salary_from": 70000,
        "salary_to": 100000,
        "salary_period": "month",
        "description": "ВкусВилл приглашает продавцов-консультантов в магазины Москвы и области.\n\n"
                       "**Что предлагают**\n"
                       "- доход 70 000 – 100 000 ₽ в месяц\n"
                       "- удобный график, смены подбираются\n"
                       "- компенсация медицинской книжки и обедов\n"
                       "- страхование от несчастных случаев\n"
                       "- компенсация медицины и фитнеса 50%\n"
                       "- фирменная спецодежда, скидки на продукцию\n"
                       "- вознаграждение за привлечение друга — до 20 000 ₽\n"
                       "- карьерный рост внутри сети и никаких штрафов\n\n"
                       "**Что нужно делать**\n"
                       "- работать в торговом зале: выкладка, помощь покупателям\n"
                       "- консультировать по ассортименту и составу продуктов\n"
                       "- следить за порядком и сроками годности",
        "logo": "https://logo.s3lds.ru/offers/10818/logo/",
        "url": "https://pxl.leads.su/aff_c?offer_id=10818&aff_id=204376&pltfm_id=1300316&erid=2W5zFFvFgdW",
    },
    {
        "oid": "10818-povar",
        "title": "Повар / пекарь / бариста",
        "company": "ВкусВилл",
        "company_slug": "vkusvill",
        "profession": "povar",
        "city": "moskva",
        "schedule": "Сменный график",
        "salary_from": 50000,
        "salary_to": 90000,
        "salary_period": "month",
        "description": "ВкусВилл набирает сотрудников на кухни и в кофейни: повар, пекарь, бариста. "
                       "Москва и область.\n\n"
                       "**Сколько платят**\n"
                       "- повар — 60 000 – 90 000 ₽\n"
                       "- пекарь — до 85 000 ₽\n"
                       "- бариста — от 50 000 ₽\n"
                       "- работа для студентов — от 65 000 ₽ (от 4 часов в день)\n\n"
                       "**Что предлагают**\n"
                       "- удобный график и смены\n"
                       "- компенсация медицинской книжки и обедов\n"
                       "- страхование от несчастных случаев\n"
                       "- компенсация медицины и фитнеса 50%\n"
                       "- скидки на продукцию и вознаграждение за друга до 20 000 ₽\n"
                       "- карьерный рост внутри сети\n\n"
                       "Опыт не обязателен — обучают на месте.",
        "logo": "https://logo.s3lds.ru/offers/10818/logo/",
        "url": "https://pxl.leads.su/aff_c?offer_id=10818&aff_id=204376&pltfm_id=1300316&mode=view&url_id=2080&erid=2W5zFG59cKa",
    },
]


def main():
    feed = json.loads(FEED.read_text(encoding='utf-8'))
    have = {item['oid'] for item in feed}
    for item in NEW:
        if item['oid'] in have:
            continue
        tmp = OUT / 'vkusvill.src'
        r = subprocess.run(['curl', '-sL', '-o', str(tmp), '-w', '%{http_code}', '-A', 'Mozilla/5.0', item['logo']],
                           capture_output=True, text=True)
        if r.stdout.strip() == '200':
            try:
                im = Image.open(tmp).convert('RGBA')
                w, h = im.size
                side = min(w, h)
                im = im.crop(((w - side) // 2, (h - side) // 2, (w - side) // 2 + side, (h - side) // 2 + side))
                im = im.resize((320, 320), Image.LANCZOS)
                dst = OUT / 'leads-vkusvill.webp'
                im.save(dst, 'WEBP', quality=88, method=6)
                item['logo_local'] = '/images/offers/leads-vkusvill.webp'
                print('логотип сохранён', dst.stat().st_size // 1024, 'КБ')
            except Exception as e:
                print('логотип не обработан:', e)
            finally:
                tmp.unlink(missing_ok=True)
        feed.append(item)
    FEED.write_text(json.dumps(feed, ensure_ascii=False, indent=2), encoding='utf-8')
    print('в фиде:', len(feed))


if __name__ == '__main__':
    main()
