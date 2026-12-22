import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('inspect_rom', Path(__file__).with_name('inspect_rom.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class SourceIndexTests(unittest.TestCase):
    def test_entries_calls_comments_and_hooks(self):
        source = '''        EXTERN WRTPSG
; Subroutine example
C4001:  CALL NZ,WRTPSG ; CALL BIOS is a comment
J4004:  LD HL,H_TIMI
        JP C4010
C4010:  RET
'''
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'basic.asm.txt'
            path.write_text(source)
            result = module.inspect_file(path)
        self.assertEqual([(x['label'], x['line']) for x in result['labels']],
                         [('C4001', 3), ('J4004', 4), ('C4010', 6)])
        self.assertEqual([(x['target'], x['external'], x['routine_hint']) for x in result['calls']],
                         [('WRTPSG', True, 'C4001'), ('C4010', False, 'C4001')])
        self.assertEqual([(x['hook'], x['owner']) for x in result['hooks']], [('H_TIMI', 'J4004')])
        self.assertEqual(result['labels'][0]['purpose_hint'], 'example')

    def test_real_sources_and_reference_table(self):
        root = Path.home() / 'Documents/Development'
        source = root / 'MSXLab/engines/msx-basic/.local/reference/basic2.asm.txt'
        rom = root / 'MSXStudio/wmsx/src/runtime/sysroms/files/MSX1_PAL.bios'
        result = module.inspect_file(source)
        self.assertIn('C4001', [entry['label'] for entry in result['labels']])
        self.assertTrue(any(x['target'] == 'WRTPSG' and x['external'] for x in result['calls']))
        data = rom.read_bytes()
        self.assertEqual(data[0x392e] | data[0x392f] << 8, 0x63ea)
        self.assertEqual(data[0x39de] | data[0x39df] << 8, 0x6861)


if __name__ == '__main__':
    unittest.main()
