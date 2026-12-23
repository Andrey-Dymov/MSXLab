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
    remaining.append((addresses(cells[0]), set(file_re.findall(' '.join(cells))), set(task_re.findall(' '.join(cells)))))

writer = csv.writer(sys.stdout, lineterminator='\n')
writer.writerow(['keyword', 'group', 'rom_handler', 'candidate_js', 'js_address_mentioned', 'registry_evidence', 'candidate_tasks', 'status'])
for _, cells in table(root / 'docs/research/3444-keyword-handlers.md'):
    if len(cells) != 5:
        continue
    if cells[2] == 'другая запись':
        writer.writerow([cells[0].strip('`'), 'другая запись', 'Не установлен', '', 'Нет кандидата JS', '', '3443', 'Токен есть в ROM; роль, обработчик и проверка требуют классификации'])
        continue
    if cells[2] not in ('оператор', 'функция'):
        continue
    match = re.fullmatch(r'`\$([0-9A-F]{4})`', cells[4])
    if not match:
        continue
    keyword, group, address = cells[0].strip('`'), cells[2], int(match[1], 16)
    matches = [(line, files, evidence) for line, span, files, evidence in registry if address in span]
    names = set().union(*(files for _, files, _ in matches)) if matches else set()
    tasks = set().union(*(ids for span, files, ids in remaining if address in span and names & files)) if names else set()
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
    if not tasks and keyword in {'CINT','CSNG','CDBL'}:
        tasks.add('3450')
    if not tasks and keyword == 'COLOR':
        tasks.add('3473')
    if not tasks and 'basic-extension-hooks.mjs' in names:
        tasks.add('3505')
        if keyword in {'DSKO$','DSKF','FIELD','KILL','LSET','NAME','RSET'}:
            tasks.update({'3504','3506'})
    literals = []
    for name in sorted(names):
        for folder in ('src/rom', 'src/core'):
            path = root / folder / name
            if path.exists() and re.search(r'(?i)0x0*' + f'{address:04x}' + r'(?![0-9a-f])', path.read_text()):
                literals.append(name)
    # Textual presence may be a comment, operand, or unreachable branch.
    literal_evidence = ', '.join(literals) if literals else ('Не найдено текстом' if names else 'Нет кандидата JS')
    evidence = ' / '.join(f'rom-addresses.md:{line}: {text}' for line, _, text in matches)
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
    }
    if keyword in string_status and names:
        status = string_status[keyword]
    elif keyword in {'BEEP','CLS'} and not names:
        status = 'BIOS: прямой вход ограниченного runtime останавливается; onBios не вызывается'
    elif keyword in {'ABS','ATN','COS','EXP','FIX','INT','LOG','RND','SGN','SQR','SIN','TAN'} and not names:
        status = 'Прямой вход ограниченного runtime: BoundaryError; полная программа и WebMSX не проверены'
    elif 'basic-extension-hooks.mjs' in names and 0x7c16 <= address <= 0x7c70 and (address - 0x7c16) % 5 == 0:
        status = 'Общий диспетчер расширений; реальный хук и результат команды не подтверждены'
    elif keyword == 'TROFF' and 'trace-off.mjs' in names:
        status = 'Семантический обработчик и выборочный oracle; полная трассировка не подтверждена'
    elif keyword == 'CDBL' and 'basic-numeric-conversion-bridge.mjs' in names:
        status = 'Вход выбора преобразования и этапный oracle; полное преобразование не подтверждено'
    writer.writerow([keyword, group, f'${address:04X}', ', '.join(sorted(names)), literal_evidence, evidence, ', '.join(sorted(tasks, key=int)), status])
