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
cassette = {'TAPION','TAPIN','TAPIOF','TAPOON','TAPOUT','TAPOOF','STMOTR'}
# Grouping is a planning lead, not a proof of complete hardware behavior.
groups = {
    'RST: через вектор обратно в BASIC': ('SYNCHR CHRGTR GETYPR', '3445 3439'),
    'Кассета': ('STMOTR TAPIN TAPIOF TAPION TAPOOF TAPOON TAPOUT', '3501 3439'),
    'Графика и экран': ('CHGCLR CHGMOD CLRSPR DOWNC GSPSIZ GTASPC INIT32 INITXT LEFTC MAPXYC NSETCX PNTINI SCALXY SCANL SCANR SETATR SETGRP SETMLT SETTXT STOREC TDOWNC TOTEXT TUPC WRTVDP', '3473 3475 3478 3485'),
    'Клавиатура и клавиши': ('CNVCHR DSPFNK ERAFNK FNKSB INIFNK CKCNTC ISCNTC', '3491 3462'),
    'Звуковые очереди': ('GETVC2 GETVCP LFTQ PUTQ STRTMS', '3489'),
    'Маршрутизация вывода': ('ISFLIO OUTDO', '3473 3503'),
    'Сравнение слов': ('DCOMPR', '3439'),
}
assignment = {}
for group, (members, task_ids) in groups.items():
    for member in members.split():
        if member in assignment:
            raise ValueError(f'Duplicate group assignment: {member}')
        assignment[member] = (group, task_ids.split())
if set(assignment) != {row['символ'] for row in rows}:
    raise SystemExit('Group assignment does not match BIOS selection')
