#!/usr/bin/env python3
"""Проверка плавности любых GIF (все игры META GAMES).

Берёт измеритель check_gif.py из скила Grange (mpaykin1/skills, packages/grange)
и применяет только правила движения, общие для всех GIF:
  P4 — шов цикла не больше самого большого шага, последний кадр не повторяет первый, цикл бесконечный;
  P8 — ровное движение: нет «шаг-пауза-шаг», нет одинаковых кадров подряд, ровные задержки;
  P9 — движение вообще есть.
Размер, число кадров и прозрачность (P0, P3a) у разных игр разные — их только показываем, не валим.
Без эталона правила P1/P3/P10 не проверяются (это делает гейт Grange для машин Bullet Car).

Запуск: python3 run.py a.gif b.gif ...   Код выхода 1, если хоть один GIF дёргается.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
MOTION_RULES = ('P4', 'P8', 'P9')
RELAXED = ['--min-frames', '2', '--max-frames', '10000', '--max-side', '100000', '--max-bytes', '10000000000']


def check(path):
    proc = subprocess.run([sys.executable, '-I', str(HERE / 'check_gif.py'), str(path), *RELAXED],
                          capture_output=True, text=True)
    try:
        data = json.loads(proc.stdout)
    except json.JSONDecodeError:
        return {'file': str(path), 'motion': ['не читается'], 'info': [proc.stderr.strip()[-200:]]}
    rules = sorted({e['rule'] for e in data.get('errors', [])})
    motion = [r for r in rules if r in MOTION_RULES]
    if 'adjacent_max' not in data:
        # GIF не удалось измерить (битый файл, один кадр) — это тоже провал, а не пропуск
        motion.append('не измерен: ' + '; '.join(b['detail'] for b in data.get('blocked', []))[:200])
    info = [r for r in rules if r not in MOTION_RULES]
    return {'file': str(path), 'frames': data.get('frames'), 'max': data.get('adjacent_max'),
            'min': data.get('adjacent_min'), 'seam': data.get('seam'), 'motion': motion, 'info': info}


def main(argv):
    files = [Path(a) for a in argv if a.lower().endswith('.gif') and Path(a).is_file()]
    if not files:
        print('Нет GIF для проверки.')
        return 0
    rows = ['| GIF | кадров | мин. шаг | макс. шаг | шов | плавность | к сведению |', '|---|---:|---:|---:|---:|---|---|']
    bad = 0
    for f in files:
        r = check(f)
        fmt = lambda v: '—' if v is None else f'{v:.2f}'
        verdict = 'ДЁРГАЕТСЯ ' + ', '.join(r['motion']) if r['motion'] else 'плавно'
        bad += bool(r['motion'])
        rows.append(f"| {r['file']} | {r.get('frames') or '—'} | {fmt(r.get('min'))} | {fmt(r.get('max'))} | "
                    f"{fmt(r.get('seam'))} | {verdict} | {', '.join(r['info']) or '—'} |")
    text = '\n'.join(rows) + f'\n\nПроверено {len(files)}, дёргаются {bad}.\n'
    print(text)
    summary = os.environ.get('GITHUB_STEP_SUMMARY')
    if summary:
        with open(summary, 'a', encoding='utf-8') as fh:
            fh.write('## Плавность GIF (P4 шов, P8 ровность, P9 движение)\n\n' + text)
    return 1 if bad else 0


if __name__ == '__main__':
    raise SystemExit(main(sys.argv[1:]))
