from pathlib import Path
import re
import unittest


class TablesTests(unittest.TestCase):
    def test_operator_types_and_error_messages_in_pal_rom(self):
        root = Path.home() / 'Documents/Development'
        rom = (root / 'MSXStudio/wmsx/src/runtime/sysroms/files/MSX1_PAL.bios').read_bytes()
        symbols = bytes([0xab, 0xf1, 0xad, 0xf2, 0xaa, 0xf3, 0xaf, 0xf4,
                         0xde, 0xf5, 0xdc, 0xfc, 0xa7, 0xe6, 0xbe, 0xee,
                         0xbd, 0xef, 0xbc, 0xf0, 0])
        self.assertEqual(rom[0x3d26:0x3d3b], symbols)
        self.assertEqual(rom[0x3d3b:0x3d47], bytes.fromhex('79 79 7c 7c 7f 50 46 3c 32 28 7a 7b'))
        tables = {
            0x3d47: [0x303a, 0, 0x2f8a, 0x3058, 0x2fb2],
            0x3d51: [0x269a, 0x268c, 0x27e6, 0x289f, 0x37d7, 0x2f83],
            0x3d5d: [0x324e, 0x3257, 0x325c, 0x3267, 0x37c8, 0x2f21],
            0x3d69: [0x3172, 0x3167, 0x3193, 0x4db8, 0x383f, 0x2f4d],
        }
        for start, expected in tables.items():
            actual = [rom[start + i * 2] | (rom[start + i * 2 + 1] << 8) for i in range(len(expected))]
            self.assertEqual(actual, expected, f'table at {start:04X}')
        block = rom[0x3d75:0x3fd2]
        self.assertEqual(block[0], 0)
        self.assertEqual(block.count(0), 36)
        self.assertEqual(block[-1], 0)
        source = (root / 'MSXLab/engines/msx-basic/.local/reference/basic2.asm.txt').read_text().splitlines()
        start = next(i for i, line in enumerate(source) if line.startswith('I3D75:'))
        end = next(i for i, line in enumerate(source) if line.startswith('I3FD2:'))
        messages = []
        for line in source[start:end]:
            match = re.search(r'DEFB\s+"([^"]*)",0', line)
            if match:
                messages.append(match.group(1).encode('ascii') + b'\x00')
        self.assertEqual(len(messages), 35)
        self.assertEqual(block, b'\x00' + b''.join(messages))
        self.assertEqual(rom[0x3fd2:0x3fe2], b' in \x00Ok\r\n\x00Break\x00')

    def test_operator_and_function_pointers_against_listings(self):
        root = Path.home() / 'Documents/Development'
        reference = root / 'MSXLab/engines/msx-basic/.local/reference'
        lines = (reference / 'basic2.asm.txt').read_text().splitlines()
        bios = (reference / 'bios.asm.txt').read_text().splitlines()
        rom = (root / 'MSXStudio/wmsx/src/runtime/sysroms/files/MSX1_PAL.bios').read_bytes()
        symbols = {}
        for line in bios:
            match = re.match(r'^([A-Z][A-Z0-9_]*):\s+.*?;\s*\$([0-9A-Fa-f]{4})\b', line)
            if match:
                symbols[match.group(1)] = int(match.group(2), 16)
        for first, last, start, count in [('I392E:', 'I39DE:', 0x392e, 88),
                                          ('I39DE:', 'I3A3E:', 0x39de, 48)]:
            begin = next(i for i, line in enumerate(lines) if line.startswith(first))
            end = next(i for i, line in enumerate(lines) if line.startswith(last))
            labels = []
            for line in lines[begin:end]:
                match = re.search(r'\bDEFW\s+([A-Z][A-Z0-9_]*)\b', line)
                if match:
                    labels.append(match.group(1))
            self.assertEqual(len(labels), count)
            for index, label in enumerate(labels):
                address = start + index * 2
                actual = rom[address] | (rom[address + 1] << 8)
                if re.fullmatch(r'[CJ][0-9A-F]{4}', label):
                    expected = int(label[1:], 16)
                else:
                    self.assertIn(label, symbols)
                    expected = symbols[label]
                self.assertEqual(actual, expected, f'{label} at {address:04X}')


if __name__ == '__main__':
    unittest.main()
