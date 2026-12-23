#!/usr/bin/env python3
"""Index named direct BASIC transfers to named BIOS JP vectors, not indirect calls."""
import collections
import csv
import hashlib
import os
import re
import sys
from pathlib import Path
root = Path(__file__).resolve().parent.parent
rom = Path(os.environ['MSX_BASIC_ROM_PATH']).read_bytes()
if hashlib.sha1(rom).hexdigest() != 'e998f0c441f4f1800ef44e42cd1659150206cf79':
    raise SystemExit('Unexpected PAL ROM')
vectors = {}
for line in (root / '.local/reference/bios.asm.txt').read_text().splitlines():
    m = re.match(r'^([A-Za-z][A-Za-z0-9]*):\s*jp\s+A([0-9A-F]{4})\s*;\s*\$([0-9A-F]{4})', line, re.I)
    if m:
        name, target, addr = m.groups()
        if name.upper() in vectors:
            raise ValueError(f'Duplicate vector {name}')
        vectors[name.upper()] = (int(addr, 16), int(target, 16))
refs = collections.defaultdict(list)
source_root = 'https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0'
for name in ('basic1', 'basic2'):
    for number, line in enumerate((root / f'.local/reference/{name}.asm.txt').read_text().splitlines(), 1):
        code = line.split(';', 1)[0].strip()
        m = re.search(r'\b(CALL|JP|JR|RST)\s+(?:(?:NZ|Z|NC|C|PO|PE|P|M)\s*,\s*)?([A-Za-z][A-Za-z0-9]*)\b', code, re.I)
        if m and m.group(2).upper() in vectors:
            refs[m.group(2).upper()].append(f'{source_root}/{name}.asm#L{number} ({m.group(1).upper()})')
selected = set()
with (root / 'docs/research/bios-candidate-matrix.csv').open() as f:
    selected = {row['цель'] for row in csv.DictReader(f)}
writer = csv.writer(sys.stdout, lineterminator='\n')
writer.writerow(['символ','вход_rom','цель_перехода_rom','байты_pal_rom','число_текстовых_инструкций','места_в_basic','есть_в_матрице_30','ограничения'])
for name, locations in sorted(refs.items()):
    addr, target = vectors[name]
    actual = rom[addr:addr+3]
    expected = bytes((0xc3, target & 255, target >> 8))
    if actual != expected:
        raise ValueError(f'{name} vector differs from local PAL ROM at ${addr:04X}')
    writer.writerow([name, f'${addr:04X}', f'${target:04X}', actual.hex(' ').upper(), len(locations), '; '.join(locations),
                     'да' if name in selected else 'нет',
                     'Текстовое совпадение не доказывает достижимость; числовые и косвенные вызовы, смысл, поведение BIOS и WebMSX отдельно'])
