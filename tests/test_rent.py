import sys
from pathlib import Path
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from build import ROOT, build
import rent

class RentTests(unittest.TestCase):
    def test_rent(self):
        build()
        site=ROOT/'dist'
        html=(site/rent.ROUTE/'index.html').read_text()
        self.assertIn(rent.ROUTE,(site/'sitemap.xml').read_text())
        self.assertIn('rel="canonical" href="https://coolcode.ca/terminalpulse/'+rent.ROUTE+'"',html)
        self.assertNotIn('{{',html)
        self.assertEqual(html.count('movements</a>'),6)
        for _,_,previous,current,source in rent.ACCOUNTS:
            self.assertIn(source,html)
            for amount in (previous,current):
                self.assertIn(f'${amount/1000:.3f} million',html)