verified = {
    'CKCNTC': 'tests/oracle/basic-out-wait-check.mjs: 432 общих этапных случая OUT/WAIT до границ, CKCNTC в списке остановок; число дошедших не подсчитано',
    'CLRSPR': 'tests/oracle/basic-boot-js-inifnk-check.mjs: 3 подготовленных случая запуска, CLRSPR выполняется в WebMSX, состояние воспроизводится в JS; устройство не сравнивается',
    'INIFNK': 'src/core/bios-inifnk.mjs; tests/oracle/basic-boot-js-inifnk-check.mjs: 3 подготовленных случая запуска с JS INIFNK; аппаратные эффекты и холодный запуск отдельно',
    'INIT32': 'tests/oracle/basic-boot-js-inifnk-check.mjs: 3 подготовленных случая запуска, INIT32 исполняется в WebMSX, состояние воспроизводится в JS; устройство не сравнивается',
    'INITXT': 'tests/oracle/basic-boot-display-check.mjs: 288 общих этапных случаев запуска, INITXT в списке границ; число дошедших не подсчитано',
    'ISCNTC': 'tests/oracle/basic-source-runtime-division-zero-check.mjs: сценарий ошибки с заглушкой ISCNTC; поведение настоящего BIOS не проверено этим тестом',
    'ISFLIO': 'src/core/bios-outdo-route.mjs; tests/oracle/bios-outdo-route-check.mjs: тело $145F в составе 72 общих случаев маршрута с RET-хуками; прямой вектор $014A отдельно не запускался',
    'LEFTC': 'tests/oracle/basic-graphics-line-vectors-flow-check.mjs: 16 случаев LINE с графическими заглушками, LEFTC в списке границ; число дошедших не подсчитано',
    'TOTEXT': 'tests/oracle/basic-error-display-prepare-check.mjs: 64 общих этапных случая подготовки ошибки до BIOS или ветви сообщения; число дошедших до TOTEXT не подсчитано',
    'WRTVDP': 'src/core/webmsx-vdp-register-bios.mjs; tests/oracle/basic-webmsx-vdp-register-bios-check.mjs: 16 случаев с устройством WebMSX, регистры VDP; прерывания не доставляются',
    'CNVCHR': 'tests/oracle/basic-key-list-check.mjs: 468 общих этапных случаев KEY LIST, CNVCHR в списке границ; число дошедших не подсчитано',
    'DSPFNK': 'tests/oracle/basic-key-selection-check.mjs: 189 общих этапных случаев KEY, DSPFNK в списке границ; число дошедших не подсчитано',
    'ERAFNK': 'tests/oracle/basic-key-selection-check.mjs: 189 общих этапных случаев KEY, ERAFNK в списке границ; число дошедших не подсчитано',
    'FNKSB': 'src/core/bios-function-key-entry.mjs; tests/oracle/bios-function-key-entry-check.mjs: 216 общих случаев двух входов тела до H.DSPF; показ клавиш и IRQ отдельно',
    'GSPSIZ': 'tests/oracle/basic-sprite-function-check.mjs: 480 общих этапных случаев SPRITE$, GSPSIZ в списке границ; число дошедших не подсчитано',
    'SETTXT': 'tests/oracle/basic-base-statement-check.mjs: 252 общих этапных случая BASE, SETTXT в списке границ; число дошедших не подсчитано',
    'SETGRP': 'tests/oracle/basic-base-statement-check.mjs: 252 общих этапных случая BASE, SETGRP в списке границ; число дошедших не подсчитано',
    'SETMLT': 'tests/oracle/basic-base-statement-check.mjs: 252 общих этапных случая BASE, SETMLT в списке границ; число дошедших не подсчитано',
    'DOWNC': 'tests/oracle/basic-graphics-box-fill-flow-check.mjs: 96 общих случаев LINE BF, BIOS-точки подменены; число обращений к DOWNC отдельно не подсчитано',
    'NSETCX': 'tests/oracle/basic-graphics-box-fill-flow-check.mjs: 96 общих случаев LINE BF, BIOS-точки подменены; число обращений к NSETCX отдельно не подсчитано',
    'STOREC': 'tests/oracle/basic-graphics-box-fill-flow-check.mjs: 96 общих случаев LINE BF, BIOS-точки подменены; число обращений к STOREC отдельно не подсчитано',
    'TDOWNC': 'tests/oracle/basic-graphics-paint-direction-check.mjs: 320 общих этапных случаев PAINT, TDOWNC в списке границ; число дошедших не подсчитано',
    'TUPC': 'tests/oracle/basic-graphics-paint-direction-check.mjs: 320 общих этапных случаев PAINT, TUPC в списке границ; число дошедших не подсчитано',
    'GTASPC': 'tests/oracle/basic-graphics-circle-angles-check.mjs: 168 общих этапных случаев CIRCLE, GTASPC в списке границ; число дошедших не подсчитано',
    'PNTINI': 'tests/oracle/basic-graphics-paint-start-check.mjs: 240 общих этапных случаев PAINT, PNTINI в списке границ; число дошедших не подсчитано',
    'CHGCLR': 'tests/oracle/basic-screen-color-real-bios-check.mjs: 2 случая COLOR с выполнением BIOS WebMSX и воспроизведением состояния в JS; VRAM и изображение не сравниваются',
    'CHGMOD': 'tests/oracle/basic-screen-color-real-bios-check.mjs: 4 случая SCREEN 0–3 с выполнением BIOS WebMSX и воспроизведением состояния в JS; VRAM и изображение не сравниваются',
    'MAPXYC': 'tests/oracle/basic-graphics-line-flow-check.mjs: 16 случаев LINE с фиксацией последовательности вызовов, графический BIOS подменён; достижение конкретного входа отдельно не подсчитано',
    'SCALXY': 'tests/oracle/basic-graphics-line-flow-check.mjs: 16 случаев LINE с фиксацией последовательности вызовов, графический BIOS подменён; достижение конкретного входа отдельно не подсчитано',
    'SETATR': 'tests/oracle/basic-graphics-pset-flow-check.mjs: 80 общих случаев PSET/PRESET с подменёнными графическими вызовами; достижение конкретного входа отдельно не подсчитано',
    'SCANL': 'tests/oracle/basic-graphics-paint-scan-check.mjs: 192 общих этапа PAINT, SCANL входит в список границ; число дошедших не подсчитано, сам BIOS не исполняется',
    'SCANR': 'tests/oracle/basic-graphics-paint-scan-check.mjs: 192 общих этапа PAINT, SCANR входит в список границ; число дошедших не подсчитано, сам BIOS не исполняется',
    'GETVCP': 'src/core/bios-play-voice-pointer.mjs; tests/oracle/bios-play-voice-pointer-check.mjs: 240 общих случаев трёх входов; полный PLAY и тайминг отдельно',
    'GETVC2': 'src/core/bios-play-voice-pointer.mjs; tests/oracle/bios-play-voice-pointer-check.mjs: 240 общих случаев трёх входов; полный PLAY и тайминг отдельно',
    'LFTQ': 'src/core/bios-play-queue.mjs; tests/oracle/bios-play-queue-check.mjs: 144 общих случая LFTQ/PUTQ; прерывания и звук отдельно',
    'PUTQ': 'src/core/bios-play-queue.mjs; tests/oracle/bios-play-queue-check.mjs: 144 общих случая LFTQ/PUTQ; прерывания и звук отдельно',
    'STRTMS': 'src/core/bios-start-music.mjs; tests/oracle/bios-start-music-check.mjs: 160 общих случаев двух входов; воспроизведение и тайминг отдельно',
    'DCOMPR': 'src/core/bios-dcompr.mjs; tests/oracle/bios-dcompr-check.mjs: 48 случаев, без прерываний; все пары слов отдельно',
    'OUTDO': 'src/core/bios-outdo-route.mjs; tests/oracle/bios-outdo-route-check.mjs: 72 случая с RET-хуками, остановка перед CHPUT/файлом/принтером',
    'TAPION': 'src/rom/basic-tape-bios.mjs; tests/oracle/basic-tape-bios-check.mjs: 336 общих этапных случаев до кассетных границ; число дошедших до каждого входа не установлено',
    'TAPIN': 'src/rom/basic-tape-bios.mjs; tests/oracle/basic-tape-bios-check.mjs: 336 общих этапных случаев до кассетных границ; число дошедших до каждого входа не установлено',
    'TAPIOF': 'src/rom/basic-tape-bios.mjs и basic-tape-channel-open-close.mjs; 336 и 264 общих этапных случая до границ; число дошедших до входа не установлено',
    'TAPOON': 'src/rom/basic-tape-bios.mjs; tests/oracle/basic-tape-bios-check.mjs: 336 общих этапных случаев до кассетных границ; число дошедших до каждого входа не установлено',
    'TAPOUT': 'src/rom/basic-tape-bios.mjs; tests/oracle/basic-tape-bios-check.mjs: 336 общих этапных случаев до кассетных границ; число дошедших до каждого входа не установлено',
    'TAPOOF': 'src/rom/basic-tape-save.mjs; tests/oracle/basic-tape-save-check.mjs включает вход как границу; число дошедших не установлено, этот тест повторно не запускался',
    'STMOTR': 'src/rom/basic-motor-sound.mjs; tests/oracle/basic-motor-sound-check.mjs: 432 общих этапных случая MOTOR/SOUND до границ, число дошедших не установлено',
    'SYNCHR': 'src/rom/basic-syntax-character.mjs; tests/oracle/basic-syntax-character-check.mjs: 72 общих случая $0008/$558C, регистры и RAM; все значения и хуки не исчерпаны',
    'CHRGTR': 'src/rom/get-basic-character.mjs; tests/oracle/get-basic-character-check.mjs: 2048 общих случаев $4666/$466A, регистры и RAM; прямой RST в этом тесте не запускается, H_CHRG и перекрытия отдельно',
    'GETYPR': 'src/rom/value-type.mjs; tests/oracle/value-type-store-check.mjs: 2048 общих случаев $5597/$5583, регистры и RAM; прямой RST в этом тесте не запускается, аппаратные флаги отдельно',
}
writer = csv.writer(sys.stdout,lineterminator='\n')
writer.writerow(['символ','вход_rom','цель_перехода_rom','классификация','кандидаты_js','кандидаты_тестов','уточненное_свидетельство','свидетельство_вектора_webmsx','ограничения','существующие_задачи'])
for row in rows:
    name,addr,target=row['символ'],row['вход_rom'],row['цель_перехода_rom']
    p=re.compile(r'(?<![A-Za-z0-9])'+re.escape(name)+r'(?![A-Za-z0-9])|(?i:0x0*'+addr[1:]+r')(?![0-9A-Fa-f])',re.I)
    js=sorted(path for path,text in sources.items() if path.startswith('src/') and p.search(text))
    tests=sorted(path for path,text in sources.items() if path.startswith('tests/oracle/') and path not in exclude and p.search(text))
    cls, tasks = assignment[name]
    web='WebMSX MSX1E заменяет кассетный вектор драйвером образа; проверка патча не охватывает работу ленты' if name in cassette else 'Байты вектора совпали в WebMSX MSX1E и PAL ROM; проверка вектора поведение не охватывает'
    writer.writerow([name,addr,target,cls,'; '.join(js) or 'Не найдено по имени и литералу входа', '; '.join(tests) or 'Не найдено по имени и литералу входа',verified.get(name, 'Не установлено; нужен разбор кода и проверок'),web,
        'Текстовое совпадение может быть данными или границей; другие имена и косвенные вызовы не охвачены',
        '; '.join('http://localhost:8080/work_packages/'+task for task in ['3445', *tasks])])
