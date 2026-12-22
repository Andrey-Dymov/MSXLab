#!/usr/bin/env python3
"""Read the MSX1 keyword table directly from the selected PAL ROM."""
import argparse
import hashlib
from pathlib import Path

ROM_SHA1 = 'e998f0c441f4f1800ef44e42cd1659150206cf79'


def decode_keywords(rom):
    if len(rom) != 32768 or hashlib.sha1(rom).hexdigest() != ROM_SHA1:
        raise ValueError('Unexpected MSX1 PAL BIOS')
    entries = []
    for index in range(26):
        letter = chr(ord('A') + index)
        position = rom[0x3a3e + index * 2] | (rom[0x3a3f + index * 2] << 8)
        if not 0x3a72 <= position < 0x3d26:
            raise ValueError(f'Invalid keyword pointer for {letter}')
        while rom[position]:
            start = position
            suffix = []
            while True:
                if position >= 0x3d26:
                    raise ValueError(f'Unterminated keyword for {letter}')
                value = rom[position]
                position += 1
                suffix.append(chr(value & 0x7f))
                if value & 0x80:
                    break
            if position >= 0x3d26:
                raise ValueError(f'Missing keyword token for {letter}')
            entries.append((letter + ''.join(suffix), rom[position], start))
            position += 1
    return entries


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('rom', type=Path)
    args = parser.parse_args()
    print('| Адрес | Ключевое слово | Байт из таблицы |')
    print('|---|---|---|')
    for name, token, address in decode_keywords(args.rom.read_bytes()):
        print(f'| `${address:04X}` | `{name}` | `${token:02X}` |')


if __name__ == '__main__':
    main()
