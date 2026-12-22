import sys
from pathlib import Path
import unittest
sys.path.insert(0, str(Path(__file__).parent))
from decode_keywords import decode_keywords
from map_keyword_handlers import handler


class HandlerMapTests(unittest.TestCase):
    def test_selected_original_keyword_handlers(self):
        rom = (Path.home() / 'Documents/Development/MSXStudio/wmsx/src/runtime/sysroms/files/MSX1_PAL.bios').read_bytes()
        tokens = {name: token for name, token, _ in decode_keywords(rom)}
        self.assertEqual(handler(rom, tokens['PRINT']), ('оператор', 0x394e, 0x4a24))
        self.assertEqual(handler(rom, tokens['GOTO']), ('оператор', 0x393e, 0x47e8))
        self.assertEqual(handler(rom, tokens['PLAY']), ('оператор', 0x39ae, 0x73e5))
        self.assertEqual(handler(rom, tokens['ABS']), ('функция', 0x39e8, 0x2e82))
        self.assertIsNone(handler(rom, tokens['AND']))


if __name__ == '__main__':
    unittest.main()
