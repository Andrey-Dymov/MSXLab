#!/usr/bin/env python3
"""Index source references to numerically defined MSX system symbols."""
import argparse
import collections
from pathlib import Path
import re

DEFINITION = re.compile(r'^\s*DEFC\s+([A-Z][A-Z0-9_]*)\s*=\s*\$([0-9A-Fa-f]{1,4})\s*(?:;.*)?$')
WORD = re.compile(r'\b[A-Z][A-Z0-9_]*\b')
LABEL = re.compile(r'^([A-Z][0-9A-F]{4}):')


def definitions(lines):
    result = {}
    for number, line in enumerate(lines, 1):
        if match := DEFINITION.match(line):
            name, address = match.groups()
            result[name] = (int(address, 16), number)
    return result


def references(lines, symbols):
    result = collections.defaultdict(list)
    owner = None
    for number, line in enumerate(lines, 1):
        code = line.partition(';')[0]
        if label := LABEL.match(code):
            owner = label.group(1)
        for name in set(WORD.findall(code)) & symbols.keys():
            result[name].append((number, owner))
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('constants', type=Path)
    parser.add_argument('listings', nargs='+', type=Path)
    args = parser.parse_args()
    symbols = definitions(args.constants.read_text().splitlines())
    usage = collections.defaultdict(list)
    for listing in args.listings:
        for name, entries in references(listing.read_text().splitlines(), symbols).items():
            usage[name].extend((listing.name.removesuffix('.txt'), line, owner) for line, owner in entries)
    base = 'https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/'
    print('| Символ | Адрес | Прямые упоминания в исходниках |')
    print('|---|---|---|')
    for name in sorted(usage, key=lambda key: (symbols[key][0], key)):
        address, line = symbols[name]
        links = ', '.join(f'[{filename}:{number}]({base}{filename}#L{number}) ({owner or "—"})'
                          for filename, number, owner in usage[name])
        print(f'| [{name}]({base}const.def#L{line}) | `${address:04X}` | {links} |')


if __name__ == '__main__':
    main()
