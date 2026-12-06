"""Dated ground rent accounts. Only the matched passenger denominators refresh."""
from datetime import date
from html import escape
import json
from urllib.parse import urlencode

ROUTE='results/airport-ground-rent/'
TITLE='How much rent do Canadian airports pay the federal government?'
DESC='Compare Toronto, Vancouver and Halifax airport ground rent and expense per passenger movement. Try Canada’s six revenue bands and see when the 12% rate applies.'
# 2024 and 2025 expense, CAD thousands. See linked statements of operations.
ACCOUNTS=[
    ('YYZ','Toronto Pearson',223462,236079,'https://cdn.torontopearson.com/-/media/project/pearson/content/corporate/who-we-are/pdfs/Q4%20MDA%20%20Consolidated%20FS%20%20Notes'),
    ('YVR','Vancouver',73629,77984,'https://www.yvr.ca/-/media/yvr/images/2025-annual-report/ilp-pdfs/english/yvr_2025_consolidated-financial-statements_en.pdf'),
    ('YHZ','Halifax Stanfield',11740,12199,'https://halifaxstanfield.ca/wp-content/uploads/2026/05/HIAA_2025_AnnualReport_EN_FINAL.pdf')
]

def cards(web,rows):
    result=[]
    ceiling=max(max(a,b) for _,_,a,b,_ in ACCOUNTS)
    for code,name,previous,current,source in ACCOUNTS:
        row=next(r for r in rows if r[7].startswith('annual-') and r[0].endswith('('+code+')'))
        key=row[7]
        series=json.loads((web/'data/details'/f'{sum(map(ord,key))%257}.json').read_text())[key]
        counts={y:n for y,n,*_ in series}
        bars=[]
        for year,cost in [('2024',previous),('2025',current)]:
            n=counts.get(year)
            query=escape(urlencode(dict(group=row[1],q=code,period=year)))
            ratio=(f'<a href="../../?{query}#traffic">{n:,} movements</a> · <b>${cost*1000/n:.2f} each</b>'
                   if n and n>0 else 'Movement comparison unavailable')
            bars.append(f'<p>{year} · <strong>${cost/1000:.3f} million</strong><span class="rail"><i style="width:{100*cost/ceiling:.2f}%"></i></span>{ratio}</p>')
        result.append(f'<article><small>{code}</small><h3>{name}</h3>{"".join(bars)}<a href="{source}">{code} accounts (PDF)</a></article>')
    return ''.join(result)


def page(web,rows):
    alert=''
    if date.today()>=date(2027,6,1):
        print('::warning::Review new airport accounts and the ground rent schedule.')
        alert='<p>These are historical examples. Check the authorities for newer statements.</p>'
    return (web/'rent.html').read_text().replace('{{CARDS}}',cards(web,rows)).replace('{{REVIEW}}',alert)
