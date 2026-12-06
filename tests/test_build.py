import json
from pathlib import Path
import sys
import unittest
import xml.etree.ElementTree as ET
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from build import ROOT,build,match

class PublicationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):build()

    def test_shortlist_uses_one_recent_window_and_recomputes_for_new_airports(self):
        from rankings import annual_shortlist
        rule=dict(minimumMovements=50000,windowYears=5,positiveYears=4)
        archive={
            'one-gap':[['2025',50000],['2023',1],['2022',1],['2021',1]],
            'small':[['2025',49999],['2024',1],['2023',1],['2022',1]],
            'sparse':[['2025',90000],['2024',0],['2023',None],['2022',1],['2021',1],['2020',1]],
            'old':[[str(y),90000] for y in range(2017,2022)],
        }
        def result():
            return annual_shortlist([[None]*7+[key] for key in archive],archive,rule)
        self.assertEqual(result()['keys'],['one-gap'])
        archive['new']=[[str(y),70000] for y in range(2021,2026)]
        self.assertEqual(result()['keys'],['one-gap','new'])
        archive['new'].append(['2026',70000])
        self.assertEqual(result()['keys'],['new'])
        self.assertEqual(result()['start'],2022)

    def test_real_examples_are_canonical_and_linked(self):
        cfg=json.loads((ROOT/'web/config.json').read_text())
        urls=[n.text for n in ET.parse(ROOT/'dist/sitemap.xml').findall('./{*}url/{*}loc')]
        base='https://coolcode.ca/'+cfg['id']+'/'
        for page in cfg['pages']:
            path='results/'+page['slug']+'/'
            self.assertIn(base+path,urls)
            html=(ROOT/'dist'/path/'index.html').read_text()
            self.assertIn('rel="canonical" href="'+base+path+'"',html)
            self.assertIn('<tbody><tr>',html)
            self.assertIn(base+path,(ROOT/'dist/index.html').read_text())
        self.assertFalse('{{' in (ROOT/'dist/index.html').read_text())

    def test_saved_airport_charts_link_each_bar_to_a_specific_history_period(self):
        html=(ROOT/'dist/results/vancouver-airport-passenger-traffic/index.html').read_text()
        self.assertEqual(html.count('class="saved-chart"'),2)
        self.assertIn('period=2019#traffic',html)
        self.assertIn('period=2019-01#traffic',html)
        self.assertIn('class="rank-count"',(ROOT/'dist/results/busiest-canadian-airports/index.html').read_text())

    def test_shards_cover_the_capture_and_are_nonempty(self):
        data=ROOT/'web/data'; index=json.loads((data/'index.json').read_text())
        self.assertEqual(index['count'],sum(g['count'] for g in index['groups']))
        for group in index['groups']:
            rows=json.loads((data/group['file']).read_text())
            self.assertTrue(rows)
            self.assertTrue(all(row[1]==group['label'] for row in rows))

    def test_dataset_provenance(self):
        from re import search
        page=(ROOT/'dist/index.html').read_text()
        data=json.loads(search(r'<script type="application/ld\+json">(.*?)</script>',page).group(1))
        ds=next(x for x in data['@graph'] if x['@type']=='Dataset')
        self.assertEqual(ds['creator']['@type'],'Organization')
        self.assertTrue(ds['license'].startswith('https://') and ds['isBasedOn'])

    def test_ranking_keeps_reference_periods_and_ties_separate(self):
        from rankings import by_period
        rows = [[name, 'Annual', 'ON', '', '', '', '', name] for name in 'ABC']
        records = {'A':[['2025', 12],['2024', 15]], 'B':[['2024',15]], 'C':[['2024',0], ['2025',None]]}
        rankings = by_period(rows, records)
        self.assertEqual(rankings['2025'], [[1,'A','ON',12]])
        self.assertEqual([r[0] for r in rankings['2024']], [1,1,3])
        for spec in json.loads((ROOT/'web/config.json').read_text())['rankings']:
            path = 'results/'+spec['slug']+'/'
            page = (ROOT/'dist'/path/'index.html').read_text()
            self.assertIn(path, (ROOT/'dist/sitemap.xml').read_text())
            self.assertIn('ranked first with', page)
            self.assertIn('<tbody id="ranked"><tr>', page)

    def test_airport_years_feed_matches_actual_historical_counts(self):
        feed=json.loads((ROOT/'dist/airport-years.json').read_text())
        self.assertEqual(feed['schema_version'],1)
        config=json.loads((ROOT/'web/config.json').read_text())
        data=ROOT/'web/data'
        histories={}
        for p in (data/'details').glob('*.json'):
            histories.update(json.loads(p.read_text()))
        series=next(s for s in config['series'] if s['key']=='annual')
        self.assertEqual(feed['source'],series['url'])
        self.assertEqual(set(feed['airports']),set(config['airportCodes'].values()))
        for code,obj in feed['airports'].items():
            name=obj['name'].removesuffix(' ('+code+')')
            key='annual-'+name+', '+obj['province']
            self.assertEqual(obj['years'],{d:n for d,n,*_ in histories[key] if n is not None})
        html=(ROOT/'dist/results/halifax-airport-passenger-traffic/index.html').read_text()
        self.assertIn('/records/halifax-stanfield-airport/',html)
        self.assertIn('/records/a15h0002/',html)
