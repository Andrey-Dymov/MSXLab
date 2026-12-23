#!/usr/bin/env python3
"""Join existing ROM keyword, implementation and task evidence conservatively.

An address overlap is a candidate, not proof of an implemented entry or test.
"""
import csv
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
range_re = re.compile(r'\$?([0-9A-F]{4})\s*[–-]\s*\$?([0-9A-F]{4})', re.I)
single_re = re.compile(r'(?<![A-F0-9])\$?([A-F0-9]{4})(?![A-F0-9])', re.I)
file_re = re.compile(r'src/(?:rom|core)/([\w.-]+\.mjs)')
task_re = re.compile(r'work_packages/(\d+)')

# Fixed line numbers in the evolving work index go stale; cite the file only.
# These tokens are outside the two direct-dispatch tables in 3444.  Addresses
# below identify related code, not necessarily a token's exact entry point.
special = {
    **{k: ('логический оператор', 'basic-logical-operation-dispatch.mjs, logic-word.mjs', 'rom-addresses.md:429–430', '3448', 'Ранее проверены отдельные этапы и PRINT ERL с логическими операциями; полные выражения и ошибки отдельно') for k in ('AND', 'OR', 'XOR', 'EQV', 'IMP')},
    'NOT': ('логический оператор', 'basic-logical-not.mjs', 'rom-addresses.md:431', '3448', '80 этапов и выборочный PRINT NOT ERL; полные выражения отдельно'),
    'MOD': ('арифметический оператор', 'basic-logical-operation-dispatch.mjs', 'rom-inventory.md:46; remaining-work-index.md', '3448, 3449', 'Диспетчер MOD проверен поэтапно; сама операция, ошибки и полные выражения остаются открыты'),
    'FN': ('вызов функции', 'basic-fn-call-start.mjs', 'remaining-work-index.md', '3471', 'Этапы и выборочные вызовы; типы, ошибки, хуки и рекурсия отдельно'),
    'INSTR': ('функция', 'basic-string-instr-start.mjs, basic-string-instr-search.mjs, basic-string-instr-loop.mjs', 'rom-addresses.md:355–356', '3451', 'Проверены этапы и 8 полных выражений с WebMSX; остальные случаи отдельно'),
    'STRING$': ('функция', 'basic-string-repeat-arguments.mjs, basic-string-fill.mjs', 'rom-addresses.md:318–319', '3451', 'Проверены этапы и 8 связанных случаев с WebMSX; остальные случаи отдельно'),
    'INKEY$': ('функция', 'basic-inkey.mjs', 'rom-addresses.md:352', '3491', 'Этапы и переходы в BIOS проверены с WebMSX; ввод и возврат BIOS остаются границами'),
    'POINT': ('функция', 'basic-graphics-point.mjs', 'rom-addresses.md (POINT)', '3478', 'Проверены этапы и 40 случаев с WebMSX; видеовызовы заменены тестовыми ответами'),
    'VARPTR': ('функция', 'basic-varptr.mjs', 'rom-addresses.md:392', '3463', '108 этапов с WebMSX до границ зависимостей; полная цепочка отдельно'),
    'USR': ('вызов функции', 'basic-usr-call.mjs, basic-usr-number.mjs', 'rom-addresses.md:441,443', '3472', 'Подготовка вызова проверена; выполнение машинного кода остаётся границей'),
    'CSRLIN': ('функция', 'basic-time-csrlin.mjs', 'rom-addresses.md:156', '3473', '144 сравнения TIME и CSRLIN до вызываемых процедур; полное выражение отдельно'),
    **{k: ('функция', 'basic-error-number-line.mjs', 'rom-addresses.md:390', '3469', 'Этапы и выборочные PRINT ERR/ERL с BIOS WebMSX; ошибки и остальные случаи отдельно') for k in ('ERR', 'ERL')},
    **{k: ('функция вывода', 'basic-print-tab-spc.mjs', 'rom-addresses.md:299', '3477', 'Этапы TAB/SPC проверены; вещественное преобразование остаётся границей') for k in ('TAB(', 'SPC(')},
    'USING': ('синтаксис PRINT', 'basic-print-using-start.mjs', 'rom-addresses.md:377', '3477', 'Начало PRINT USING проверено; дальнейший разбор формата и вывод отдельно'),
    'OFF': ('служебное слово', 'basic-key-traps.mjs, basic-trap-statements.mjs', 'rom-inventory.md:40–41', '3491, 3500', 'Выбор ON/OFF/STOP проверен поэтапно; ввод, устройства и обработка ошибок отдельно'),
    'STEP': ('служебное слово', 'basic-for-double.mjs, basic-graphics-coordinates.mjs', 'rom-addresses.md (STEP); remaining-work-index.md', '3468, 3478', 'Циклы с положительным и отрицательным STEP и координаты проверены выборочно; полная точность и края отдельно'),
    'THEN': ('служебное слово', 'basic-if.mjs', 'rom-addresses.md:122', '3465', 'Проверены этапы IF и 16 присваиваний в THEN/ELSE; вложенность, другие условия и полный запуск отдельно'),
    'TO': ('служебное слово', 'basic-for-frame.mjs', 'rom-data.md; rom-addresses.md (операнд TO)', '3468', 'Токен TO указан в данных процедуры FOR; проверить полный разбор диапазона, шагов и ошибок'),
    **{k: ('функция расширения', 'basic-extension-hooks.mjs', 'remaining-work-index.md', '3505', 'Переход к хуку проверен; реализация расширения и результат функции не подтверждены') for k in ('ATTR$', 'DSKI$')},
}

