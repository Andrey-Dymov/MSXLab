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
# Individually inspected tests; all other entries remain unclassified.
confirmed = {
    'FETCHC': ('tests/oracle/basic-graphics-point-flow-check.mjs: 40 случаев POINT; последовательность BIOS сравнивается, возвращаемые значения подменены, VRAM отдельно', 'http://localhost:8080/work_packages/3475; http://localhost:8080/work_packages/3478'),
    'READC': ('tests/oracle/basic-graphics-point-flow-check.mjs: 40 случаев POINT; последовательность BIOS сравнивается, возвращаемые значения подменены, VRAM отдельно', 'http://localhost:8080/work_packages/3475; http://localhost:8080/work_packages/3478'),
    'SETC': ('tests/oracle/basic-graphics-pset-flow-check.mjs: 80 общих случаев PSET/PRESET, последовательность BIOS сравнивается с заглушками; реальный вывод отдельно', 'http://localhost:8080/work_packages/3475; http://localhost:8080/work_packages/3478'),
    'GTPAD': ('tests/oracle/basic-pad-pdl-check.mjs: 480 общих этапных случаев PAD/PDL до границ BIOS; реальные устройства и возврат отдельно', 'http://localhost:8080/work_packages/3495'),
    'GTPDL': ('tests/oracle/basic-pad-pdl-check.mjs: 480 общих этапных случаев PAD/PDL до границ BIOS; реальные устройства и возврат отдельно', 'http://localhost:8080/work_packages/3495'),
    'CALATR': ('tests/oracle/basic-put-sprite-start-check.mjs: CALATR указан границей; число дошедших случаев не установлено, сама BIOS отдельно', 'http://localhost:8080/work_packages/3485'),
    'CALPAT': ('tests/oracle/basic-sprite-function-check.mjs: CALPAT указан границей; число дошедших случаев не установлено, сама BIOS отдельно', 'http://localhost:8080/work_packages/3485'),
    'CALSLT': ('tests/oracle/basic-call-handler-flow-check.mjs: 96 общих случаев CALL с подменёнными RDSLT/CALSLT; реальные слоты и расширения отдельно', 'http://localhost:8080/work_packages/3505; http://localhost:8080/work_packages/3439'),
    'RDSLT': ('tests/oracle/basic-call-handler-flow-check.mjs: 96 общих случаев CALL с подменёнными RDSLT/CALSLT; реальные слоты и расширения отдельно', 'http://localhost:8080/work_packages/3505; http://localhost:8080/work_packages/3439'),
    'ENASLT': ('tests/oracle/basic-extension-boot-finish-check.mjs: ENASLT указан границей; число дошедших случаев и полное переключение не установлены', 'http://localhost:8080/work_packages/3439'),
    'FILVRM': ('src/core/bios-screen-color-fill.mjs; tests/oracle/bios-screen-name-clear-check.mjs: 16 случаев части тела $0815–$0823 с VRAM; весь FILVRM, IRQ и изображение отдельно', 'http://localhost:8080/work_packages/3475'),
    'GRPPRT': ('tests/oracle/basic-screen-device-graphics-mode-check.mjs: 1024 случая выбора режима до GRPPRT или ошибки; сама BIOS и изображение отдельно', 'http://localhost:8080/work_packages/3473; http://localhost:8080/work_packages/3475'),
    'INLIN': ('tests/oracle/basic-line-input-check.mjs: 210 общих этапных случаев LINE INPUT с INLIN в списке границ; число дошедших и ввод отдельно', 'http://localhost:8080/work_packages/3462'),
    'LDIRMV': ('tests/oracle/basic-sprite-function-check.mjs: LDIRMV указан границей; число дошедших случаев и копирование VRAM отдельно', 'http://localhost:8080/work_packages/3475; http://localhost:8080/work_packages/3485'),
    'LDIRVM': ('tests/oracle/basic-sprite-pattern-statement-check.mjs: LDIRVM указан границей; число дошедших случаев и копирование VRAM отдельно', 'http://localhost:8080/work_packages/3475; http://localhost:8080/work_packages/3485'),
    'LPTOUT': ('tests/oracle/end-printer-output-check.mjs: проверяется путь до BIOS LPTOUT; печать и устройство отдельно', 'http://localhost:8080/work_packages/3477'),
    'OUTDLP': ('tests/oracle/basic-tape-bios-check.mjs: OUTDLP указан границей; число дошедших случаев и фактический вывод отдельно', 'http://localhost:8080/work_packages/3501'),
    'PINLIN': ('tests/oracle/basic-main-loop-entry-check.mjs: PINLIN указан границей; число дошедших случаев и полный ввод отдельно', 'http://localhost:8080/work_packages/3462'),
    'QINLIN': ('tests/oracle/basic-input-start-check.mjs: QINLIN указан границей; число дошедших случаев и полный ввод отдельно', 'http://localhost:8080/work_packages/3462'),
    'CHSNS': ('tests/oracle/basic-inkey-runtime-bios-check.mjs: 18 общих случаев перехода INKEY$ до CHSNS/CHGET; BIOS клавиатуры не исполняется', 'http://localhost:8080/work_packages/3491'),
    'CHGET': ('tests/oracle/basic-inkey-runtime-bios-check.mjs: 18 общих случаев перехода INKEY$ до CHSNS/CHGET; BIOS клавиатуры не исполняется', 'http://localhost:8080/work_packages/3491'),
    'GTSTCK': ('tests/oracle/basic-stick-trig-runtime-bios-check.mjs: 24 общих случая до GTSTCK/GTTRIG; BIOS и джойстик не исполняются', 'http://localhost:8080/work_packages/3495'),
    'GTTRIG': ('tests/oracle/basic-stick-trig-runtime-bios-check.mjs: 24 общих случая до GTSTCK/GTTRIG; BIOS и джойстик не исполняются', 'http://localhost:8080/work_packages/3495'),
    'INITIO': ('src/core/bios-initio.mjs; tests/oracle/bios-initio-complete-check.mjs: 18 случаев до возврата, RAM и порты; ввод R14 воспроизведён, время устройств не проверено', 'http://localhost:8080/work_packages/3439; http://localhost:8080/work_packages/3489'),
    'GICINI': ('src/core/bios-initio-music-clear.mjs; tests/oracle/bios-initio-music-clear-check.mjs: 24 случая тела $04BD–$04D2, без прерываний и I/O; вектор $0090 отдельно не запускается', 'http://localhost:8080/work_packages/3439; http://localhost:8080/work_packages/3489'),
    'CHPUT': ('tests/oracle/bios-chput-entry-contract-check.mjs: оригинал до H.CHPU, 72 случая; JS не сравнивается', 'http://localhost:8080/work_packages/3439'),
    'RDVRM': ('src/core/bios-vram.mjs; tests/oracle/bios-vram-check.mjs: общие случаи RDVRM/WRTVRM, RAM, регистры, порты и VRAM; IRQ и тайминг отдельно', 'http://localhost:8080/work_packages/3475; http://localhost:8080/work_packages/3479'),
    'WRTVRM': ('src/core/bios-vram.mjs; tests/oracle/bios-vram-check.mjs: общие случаи RDVRM/WRTVRM, RAM, регистры, порты и VRAM; IRQ и тайминг отдельно', 'http://localhost:8080/work_packages/3475; http://localhost:8080/work_packages/3479'),
    'WRTPSG': ('src/core/bios-psg-write.mjs; tests/oracle/bios-psg-write-check.mjs: регистры, RAM и запись портов; звук и доставленные прерывания отдельно', 'http://localhost:8080/work_packages/3487; http://localhost:8080/work_packages/3489'),
    'POSIT': ('tests/oracle/basic-locate-real-bios-check.mjs: три LOCATE с исполнением WebMSX BIOS и воспроизведением его состояния в JS; VRAM не сравнивается', 'http://localhost:8080/work_packages/3473'),
}
writer = csv.writer(sys.stdout, lineterminator='\n')
writer.writerow(['цель','вход_rom','цель_перехода_rom','прямые_упоминания_в_basic','кандидаты_js_по_имени','кандидаты_тестов_по_имени','уточненное_свидетельство','ограничения','остаток'])
for name, locations in sorted(refs.items()):
    p = re.compile(r'(?<![A-Za-z0-9])' + re.escape(name) + r'(?![A-Za-z0-9])', re.I)
    js = sorted(path for path,text in files.items() if path.startswith('src/') and p.search(text))
    tests = sorted(path for path,text in files.items() if path.startswith('tests/oracle/') and p.search(text))
    addr, target = vectors[name]
    evidence, task = confirmed.get(name, ('Не установлено; нужен разбор кода и проверок', 'http://localhost:8080/work_packages/3445; http://localhost:8080/work_packages/3439'))
    writer.writerow([name, f'${addr:04X}', f'${target:04X}', '; '.join(locations), '; '.join(js) or 'По имени не найдено',
        '; '.join(tests) or 'По имени не найдено', evidence,
        'Совпадение имени само по себе не подтверждает реализацию, запуск теста или достижимость; косвенные вызовы и полные контракты требуют проверки', task])
