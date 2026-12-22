import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('routine_effects', Path(__file__).with_name('routine_effects.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class EffectsTests(unittest.TestCase):
    def test_explicit_references_and_branch_ownership(self):
        lines = ['C4001: LD A,(HL) ; LD (FAKE),A', 'J4002: LD (VAR),HL',
                 '  INC (HL)', '  OUT (C),A', '  IN A,(C)', 'C4010: DEFW C4001',
                 '  LD A,(IX+1)']
        groups = module.collect(lines)
        self.assertEqual(groups['C4001']['reads'], {'HL'})
        self.assertEqual(groups['C4001']['writes'], {'HL', 'VAR'})
        self.assertEqual(groups['C4001']['ports'], {'OUT (C),A', 'IN A,(C)'})
        self.assertEqual(groups['C4010']['reads'], {'IX+1'})
        self.assertNotIn('FAKE', groups['C4001']['writes'])


if __name__ == '__main__':
    unittest.main()
