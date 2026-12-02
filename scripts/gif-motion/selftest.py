#!/usr/bin/env python3
"""Самопроверка run.py: плавный GIF проходит, три вида дёрганых GIF ловятся.

Имена файлов случайные, чтобы проверку нельзя было обмануть особым случаем по имени.
Запуск: python3 selftest.py [путь_к_run.py]   (по умолчанию run.py рядом).
"""
import math
import secrets
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent


def frame(x, y):
    im = Image.new('RGBA', (96, 96), (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse((x - 12, y - 12, x + 12, y + 12), fill=(230, 120, 40, 255))
    return im


def nudge(im):
    # почти тот же кадр (один пиксель другой) — PIL не склеит его с предыдущим
    im = im.copy()
    im.putpixel((2, 2), (255, 255, 255, 255))
    return im


def circle(n=16):
    return [frame(48 + 22 * math.cos(2 * math.pi * i / n), 48 + 22 * math.sin(2 * math.pi * i / n)) for i in range(n)]


def save(frames, folder):
    path = Path(folder) / (secrets.token_hex(6) + '.gif')
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=60, loop=0, disposal=2, transparency=0)
    return path


def broken(folder):
    path = Path(folder) / (secrets.token_hex(6) + '.gif')
    path.write_bytes(b'GIF89a' + secrets.token_bytes(40))
    return path


def main():
    run = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / 'run.py'
    with tempfile.TemporaryDirectory() as tmp:
        smooth = circle()
        cases = {
            'плавный круг': (save(smooth, tmp), 0),
            'шаг-пауза-шаг (P8)': (save([g for f in smooth[::2] for g in (f, nudge(f))], tmp), 1),
            'последний кадр = первый (P4)': (save(smooth + [smooth[0]], tmp), 1),
            'нет движения (P9)': (save([frame(48, 48)] * 12, tmp), 1),
            'битый файл': (broken(tmp), 1),
        }
        bad = []
        for name, (path, want) in cases.items():
            got = subprocess.run([sys.executable, str(run), str(path)], capture_output=True, text=True).returncode
            print(f'{name}: код {got}, нужно {want}')
            if got != want:
                bad.append(name)
        paths = [str(p) for p, _ in cases.values()]
        together = subprocess.run([sys.executable, str(run), *paths], capture_output=True, text=True)
        print(f'все вместе: код {together.returncode}, нужно 1; дёргаются в отчёте: {together.stdout.count("ДЁРГАЕТСЯ")}, нужно 4')
        if together.returncode != 1 or together.stdout.count('ДЁРГАЕТСЯ') != 4:
            bad.append('все вместе')
    print('SELFTEST', 'FAIL ' + ', '.join(bad) if bad else 'PASS')
    return 1 if bad else 0


if __name__ == '__main__':
    raise SystemExit(main())
