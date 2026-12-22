"""Check selected annotated boundary entry points against the local PAL ROM."""
import os
import unittest
from pathlib import Path


class HardwareBoundaryBytes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = os.environ.get("MSX_BASIC_ROM_PATH")
        if not path:
            raise unittest.SkipTest("set MSX_BASIC_ROM_PATH to the MSX1 PAL ROM")
        cls.rom = Path(path).read_bytes()

    def test_selected_entry_points(self):
        expected = {
            0x73CA: "cd 1c 52 fe 0e d2 5a 47 f5 cf 2c cd 1c 52 f1 fe 07 20 04 cb b3 cb fb c3 93 00",
            0x79CC: "cd c0 ff fe 2c 28 17 cd 1c 52 fe 04 d2 5a 47 e5 cd 5f 00",
            0x7900: "d7 e5 2a 9e fc cd 36 32 e1 c9",
            0x7911: "cf ef cd 2f 54 ed 53 9e fc c9",
            0x0C3C: "e5 d5 c5 f5 d9 08 e5 d5 c5 f5 fd e5 dd e5 cd 9a fd db 99 a7 f2 02 0d cd 9f fd",
        }
        for address, encoded in expected.items():
            with self.subTest(address=hex(address)):
                data = bytes.fromhex(encoded)
                self.assertEqual(self.rom[address:address + len(data)], data)
