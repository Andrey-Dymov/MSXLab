#!/usr/bin/env python3
"""Map keyword table values to operator and function dispatch table entries."""
import argparse
from pathlib import Path
from decode_keywords import decode_keywords


def handler(rom, token):
    if 0x81 <= token <= 0xd8:
        table = 0x392e + (token - 0x81) * 2
        kind = 'оператор'
    elif 1 <= token <= 48:
        table = 0x39de + (token - 1) * 2
        kind = 'функция'
    else:
        return None
    return kind, table, rom[table] | (rom[table + 1] << 8)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('rom', type=Path)
    args = parser.parse_args()
    rom = args.rom.read_bytes()
    print('| Слово | Байт таблицы | Группа | Ячейка диспетчера | Адрес обработчика |')
    print('|---|---|---|---|---|')
    for name, token, _ in decode_keywords(rom):
        entry = handler(rom, token)
        if entry:
            kind, table, address = entry
            print(f'| `{name}` | `${token:02X}` | {kind} | `${table:04X}` | `${address:04X}` |')
        else:
            print(f'| `{name}` | `${token:02X}` | другая запись | — | — |')


if __name__ == '__main__':
    main()
