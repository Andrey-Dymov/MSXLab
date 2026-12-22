from pathlib import Path
import re
import unittest


class TablesTests(unittest.TestCase):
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
