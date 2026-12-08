"""Нормализация логотипов вакансий: обрезаем поля и вписываем в квадрат.

Проблема: картинки из кабинетов приходят широкими полосами внутри квадратного
холста, поэтому в плитке 56×56 логотип выглядел тонкой полоской. Скрипт
срезает прозрачные поля, у непрозрачных (белый фон) делает белый прозрачным
и вписывает логотип в квадрат с отступом 10%.
"""
from pathlib import Path

from PIL import Image

DIR = Path('public/images/offers')
CANVAS = 320
PAD = 0.10  # отступ от края холста


def flatten_white(im: Image.Image) -> Image.Image:
    """Белый (и почти белый) фон делаем прозрачным."""
    im = im.convert('RGBA')
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a > 0 and r >= 243 and g >= 243 and b >= 243:
                px[x, y] = (255, 255, 255, 0)
    return im


def normalize(path: Path) -> None:
    im = Image.open(path)
    if im.mode != 'RGBA':
        im = im.convert('RGBA')
        if im.getchannel('A').getextrema() == (255, 255):
            im = flatten_white(im)
    alpha = im.getchannel('A')
    if alpha.getextrema() == (255, 255):
        im = flatten_white(im)
        alpha = im.getchannel('A')

    bbox = alpha.getbbox()
    if not bbox:
        print(path.name, 'пустая картинка, пропуск')
        return
    im = im.crop(bbox)

    inner = int(CANVAS * (1 - PAD * 2))
    w, h = im.size
    scale = min(inner / w, inner / h)
    im = im.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.LANCZOS)

    canvas = Image.new('RGBA', (CANVAS, CANVAS), (255, 255, 255, 0))
    canvas.paste(im, ((CANVAS - im.width) // 2, (CANVAS - im.height) // 2), im)
    canvas.save(path, 'WEBP', quality=92, method=6)
    print(f'{path.name}: {bbox} -> {im.size}')


def main():
    for f in sorted(DIR.glob('*.webp')):
        normalize(f)


if __name__ == '__main__':
    main()
