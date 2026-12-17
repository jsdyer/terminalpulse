"""A small manual selection of annual public facts. No WebTrak access or report mirror."""
from datetime import date
from html import escape
import json
from pathlib import Path
from urllib.parse import urlencode

ROUTE='results/yvr-airport-noise/'
TITLE='Did aircraft movements and noise concerns change together at YVR?'
DESC=('Compare annual aircraft movements, overnight runway activity, community sound levels, '
      'noise concerns and the number of people reporting them at Vancouver International Airport.')
DATA=Path(__file__).with_name('noise.json')
ROOT='https://www.yvr.ca/-/media/yvr/documents/noise-documents/annual-noise-reports/'


def validate(data):
    records=data['years']
    years=[r['year'] for r in records]
    if years!=[2023,2024,2025] or date.fromisoformat(data['reviewed'])<date(2026,4,1):
        raise ValueError('Review noise report coverage and the printed page references')
    for r in records:
        if set(r)!={'year','report','other','movements','runway','night','concerns','individuals'}:
            raise ValueError('Unexpected noise field')
        if any(type(v) is not int or v<0 for k,v in r.items() if k!='report'):
            raise ValueError('Invalid annual count')
        if (r['movements']!=r['runway']+r['other'] or not 0<r['night']<=r['runway'] or
                not 0<r['individuals']<=r['concerns']):
            raise ValueError('Annual counts disagree')
        url=r['report']
        if not (url.startswith(ROOT) and url.endswith('.pdf') and str(r['year']) in url):
            raise ValueError('Noise report year or source changed')
    ids=set()
    for station in data['stations']:
        n=station['id']
        if type(n) is not int or n<=0 or n in ids or n in {6,13} or not station['place'].strip():
            raise ValueError('Missing, duplicate or discontinued monitor')
        ids.add(n)
        levels=station['leq']
        if (set(levels)!=set(map(str,years)) or
                any(type(x) not in (float,int) or not 45<=x<=65 for x in levels.values())):
            raise ValueError('Annual monitor coverage or chart scale needs review')
    if not ids:
        raise ValueError('No monitors')


def page(web, rows):
    data=json.loads(DATA.read_text())
    validate(data)
    yvr=next(r for r in rows if r[0]=='Vancouver International (YVR)' and r[7].startswith('annual-'))
    key=yvr[7]
    plane_id=json.loads((web/'config.json').read_text())['planeHere'][key.removeprefix('annual-')]
    if not plane_id.isdigit():
        raise ValueError('Check YVR aircraft movement link')
    history=json.loads((web/'data/details'/f'{sum(map(ord,key))%257}.json').read_text())[key]
    periods={year for year,n,*_ in history if n is not None}
    def year_label(year):
        if str(year) not in periods:
            return str(year)
        query=urlencode(dict(group=yvr[1],q='YVR',period=year))
        return f'<a href="../../?{escape(query)}#traffic">{year}</a>'
    reports=[]
    cells=[]
    for row in data['years']:
        year=row['year']
        reports.append(f'<a href="{escape(row["report"])}" referrerpolicy="no-referrer">{year} report (PDF)</a>')
        cells.append(f'<tr><th scope="row">{year_label(year)}</th>'+
                     ''.join(f'<td>{row[key]:,}</td>' for key in ['movements','runway','night','concerns','individuals'])+'</tr>')
    headings=''.join(f'<th scope="col">{r["year"]}</th>' for r in data['years'])
    sound=[]
    for site in data['stations']:
        values=''.join(f'<td>{site["leq"][str(r["year"])]:.1f}</td>' for r in data['years'])
        sound.append(f'<tr><th scope="row">{escape(site["place"])} · {site["id"]}</th>{values}</tr>')
    payload=json.dumps(data,ensure_ascii=True).replace('<',r'\u003c')
    values={'AIRPORT':plane_id,'TITLE':TITLE,'SIGNALS':payload,'REPORTS':' · '.join(reports),
            'REVIEW':data['reviewed'],'ANNUAL':''.join(cells),'YEARS':headings,'SOUND':''.join(sound)}
    html=(web/'noise.html').read_text()
    for token,value in values.items():
        html=html.replace('{{'+token+'}}',value)
    return html
