#!/usr/bin/env python3
"""Index an explicitly limited selection of named BIOS targets; no acceptance implied."""
import collections
import csv
import re
import sys
from pathlib import Path
root = Path(__file__).resolve().parent.parent
refs = collections.defaultdict(list)
for name in ('3445-bios-vdp-expanded.md', '3445-psg-input-timer-expanded.md'):
    text = (root / 'docs/research' / name).read_text().split('## Ссылки на системные хуки')[0]
    for line in text.splitlines():
        if not line.startswith('| ['):
            continue
        cells = [x.strip() for x in line.split('|')[1:-1]]
        if len(cells) != 4 or not re.fullmatch(r'[A-Z][A-Z0-9]*', cells[3]):
            continue
        source = re.match(r'\[([^]]+)\]\(([^)]+)\)', cells[0])
        if not source:
            raise ValueError(f'Bad source: {cells[0]}')
        refs[cells[3]].append(f'{source.group(2)} ({cells[2]})')
if len(refs) != 30 or sum(map(len, refs.values())) != 46:
    raise SystemExit('BIOS source selection changed; review selection and counts')
vectors = {}
for line in (root / '.local/reference/bios.asm.txt').read_text().splitlines():
    m = re.match(r'^([A-Za-z][A-Za-z0-9]*):\s*jp\s+A([0-9A-F]{4})\s*;\s*\$([0-9A-F]{4})', line, re.I)
    if m and m.group(1).upper() in refs:
        name, target, addr = m.groups()
        if name.upper() in vectors:
            raise ValueError(f'Duplicate BIOS vector: {name}')
        vectors[name.upper()] = (int(addr, 16), int(target, 16))
if set(vectors) != set(refs):
    raise SystemExit('Not all selected BIOS targets have a single listed JP vector')
files = {}
for folder in ('src', 'tests/oracle'):
    for p in (root / folder).rglob('*.mjs'):
        files[str(p.relative_to(root))] = p.read_text()
writer = csv.writer(sys.stdout, lineterminator='\n')
writer.writerow(['цель','вход_rom','цель_перехода_rom','прямые_упоминания_в_basic','кандидаты_js_по_имени','кандидаты_тестов_по_имени','ограничения','остаток'])
for name, locations in sorted(refs.items()):
    p = re.compile(r'(?<![A-Za-z0-9])' + re.escape(name) + r'(?![A-Za-z0-9])', re.I)
    js = sorted(path for path,text in files.items() if path.startswith('src/') and p.search(text))
    tests = sorted(path for path,text in files.items() if path.startswith('tests/oracle/') and p.search(text))
    addr, target = vectors[name]
    writer.writerow([name, f'${addr:04X}', f'${target:04X}', '; '.join(locations), '; '.join(js) or 'По имени не найдено',
        '; '.join(tests) or 'По имени не найдено',
        'Упоминание имени не подтверждает реализацию, запуск теста или достижимость; адрес, косвенные вызовы и контракт требуют проверки',
        'http://localhost:8080/work_packages/3445; http://localhost:8080/work_packages/3439'])
