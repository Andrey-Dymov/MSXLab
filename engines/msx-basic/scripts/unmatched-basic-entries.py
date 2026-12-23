#!/usr/bin/env python3
"""Index unlinked C labels and the first labeled block; never infer completeness."""
import csv
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
asm_sources = {name: (root / f'.local/reference/{name}.asm.txt').read_text().splitlines()
               for name in ('basic1', 'basic2')}
asm = asm_sources['basic1']
labels = {}
for i, line in enumerate(asm):
    m = re.match(r'^([CJIN][0-9A-F]{4}):\s*(.*)', line)
    if m:
        labels[m.group(1)] = i

js_sources = {str(p.relative_to(root)): p.read_text().splitlines()
              for p in sorted((root / 'src').rglob('*.mjs'))}

crosswalk = (root / 'docs/research/candidate-label-crosswalk.md').read_text().splitlines()
entries = []
for line in crosswalk:
    if not line.startswith('| [C'):
        continue
    cells = [x.strip() for x in line.split('|')[1:-1]]
    match = re.match(r'\[(C[0-9A-F]{4})\]\(([^)]+)\)', cells[0])
    if match and cells[1] == cells[2] == 'Не установлено' and '[пересечение]' not in cells[4]:
        entries.append(match.groups())
if len(entries) != 50:
    raise SystemExit(f'Expected 50 uncatalogued labels, got {len(entries)}; reassess scope')

writer = csv.writer(sys.stdout, lineterminator='\n')
writer.writerow(['адрес','источник','первый_блок_переходы','ссылки_по_имени_в_листинге','упоминания_адреса_js','javascript','runtime_проба','webmsx','открытая_задача','остаток'])
for label, url in entries:
    index = labels[label]
    block = [asm[index].split(':', 1)[1]]
    for line in asm[index + 1:]:
        if re.match(r'^[A-Za-z_][\w]*:', line) or re.match(r'^;\s*(?:Subroutine|Table|Unused Code)', line, re.I):
            break
        block.append(line)
    transfers = []
    for line in block:
        code = line.split(';', 1)[0].strip()
        m = re.match(r'(CALL|JP|JR|RST)\s+(.+)', code, re.I)
        if m:
            transfers.append(f'{m.group(1).upper()} {m.group(2).strip()}')
    refs = []
    for name, lines in asm_sources.items():
        for number, line in enumerate(lines, 1):
            code = line.split(';', 1)[0].strip()
            if re.match(r'^(PUBLIC|EXTERN)\b', code, re.I):
                continue
            code = re.sub(r'^[A-Za-z_][\w]*:\s*', '', code)
            if re.search(r'(?<![A-Za-z0-9_])' + re.escape(label) + r'(?![A-Za-z0-9_])', code, re.I):
                refs.append(f'{name}:{number} {code}')
    addr = int(label[1:], 16)
    js_refs = []
    js_pattern = re.compile(r'(?i)0x0*' + label[1:] + r'(?![0-9a-f])')
    for path, lines in js_sources.items():
        for number, line in enumerate(lines, 1):
            if js_pattern.search(line):
                js_refs.append(f'{path}:{number}')
    if addr <= 0x2bdf:
        task = 3452 if addr == 0x2bdf else 3449
    elif addr <= 0x2ce1:
        task = 3450
    elif addr <= 0x323a:
        task = 3448 if addr in (0x31e6, 0x323a) else (3449 if addr in (0x2e82,0x2e97,0x30be,0x30cf) else 3450)
    else:
        task = 3449 if addr in (0x37c8, 0x37d7, 0x383f) else 3453
    web = ('Выборочные прямые 0/1/−1 и вход из подготовленной строки: sin-webmsx-trace.md' if label == 'C29AC' else 'Не установлено')
    writer.writerow([f'${addr:04X}',url, '; '.join(transfers) or 'В первом блоке не найдено; продолжение не проверено',
        '; '.join(refs) or 'По имени не найдено; числовые и косвенные ссылки не исключены',
        '; '.join(js_refs) or 'Шестнадцатеричное упоминание не найдено; другие формы и семантические аналоги не исключены',
        'Не найдена зарегистрированная адресная связь; семантическая реализация не исключена',
        'Подготовленный прямой вход: BasicRuntimeBoundaryError на этом адресе (probe-unmatched-runtime.mjs)',web,
        f'http://localhost:8080/work_packages/{task}; http://localhost:8080/work_packages/3446',
        'Установить границы и остальные вызовы, найти JS и проверки либо зафиксировать отсутствующее; сравнить поведение и ошибки с WebMSX'])
