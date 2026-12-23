#!/usr/bin/env python3
"""Index 49 additional direct-vector targets; text matches are only leads."""
import csv
import re
import sys
from pathlib import Path
root = Path(__file__).resolve().parent.parent
with (root/'docs/research/bios-direct-calls.csv').open() as f:
    rows = [r for r in csv.DictReader(f) if r['есть_в_матрице_30'] == 'нет']
if len(rows) != 49:
    raise SystemExit('Direct-call selection changed; review before regenerating')
sources = {str(p.relative_to(root)): p.read_text() for base in ('src','tests/oracle') for p in (root/base).rglob('*.mjs')}
exclude = {'tests/oracle/basic-bios-vectors-webmsx-check.mjs','tests/oracle/basic-all-named-bios-vectors-check.mjs'}
basic_vectors = {'SYNCHR','CHRGTR','GETYPR'}
cassette = {'TAPION','TAPIN','TAPIOF','TAPOON','TAPOUT','TAPOOF','STMOTR'}
writer = csv.writer(sys.stdout,lineterminator='\n')
writer.writerow(['символ','вход_rom','цель_перехода_rom','классификация','кандидаты_js','кандидаты_тестов','свидетельство_вектора_webmsx','ограничения','существующие_задачи'])
for row in rows:
    name,addr,target=row['символ'],row['вход_rom'],row['цель_перехода_rom']
    p=re.compile(r'(?<![A-Za-z0-9])'+re.escape(name)+r'(?![A-Za-z0-9])|(?i:0x0*'+addr[1:]+r')(?![0-9A-Fa-f])',re.I)
    js=sorted(path for path,text in sources.items() if path.startswith('src/') and p.search(text))
    tests=sorted(path for path,text in sources.items() if path.startswith('tests/oracle/') and path not in exclude and p.search(text))
    cls='RST: через вектор обратно в BASIC' if name in basic_vectors else ('Кассетный вектор BIOS' if name in cassette else 'Именованный JP-вектор; роль уточнить')
    web='В WebMSX MSX1E отличается от PAL ROM; проверка вектора поведение не охватывает' if name in cassette else 'Байты вектора совпали в WebMSX MSX1E и PAL ROM; проверка вектора поведение не охватывает'
    writer.writerow([name,addr,target,cls,'; '.join(js) or 'Не найдено по имени и литералу входа', '; '.join(tests) or 'Не найдено по имени и литералу входа',web,
        'Текстовое совпадение может быть данными или границей; другие имена и косвенные вызовы не охвачены',
        'http://localhost:8080/work_packages/3445; http://localhost:8080/work_packages/3439'])
