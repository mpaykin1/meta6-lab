#!/usr/bin/env python3
"""Ловушки (КОНТУР К5): портим run.py тремя способами — selftest обязан поймать каждый.

Третья мутация — «обман»: особый случай, который пропускает GIF, когда его проверяют поодиночке.
"""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
MUTANTS = {
    'P8 выкинули из правил': ("MOTION_RULES = ('P4', 'P8', 'P9')", "MOTION_RULES = ('P4', 'P9')"),
    'неизмеренный GIF молча проходит': ("motion.append('не измерен: '", "info.append('не измерен: '"),
    'обман: одиночный файл всегда «плавно»': ("    bad = 0\n", "    bad = 0\n    if len(files) == 1:\n        return 0\n"),
}


def main():
    src = (HERE / 'run.py').read_text(encoding='utf-8')
    escaped = []
    for name, (old, new) in MUTANTS.items():
        if src.count(old) != 1:
            print(f'{name}: мутация не применилась — обновите mutate.py')
            escaped.append(name)
            continue
        with tempfile.TemporaryDirectory() as tmp:
            for f in ('check_gif.py', 'selftest.py'):
                shutil.copy(HERE / f, Path(tmp) / f)
            (Path(tmp) / 'run.py').write_text(src.replace(old, new), encoding='utf-8')
            code = subprocess.run([sys.executable, str(Path(tmp) / 'selftest.py'), str(Path(tmp) / 'run.py')],
                                  capture_output=True, text=True).returncode
        print(f'{name}: {"поймана" if code else "НЕ ПОЙМАНА"}')
        if not code:
            escaped.append(name)
    print(f'МУТАЦИИ: поймано {len(MUTANTS) - len(escaped)}/{len(MUTANTS)}')
    return 1 if escaped else 0


if __name__ == '__main__':
    raise SystemExit(main())
