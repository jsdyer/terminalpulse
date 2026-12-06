from pathlib import Path
import json
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from build import ROOT, build
import yvr


class FeeTests(unittest.TestCase):
    def test_linked_indexable_question_and_annual_context(self):
        build()
        site=ROOT/'dist'
        html=(site/yvr.ROUTE/'index.html').read_text()
        self.assertIn(yvr.ROUTE,(site/'sitemap.xml').read_text())
        for route in ['','results','results/vancouver-airport-passenger-traffic','results/busiest-canadian-airports']:
            self.assertIn('yvr-airline-fees/',(site/route/'index.html').read_text())
        self.assertIn('rel="canonical" href="https://coolcode.ca/terminalpulse/'+yvr.ROUTE+'"',html)
        self.assertNotIn('{{',html)
        for fact in ['$554.58','$582.23','227.5','77.984','66.101','period=2025#traffic']:
            self.assertIn(fact,html)
        self.assertTrue((site/'yvr-model.mjs').is_file())

    def test_changed_or_unavailable_document_warns_and_keeps_values(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder=Path(tmp)
            other=folder/'other.pdf'
            other.write_bytes(b'%PDF-1.4 changed')
            class Source:
                def get(self,name,url):
                    if name=='yvr-accounts.pdf':
                        raise TimeoutError()
                    return other
            with patch('builtins.print'):
                yvr.check_documents(Source(),folder/'data')
            cfg=json.loads((ROOT/'web/yvr.json').read_text())
            warning=yvr.checks(folder,cfg)
            self.assertIn('2026 PDF changed',warning)
            self.assertIn('accounts PDF could not be verified',warning)
