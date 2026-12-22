import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('index_system_symbols', Path(__file__).with_name('index_system_symbols.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class SymbolsTests(unittest.TestCase):
    def test_numeric_definitions_and_comment_exclusion(self):
        symbols = module.definitions(['DEFC JIFFY = $FC9E', 'DEFC H_TIMI = $FD9F', 'DEFC MATH = JIFFY+1'])
        self.assertEqual(symbols['JIFFY'], (0xfc9e, 1))
        self.assertNotIn('MATH', symbols)
        result = module.references(['C1234: LD HL,(JIFFY) ; H_TIMI', 'CALL H_TIMI'], symbols)
        self.assertEqual(result['JIFFY'], [(1, 'C1234')])
        self.assertEqual(result['H_TIMI'], [(2, 'C1234')])

    def test_selected_original_addresses(self):
        path = Path.home() / 'Documents/Development/MSXLab/engines/msx-basic/.local/reference/const.def.txt'
        symbols = module.definitions(path.read_text().splitlines())
        self.assertEqual(symbols['INTVAL'][0], 0xfca0)
        self.assertEqual(symbols['INTCNT'][0], 0xfca2)
        self.assertEqual(symbols['JIFFY'][0], 0xfc9e)
        self.assertEqual(symbols['H_TIMI'][0], 0xfd9f)


if __name__ == '__main__':
    unittest.main()
