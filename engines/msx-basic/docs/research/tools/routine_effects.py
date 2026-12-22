#!/usr/bin/env python3
"""Create a conservative static index of explicit memory and port references."""
import argparse
import collections
from pathlib import Path
import re

LABEL = re.compile(r'^([CJ])([0-9A-F]{4}):')
MEMORY = re.compile(r'\(([^()]*)\)')
MNEMONIC = re.compile(r'^\s*(?:[A-Z][0-9A-F]{4}:\s*)?([A-Za-z]+)\s*(.*)$')


def collect(lines):
    groups = collections.defaultdict(lambda: {'writes': set(), 'reads': set(), 'ports': set()})
    owner = None
    for number, line in enumerate(lines, 1):
        if label := LABEL.match(line):
            if label.group(1) == 'C':
                owner = 'C' + label.group(2)
        if owner is None:
            continue
        code = line.partition(';')[0]
        if not (instruction := MNEMONIC.match(code)):
            continue
        operation, operands = instruction.group(1).upper(), instruction.group(2).strip()
        if operation in ('DEFB', 'DEFW', 'DEFM', 'DB', 'DW', 'DM'):
            continue
        if operation in ('IN', 'OUT'):
            groups[owner]['ports'].add(f'{operation} {operands}')
        elif operation in ('LD', 'INC', 'DEC', 'SET', 'RES', 'RLC', 'RRC', 'RL', 'RR', 'SLA', 'SRA', 'SRL'):
            destination = operands.split(',', 1)[0].strip()
            for match in MEMORY.finditer(operands):
                target = match.group(1).strip()
                if match.group(0) == destination:
                    groups[owner]['writes'].add(target)
                    if operation != 'LD':
                        groups[owner]['reads'].add(target)
                else:
                    groups[owner]['reads'].add(target)
        else:
            for match in MEMORY.finditer(operands):
                groups[owner]['reads'].add(match.group(1).strip())
    return groups


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('listing', type=Path)
    parser.add_argument('start', type=lambda value: int(value, 16))
    parser.add_argument('end', type=lambda value: int(value, 16))
    args = parser.parse_args()
    result = collect(args.listing.read_text().splitlines())
    print('| Предыдущая C-метка | Явное чтение | Явная запись | Прямые порты |')
    print('|---|---|---|---|')
    for owner, effects in sorted(result.items()):
        if args.start <= int(owner[1:], 16) <= args.end:
            row = ['; '.join(sorted(effects[k])).replace('|', '/') or '—' for k in ('reads', 'writes', 'ports')]
            print(f'| `{owner}` | {row[0]} | {row[1]} | {row[2]} |')


if __name__ == '__main__':
    main()