# Token comparisons in basic-system-function-dispatch.mjs were checked against
# WebMSX for every token at both dispatch entries. These are dispatch targets;
# they do not prove execution through the rest of the target function.
special_dispatch_targets = {
    'POINT': 0x5803, 'DSKI$': 0x7c3e, 'ATTR$': 0x7c43,
    'VARPTR': 0x4e41, 'USR': 0x4fd5, 'INSTR': 0x68eb,
    'INKEY$': 0x7347, 'STRING$': 0x6829, 'CSRLIN': 0x790a,
    'FN': 0x5040,
}


def addresses(column):
    out = set()
    for first, last in range_re.findall(column):
        first, last = int(first, 16), int(last, 16)
        if first > last:
            raise ValueError(f'Reversed range in {column}')
        out.update(range(first, last + 1))
    for value in single_re.findall(range_re.sub(' ', column)):
        out.add(int(value, 16))
    return out


def table(path):
    for number, line in enumerate(path.read_text().splitlines(), 1):
        cells = [x.strip() for x in line.split('|')[1:-1]]
        if line.startswith('| `') and len(cells) >= 3:
            yield number, cells

registry = []
for line, cells in table(root / 'docs/rom-addresses.md'):
    if '../src/' not in cells[1]:
        continue
    registry.append((line, addresses(cells[0]), set(file_re.findall(cells[1])), cells[2]))
remaining = []
for line, cells in table(root / 'docs/research/remaining-work-index.md'):
    remaining.append((line, addresses(cells[0]), set(file_re.findall(' '.join(cells))),
                      set(task_re.findall(' '.join(cells))), cells[-1]))

