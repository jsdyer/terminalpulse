import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from pace import preview


class PaceTests(unittest.TestCase):
    def test_offline_answer_and_another_airport_at_leap_day(self):
        web = ROOT/'web'
        config = json.loads((web/'config.json').read_text())
        self.assertIn('February 2026 averaged 54,530.9 a day (1,526,865 over 28 days)', preview(web, config))
        config['paceExample'] = dict(code='YVR',month='2024-02')
        result = preview(web, config)
        self.assertIn('Vancouver International', result)
        self.assertIn('over 29 days', result)
        config['paceExample']['month'] = '2000-01'
        with self.assertRaisesRegex(ValueError,'consecutive'):
            preview(web, config)
