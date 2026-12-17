import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from build import ROOT, build
import noise


class YvrNoise(unittest.TestCase):
    def test_published_route_links_and_verified_aggregates(self):
        build()
        output=ROOT/'dist'
        body=(output/noise.ROUTE/'index.html').read_text()
        self.assertIn(noise.ROUTE,(output/'sitemap.xml').read_text())
        for path in ['', 'results', 'results/yvr-airline-fees', 'results/vancouver-airport-passenger-traffic']:
            self.assertIn('yvr-airport-noise/',(output/path/'index.html').read_text())
        self.assertNotIn('{{',body)
        self.assertIn('rel="canonical" href="https://coolcode.ca/terminalpulse/'+noise.ROUTE+'"',body)
        for item in ['1,423','175','1,098','197','297,350','11,404','9,642','53.9','54.5','period=2025#traffic','Figure 8']:
            self.assertIn(item,body)
        self.assertIn('planehere/airport-traffic/?a=169',body)
        self.assertEqual(body.count('report (PDF)'),3)
        self.assertFalse((output/'noise.html').exists())

    def test_totals_and_time_basis(self):
        for k,v in [('runway',0),('movements',1),('individuals',20000),('concerns',None),
                    ('night',300000),('report','https://example.com/2023.pdf'),('year',2024)]:
            source=json.loads(noise.DATA.read_text())
            source['years'][0][k]=v
            with self.assertRaises(ValueError):
                noise.validate(source)

    def test_partial_monitor_duplicate_and_unavailable_annual_value(self):
        for k,v in [('id',6),('id',13),('id',3),('leq',{'2024':56.2}),
                    ('leq',{'2023':50,'2024':None,'2025':50})]:
            source=json.loads(noise.DATA.read_text())
            source['stations'][0][k]=v
            with self.assertRaises(ValueError):
                noise.validate(source)
