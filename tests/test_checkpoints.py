import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from checkpoints import screening_rows, preserve_coverage, EXTRA, COMBINED

CONFIG = json.loads((ROOT / 'web/config.json').read_text())
MONTHLY = next(s for s in CONFIG['series'] if s['key'] == 'monthly')


class ScreeningTests(unittest.TestCase):
    def test_each_published_passenger_row_matches_all_four_fields(self):
        web = ROOT / 'web/data'
        source = json.loads((web / 'checkpoints.json').read_text())
        self.assertEqual(source['columns'], MONTHLY['measures'] + EXTRA)
        self.assertRegex(source['sha256'], r'^[a-f0-9]{64}$')
        expected = {k.removeprefix('monthly-'): {d: cols for d, *cols in history}
                    for file in (web / 'details').glob('*.json')
                    for k, history in json.loads(file.read_text()).items()
                    if k.startswith('monthly-')}
        self.assertEqual({geo: {d: row[:4] for d, row in records.items()}
                          for geo, records in source['airports'].items()}, expected)
        self.assertTrue(all(geo.rsplit(', ',1)[0] in CONFIG['airportCodes'] for geo in expected))
        for records in source['airports'].values():
            for p,d,u,i,n,t in records.values():
                self.assertEqual(p+n,t)
                if None not in (d,u,i):
                    self.assertEqual(p,d+u+i)

    def test_reject_invalid_partial_duplicate_and_disappearing_records(self):
        rows = [dict(GEO='New Field, Alberta',REF_DATE='2026-01', UOM='Number', SCALAR_FACTOR='units',
                     VALUE=str(n), **{'Screened traffic':label})
                for label,n in zip(MONTHLY['measures'] + EXTRA,[75,50,0,25,15,90],strict=True)]
        aggregate = [{**row, 'GEO':COMBINED} for row in rows]
        rows += aggregate
        complete = screening_rows(rows,MONTHLY)
        self.assertEqual(screening_rows(reversed(rows),MONTHLY),complete)
        partial = screening_rows(rows[:2]+rows[3:],MONTHLY)
        self.assertIsNone(partial['New Field, Alberta']['2026-01'][2])
        for broken in [rows[:-1],rows+rows[:1], rows[:6], rows[6:],
                       rows+[{**r,'GEO':'Second Field, Quebec'} for r in rows[:6]],rows[:1]+[{**rows[1],'VALUE':'49'}]+rows[2:],
                       rows[:-1]+[{**rows[-1],'VALUE':'91'}],rows[:-1]+[{**rows[-1],'UOM':'kg'}],[]]:
            with self.assertRaises(ValueError):
                screening_rows(broken,MONTHLY)
        for lost in [partial,{}, {'New Field, Alberta':{}}]:
            with self.assertRaises(ValueError):
                preserve_coverage(lost,complete)