writer = csv.writer(sys.stdout, lineterminator='\n')
writer.writerow(['keyword', 'group', 'rom_handler', 'candidate_js', 'js_address_mentioned', 'registry_evidence', 'candidate_tasks', 'status', 'related_open_work'])
for _, cells in table(root / 'docs/research/3444-keyword-handlers.md'):
    if len(cells) != 5:
        continue
    if cells[2] == 'другая запись':
        keyword = cells[0].strip('`')
        group, files, evidence, task, status = special[keyword]
        target = special_dispatch_targets.get(keyword)
        entry = f'${target:04X}' if target is not None else 'Не установлен'
        entry_evidence = ('Переход диспетчера проверен с WebMSX; выполнение обработчика отдельно'
                          if target is not None else 'Точный вход не установлен')
        if target is not None:
            evidence += '; tests/oracle/basic-system-function-dispatch-check.mjs (512 токенов)'
        writer.writerow([keyword, group, entry, files, entry_evidence, evidence, task, status, 'Связанные ограничения: ' + status + '; кандидаты задач: ' + task])
        continue
    if cells[2] not in ('оператор', 'функция'):
        continue
    match = re.fullmatch(r'`\$([0-9A-F]{4})`', cells[4])
    if not match:
        continue
    keyword, group, address = cells[0].strip('`'), cells[2], int(match[1], 16)
    matches = [(line, files, evidence) for line, span, files, evidence in registry if address in span]
    names = set().union(*(files for _, files, _ in matches)) if matches else set()
    tasks = set().union(*(ids for _, span, files, ids, _ in remaining if address in span and names & files)) if names else set()
    # These are explicit plan-level task candidates, not proof of implementation.
    if not tasks and keyword in {'ABS','ATN','COS','EXP','FIX','INT','LOG','SGN','SQR','SIN','TAN'}:
        tasks.add('3449')
    if not tasks and keyword == 'RND':
        tasks.add('3452')
    if not tasks and keyword == 'BEEP':
        tasks.add('3486')
    if not tasks and keyword == 'CLS':
        tasks.add('3473')
    if not tasks and keyword in {'ASC','CHR$','LEN','SPACE$'}:
        tasks.add('3451')
    if keyword in {'CINT','CSNG','CDBL'}:
        tasks.add('3450')
    if not tasks and keyword == 'COLOR':
        tasks.add('3473')
    if not tasks and 'basic-extension-hooks.mjs' in names:
        tasks.add('3505')
        if keyword in {'DSKO$','DSKF','FIELD','KILL','LSET','NAME','RSET'}:
            tasks.update({'3504','3506'})
    # Address overlap alone can attach a neighbouring entry's task. These
    # keywords share dispatch addresses or ranges with distinct operations.
    task_overrides = {
        'BASE': {'3475', '3479'},
        'CALL': {'3445', '3505'},
        'DATA': {'3457', '3467'},
        'REM': {'3457'},
        'ELSE': {'3457', '3465'},
        'LINE': {'3477', '3482'},
        'LPRINT': {'3471', '3477'},
        'READ': {'3467', '3477'},
    }
    if keyword in task_overrides:
        tasks = task_overrides[keyword]
    literals = []
    for name in sorted(names):
        for folder in ('src/rom', 'src/core'):
            path = root / folder / name
            if path.exists() and re.search(r'(?i)0x0*' + f'{address:04x}' + r'(?![0-9a-f])', path.read_text()):
                literals.append(name)
    # Textual presence may be a comment, operand, or unreachable branch.
    literal_evidence = ', '.join(literals) if literals else ('Не найдено текстом' if names else 'Нет кандидата JS')
    evidence = ' / '.join(f'rom-addresses.md:{line}: {text}' for line, _, text in matches)
    if keyword == 'LINE':
        names.add('basic-graphics-line-start.mjs')
        evidence += ' / remaining-work-index.md: 96 этапов и 12 связанных случаев графического LINE; рисование отдельно'
    elif keyword == 'READ':
        names.add('basic-input-assignment.mjs')
        evidence += ' / remaining-work-index.md: 352 общих этапа и READ с подготовленным DATA; устройства и ошибки отдельно'
    status = ('Кандидат по адресу; вход и проверка всей команды не подтверждены' if names else
              'Адрес BIOS; связать с реализацией и проверкой' if address < 0x268c else
              'Не установлено; проверить семантическую реализацию и тесты')
    string_status = {
        'LEN': 'Выборочно: 96 общих LEN/ASC; все строки, хуки и куча не исчерпаны',
        'ASC': 'Выборочно: 96 общих LEN/ASC; все строки, хуки и куча не исчерпаны',
        'CHR$': 'Выборочно: 36 случаев, включая ошибку диапазона; крайние состояния отдельно',
        'LEFT$': 'Выборочно: 240 общих LEFT$/RIGHT$; перекрытия и куча отдельно',
        'RIGHT$': 'Выборочно: 240 общих LEFT$/RIGHT$; перекрытия и куча отдельно',
        'MID$': 'Выборочно: 150 случаев; ошибки и карты памяти отдельно',
        'SPACE$': 'Выборочно: 36 случаев; границы памяти и ошибки отдельно',
        'STR$': 'Выборочно: 68 целых; дробные значения отдельно',
        'VAL': 'Выборочно: по 32 целых и десятичных случая; переполнение и другие форматы отдельно',
        'BIN$': 'Выборочно: 84 общих OCT$/HEX$/BIN$ для целых; крайние значения и куча отдельно',
        'OCT$': 'Выборочно: 84 общих OCT$/HEX$/BIN$ для целых; крайние значения и куча отдельно',
        'HEX$': 'Выборочно: 84 общих OCT$/HEX$/BIN$ для целых; крайние значения и куча отдельно',
        'LIST': 'Выборочно: 20 связанных LIST с заглушками BIOS; реальный вывод и хуки отдельно',
        'LLIST': 'Выборочно: часть 72 этапов LIST/LLIST; принтер и полная цепочка отдельно',
        'DELETE': 'Выборочно: 20 связанных сценариев с заглушками BIOS; сообщения и инициализация отдельно',
        'RENUM': 'Выборочно: 168 этапов аргументов и связанные проверки; полный RENUM и ошибки отдельно',
        'NEW': 'Выборочно: 84 этапа и 84 перекрытия; инициализация и устройства отдельно',
        'AUTO': 'Выборочно: часть 480 общих этапов ERROR/AUTO; полный ввод и ошибки отдельно',
        'LPRINT': 'Общий участок IF/LPRINT; 210 этапов IF не доказывают проверку LPRINT. Печать и принтер отдельно',
        'LINE': 'Общий вход LINE INPUT и графического LINE; 210 этапов LINE INPUT и 96 этапов графики. Ввод и рисование отдельно',
        'DATA': 'Общий поиск следующего оператора проверен; хранение и чтение DATA требуют отдельных сценариев',
        'REM': 'Общий поиск следующего оператора и часть токенизации проверены; крайние случаи требуют дополнительных сценариев',
        'ELSE': 'Общий поиск следующего оператора проверен; условия и вложенные ветви требуют отдельных сценариев',
        'READ': '360 этапов INPUT/READ общие; связанное чтение с подготовленными DATA проверено отдельно, устройства и ошибки остаются',
        'SCREEN': '4 случая SCREEN 0–3: сравнение RAM и регистров до и после BIOS WebMSX; состояние BIOS воспроизводится в JS, VRAM и изображение не сравнивались',
        'COLOR': '2 случая COLOR: сравнение RAM и регистров до и после BIOS WebMSX; состояние BIOS воспроизводится в JS, VRAM и изображение не сравнивались',
    }
    # Direct entry tests and their limits were inspected individually; these
    # statuses are selective evidence, not acceptance of the full statement.
    checked_entries = {
        'CIRCLE': ('Проверен вход и подготовка радиуса; дальнейший разбор и рисование отдельно', 'basic-graphics-circle-start-check.mjs'),
        'DRAW': ('Проверены вход, режим и выбор вектора; рисование и обработка ошибок отдельно', 'basic-graphics-draw-direction-check.mjs'),
        'INP': ('Проверены этапы и подготовленный адрес с перехваченным портом; реальное устройство отдельно', 'basic-small-entries-check.mjs'),
        'LOCATE': ('Проверены этапы и выборочные случаи с BIOS POSIT; VRAM и третий аргумент отдельно', 'basic-locate-check.mjs'),
        'OUT': ('Проверены этапы и подготовленные аргументы с перехваченным портом; реальное устройство отдельно', 'basic-out-wait-check.mjs'),
        'POKE': ('Проверены этапы, выборочные записи и доступ к шине; слоты и ошибки полностью не исчерпаны', 'basic-peek-poke-check.mjs'),
        'PEEK': ('Проверены этапы чтения; полные выражения, слоты и ошибки отдельно', 'basic-peek-poke-check.mjs'),
        'PSET': ('Проверены этапы и выборочные случаи до тестовых видеовызовов; реальное рисование отдельно', 'basic-graphics-pset-check.mjs'),
        'PRESET': ('Проверены этапы и выборочные случаи до тестовых видеовызовов; реальное рисование отдельно', 'basic-graphics-pset-check.mjs'),
        'PAINT': ('Проверены вход и подготовка параметров; заливка и видеовызовы отдельно', 'basic-graphics-paint-start-check.mjs'),
        'TIME': ('Проверены этапы чтения и записи до вызываемых процедур; течение времени отдельно', 'basic-time-csrlin-check.mjs'),
        'VDP': ('Проверены этапы до вызовов BIOS; аппаратный VDP отдельно', 'basic-vdp-access-check.mjs'),
        'VPOKE': ('Проверены этапы и выборочные записи с моделью BIOS/VRAM; режимы и аппаратное поведение отдельно', 'basic-vram-access-check.mjs'),
        'VPEEK': ('Проверены этапы и выборочные чтения с моделью BIOS/VRAM; режимы и аппаратное поведение отдельно', 'basic-vram-access-check.mjs'),
        'WIDTH': ('Проверены этапы и выборочные случаи с BIOS; все состояния экрана и вывод отдельно', 'basic-width-check.mjs'),
        'CONT': ('Проверены этапы восстановления и ошибки отсутствующего состояния; полное продолжение и события отдельно', 'basic-cont-tron-check.mjs'),
        'CLEAR': ('Проверены параметры и верхняя граница памяти; дальнейшая проверка и очистка отдельно', 'basic-clear-setup-check.mjs'),
        'CINT': ('Проверены выбор типа и переход к преобразованию; полное преобразование и ошибки отдельно', 'basic-to-integer-start-check.mjs'),
        'CSNG': ('Проверены выбор преобразования и выборочные присваивания; остальные числовые случаи отдельно', 'basic-to-single-start-check.mjs'),
        'DIM': ('Проверены вход и подготовка поиска массива; создание массива и ошибки отдельно', 'basic-dim-entry-check.mjs'),
        'DEFSTR': ('Проверены этапы объявления типа; обработка символов и полное объявление отдельно', 'basic-default-type-check.mjs'),
        'DEFINT': ('Проверены этапы объявления типа; обработка символов и полное объявление отдельно', 'basic-default-type-check.mjs'),
        'DEFSNG': ('Проверены этапы объявления типа; обработка символов и полное объявление отдельно', 'basic-default-type-check.mjs'),
        'DEFDBL': ('Проверены этапы объявления типа; обработка символов и полное объявление отдельно', 'basic-default-type-check.mjs'),
        'DEF': ('Проверен выбор DEF USR или DEF FN; выполнение определённых функций отдельно', 'basic-def-dispatch-check.mjs'),
        'END': ('Проверены этапы завершения; закрытие каналов и вывод отдельно', 'basic-stop-end-check.mjs'),
        'ERASE': ('Проверены этапы удаления массива; поиск, ошибки и крайние случаи отдельно', 'basic-erase-array-check.mjs'),
        'ERROR': ('Проверены этапы входа; разбор номера и полная обработка ошибки отдельно', 'basic-error-auto-check.mjs'),
        'FRE': ('Проверены этапы и выборочные числовые аргументы; путь сборки строк полностью не проверен', 'basic-free-memory-check.mjs'),
        'RESTORE': ('Проверены этапы и выборочные случаи с номером и без него; крайние состояния отдельно', 'basic-restore-check.mjs'),
        'RESUME': ('Проверены этапы и выборочные программы RESUME NEXT; хуки, ошибки и очистка отдельно', 'basic-resume-check.mjs'),
        'STOP': ('Проверены этапы остановки и сохранения состояния; закрытие каналов и вывод отдельно', 'basic-stop-end-check.mjs'),
        'SWAP': ('Проверены этапы проверки типов и обмена; поиск и копирование переменных отдельно', 'basic-swap-check.mjs'),
        'TRON': ('Проверены этапы включения трассировки; полное отображение трассы отдельно', 'basic-cont-tron-check.mjs'),
        'BASE': ('Проверены этапы до вызываемых процедур; VRAM отдельно', 'basic-base-statement-check.mjs'),
        'BSAVE': ('Проверены этапы параметров и переходов; полная запись на носитель отдельно', 'basic-binary-load-save-check.mjs'),
        'BLOAD': ('Проверены этапы параметров и переходов; полная загрузка с носителя отдельно', 'basic-binary-load-save-check.mjs'),
        'CALL': ('Проверены разбор имени и поиск расширения; внешний вызов и BIOS отдельно', 'basic-call-name-check.mjs'),
        'CLOSE': ('Проверены этапы обхода каналов; фактическое закрытие устройств отдельно', 'basic-close-list-check.mjs'),
        'CLOAD': ('Проверены этапы загрузки и проверки программы; кассетный ввод отдельно', 'basic-cload-check.mjs'),
        'CSAVE': ('Проверены этапы подготовки записи; кассетный вывод отдельно', 'basic-tape-save-check.mjs'),
        'EOF': ('Проверены этапы выбора операции; реальное файловое устройство отдельно', 'basic-file-functions-check.mjs'),
        'FILES': ('Проверены этапы команды; файловое устройство и вывод отдельно', 'basic-file-io-check.mjs'),
        'FPOS': ('Проверены этапы выбора операции; реальное файловое устройство отдельно', 'basic-file-functions-check.mjs'),
        'GET': ('Проверен вход и выбор SPRITE; файловые и графические операции отдельно', 'basic-put-get-entry-check.mjs'),
        'INPUT': ('Проверены этапы входа; ввод, приглашение и присваивание отдельно', 'basic-input-start-check.mjs'),
        'KEY': ('Проверены этапы KEY LIST; вывод и прочие варианты KEY отдельно', 'basic-key-list-check.mjs'),
        'LPOS': ('Проверены этапы позиции и выборочные выражения; печать на принтер отдельно', 'basic-output-position-check.mjs'),
        'LOAD': ('Проверены этапы режимов и флагов; полная загрузка и хуки отдельно', 'basic-load-run-check.mjs'),
        'LFILES': ('Проверены этапы команды; файловое устройство и принтер отдельно', 'basic-file-io-check.mjs'),
        'LOC': ('Проверены этапы выбора операции; реальное файловое устройство отдельно', 'basic-file-functions-check.mjs'),
        'LOF': ('Проверены этапы выбора операции; реальное файловое устройство отдельно', 'basic-file-functions-check.mjs'),
        'MOTOR': ('Проверены этапы до BIOS; устройство и полный путь отдельно', 'basic-motor-sound-check.mjs'),
        'MERGE': ('Проверены этапы режимов и флагов; полное объединение программы и хуки отдельно', 'basic-load-run-check.mjs'),
        'MAX': ('Проверены этапы MAX FILES; закрытие и выделение каналов отдельно', 'basic-max-files-check.mjs'),
        'OPEN': ('Проверены этапы разбора; полное открытие и устройства отдельно', 'basic-open-start-check.mjs'),
        'ON': ('Проверены этапы ON ERROR; другие ветви ON и выполнение обработчика отдельно', 'basic-on-error-check.mjs'),
        'PRINT': ('Проверены начало и выбор аргумента, выборочные сценарии; все форматы и устройства отдельно', 'basic-print-start-check.mjs'),
        'PUT': ('Проверен вход и выбор SPRITE; файловые и графические операции отдельно', 'basic-put-get-entry-check.mjs'),
        'POS': ('Проверены этапы позиции и выборочные выражения; все состояния вывода отдельно', 'basic-output-position-check.mjs'),
        'PDL': ('Проверены этапы до BIOS; реальное устройство и его возврат отдельно', 'basic-pad-pdl-check.mjs'),
        'PAD': ('Проверены этапы до BIOS; реальное устройство и его возврат отдельно', 'basic-pad-pdl-check.mjs'),
        'SPRITE': ('Проверены этапы общей точки входа и SPRITE$; иные ветви SPRITE и VRAM отдельно', 'basic-sprite-pattern-statement-check.mjs'),
        'SAVE': ('Проверены этапы и хуки; полное сохранение и устройство отдельно', 'basic-save-check.mjs'),
        'STICK': ('Проверены этапы и переход в BIOS; реальное устройство и его возврат отдельно', 'basic-stick-trig-check.mjs'),
        'STRIG': ('Проверены этапы и переход в BIOS; реальное устройство и его возврат отдельно', 'basic-stick-trig-check.mjs'),
        'WAIT': ('Проверены этапы с перехваченными портами; ожидание реального устройства отдельно', 'basic-out-wait-check.mjs'),
        'FOR': ('Проверены этапы входа и подготовка цикла; вычисление, ошибки и хуки отдельно', 'basic-for-start-check.mjs'),
        'GOTO': ('Проверены этапы перехода; разбор и поиск строки, ошибки и хуки отдельно', 'basic-gosub-goto-check.mjs'),
        'GO TO': ('Проверены этапы общего входа GOTO; разбор и поиск строки, ошибки и хуки отдельно', 'basic-gosub-goto-check.mjs'),
        'GOSUB': ('Проверены этапы входа и подготовка кадра; стек, ошибки и события отдельно', 'basic-run-gosub-start-check.mjs'),
        'RUN': ('Проверены этапы входа и выборочные подготовленные программы; ввод, устройства и ошибки отдельно', 'basic-run-gosub-start-check.mjs'),
        'IF': ('Проверены этапы входа и выборочные THEN/ELSE; вложенность, типы и хуки отдельно', 'basic-if-check.mjs'),
        'LET': ('Проверены этапы входа и выборочные присваивания; ошибки, память и хуки отдельно', 'basic-let-assignment-check.mjs'),
        'NEXT': ('Проверены этапы поиска FOR и выбора типа; арифметика, ошибки и вложенность отдельно', 'basic-next-start-check.mjs'),
        'RETURN': ('Проверены этапы входа и подготовленные кадры; хуки, слоты и ошибки отдельно', 'basic-return-check.mjs'),
        'SOUND': ('Проверены этапы до BIOS и выборочные обращения к модели PSG; реальное устройство и звук отдельно', 'basic-motor-sound-check.mjs'),
        'PLAY': ('Проверены этапы входа и выборочный путь с моделями BIOS; реальные очереди, IRQ и звук отдельно', 'basic-play-start-check.mjs'),
    }
    if keyword in checked_entries and names:
        status, test = checked_entries[keyword]
        evidence += '; tests/oracle/' + test + ' (сравнение этапов WebMSX; общий набор)'
    if keyword in string_status and names:
        status = string_status[keyword]
    elif keyword in {'BEEP','CLS'} and not names:
        status = 'BIOS: прямой вход ограниченного runtime останавливается; onBios не вызывается'
    elif keyword in {'ABS','ATN','COS','EXP','FIX','INT','LOG','RND','SGN','SQR','SIN','TAN'} and not names:
        status = 'Прямой вход ограниченного runtime: BoundaryError; полная программа и WebMSX не проверены'
        if keyword == 'SIN':
            status = 'WebMSX: токенизированный PRINT SIN(1) дошёл до $29AC; прямые SIN(0), SIN(1), SIN(-1) вернулись. JS останавливается на $29AC; сквозной вывод и сравнение отдельно'
            evidence += ' / sin-webmsx-trace.md; tools/probe-sin-program-webmsx.mjs: вход $29AC; tools/probe-sin-webmsx.mjs: прямые вызовы'
    elif 'basic-extension-hooks.mjs' in names and 0x7c16 <= address <= 0x7c70 and (address - 0x7c16) % 5 == 0:
        status = 'Общий диспетчер расширений; реальный хук и результат команды не подтверждены'
    elif keyword == 'TROFF' and 'trace-off.mjs' in names:
        status = 'Семантический обработчик и выборочный oracle; полная трассировка не подтверждена'
    elif keyword == 'CDBL' and 'basic-numeric-conversion-bridge.mjs' in names:
        status = 'Вход выбора преобразования и этапный oracle; полное преобразование не подтверждено'
    # This is related work for the overlapping section, not automatically a
    # proven limitation of this exact keyword or one of its entry points.
    work = [f'remaining-work-index.md:{line}: {detail}'
            for line, span, files, ids, detail in remaining
            if address in span and names & files and tasks & ids]
    if keyword == 'LINE':
        work.append('remaining-work-index.md: графическое рисование отдельно; #3482, #3475')
    elif keyword == 'READ':
        work.append('remaining-work-index.md: устройства, другие форматы и дескрипторы; #3467, #3477')
    elif keyword in {'ABS','ATN','COS','EXP','FIX','INT','LOG','RND','SGN','SQR','SIN','TAN'} and not names:
        work.append('remaining-work-index.md: подключить ограниченный runtime и проверить результат и ошибки с WebMSX; ' + ', '.join('#' + t for t in sorted(tasks)))
        if keyword == 'SIN':
            work.append('sin-webmsx-trace.md: исследовать наблюдавшиеся вызовы и ветви, затем сравнить с JS; #3446, #3449')
    elif keyword in {'BEEP', 'CLS'} and not names:
        work.append('remaining-work-index.md: передать BIOS-вход из runtime и проверить звук/экран; ' + ', '.join('#' + t for t in sorted(tasks)))
    elif 'basic-extension-hooks.mjs' in names and 0x7c16 <= address <= 0x7c70:
        work.append('remaining-work-index.md: проверить настоящие расширения, слоты и ошибки; ' + ', '.join('#' + t for t in sorted(tasks)))
    related_work = ' / '.join(work) if work else 'Не сопоставлено; уточнить по существующей задаче'
    writer.writerow([keyword, group, f'${address:04X}', ', '.join(sorted(names)), literal_evidence, evidence, ', '.join(sorted(tasks, key=int)), status, related_work])
