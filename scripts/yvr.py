"""Reviewed airport charges and accounts. Weekly PDF checks never import rates."""
from datetime import datetime, timezone
from hashlib import sha256
from html import escape
from http.client import HTTPException
import json
from pathlib import Path
from urllib.parse import urlencode
from store_data import dump

WEB = Path(__file__).resolve().parents[1] / 'web'
ROUTE = 'results/yvr-airline-fees/'
TITLE = 'How much do airlines pay to land at Vancouver airport?'
DESCRIPTION = ('Calculate YVR landing, gate, aircraft parking and passenger charges. Compare fee schedules and see '
               'how much Vancouver Airport Authority earns from landings and pays in federal ground rent.')


def check_documents(source, stage):
    cfg = json.loads((WEB / 'yvr.json').read_text())
    documents = {year: (v['url'], v['sha256']) for year, v in cfg['schedulesCents'].items()}
    documents['accounts'] = cfg['statement'], cfg['statementHash']
    statuses = {}
    for key, (url, expected) in documents.items():
        try:
            pdf = source.get(f'yvr-{key}.pdf', url).read_bytes()
            status = ('matched' if sha256(pdf).hexdigest() == expected else 'changed') if pdf.startswith(b'%PDF-') else 'unavailable'
        except (OSError, HTTPException, ValueError, EOFError):
            status = 'unavailable'
        if status != 'matched':
            print(f'::warning::YVR {key} PDF {status}. Review {url} before revising the dated examples.')
        statuses[key] = {'status': status, 'reviewedHash': expected}
    dump(stage / 'yvr-checks.json', dict(date=str(datetime.now(timezone.utc).date()), documents=statuses))


def checks(web, cfg):
    path = web / 'data/yvr-checks.json'
    check = json.loads(path.read_text()) if path.exists() else {}
    warnings = []
    hashes = {y:v['sha256'] for y,v in cfg['schedulesCents'].items()}
    hashes['accounts'] = cfg['statementHash']
    for key, digest in hashes.items():
        record = check.get('documents', {}).get(key, {})
        state = record.get('status') if record.get('reviewedHash') == digest else None
        if state != 'matched':
            warnings.append(key+' PDF '+('changed' if state=='changed' else 'could not be verified'))
    date = escape(check.get('date','unavailable'))
    if warnings:
        return f'<p class="fee-warning">Document check ({date}) · {escape(". ".join(warnings))}. The figures below retain the manually reviewed editions. Check the current schedules before relying on a price.</p>'
    return f'<p><small>Reviewed PDFs matched on {date}. New editions need separate review.</small></p>'


def accounts(web, cfg, rows):
    row = next(x for x in rows if x[0]=='Vancouver International (YVR)' and x[7].startswith('annual-'))
    key = row[7]
    history = json.loads((web / 'data/details' / f'{sum(map(ord,key))%257}.json').read_text())[key]
    passengers = {d:n for d,n,*_ in history}
    data = cfg['accountsMillionsCAD']
    years = sorted(data)
    headings = ''.join(f'<th scope="col">{y}</th>' for y in years)
    counts = ''
    for year in years:
        query = urlencode(dict(group=row[1],q='YVR',period=year))
        n = passengers.get(year)
        counts += f'<td><a href="../../?{escape(query)}#traffic">{n:,}</a></td>' if n is not None else '<td>Unavailable</td>'
    labels = [('landing','Landing fee revenue'),('terminal','Terminal fee revenue'),
              ('improvements','Main terminal improvement fee revenue'),('eligible','Eligible main terminal capital spending'),
              ('lease','Federal ground lease expense'),('revenue','Total consolidated revenue'),
              ('result','Excess or shortfall of revenue over expenses')]
    body = ''
    for k,label in labels:
        cells = ''.join(f'<td>{data[y][k]:,}</td>' for y in years)
        body += f'<tr><th scope="row">{label}</th>{cells}</tr>'
    last = years[-1]
    d = data[last]
    return f'''<section id="accounts"><p class="code">Vancouver Airport Authority · Annual accounts</p>
<h2>How much does YVR make, and who collects rent?</h2>
<p>In {last} the authority recorded <strong>${d["landing"]:,} million in landing fees</strong>. Its own ground lease expense under the agreement with the Government of Canada was <strong>${d["lease"]:,} million</strong>. <a href="../airport-ground-rent/">Try the six federal rent bands and compare Toronto and Halifax</a>. The expense can differ from cash paid that year.</p>
<div class="scroll" tabindex="0" role="region" aria-label="Vancouver airport annual comparison"><table><caption>Calendar years · Money in millions of Canadian dollars</caption>
<thead><tr><th scope="col">Measure</th>{headings}</tr></thead><tbody><tr><th scope="row">Passenger movements (count)</th>{counts}</tr>{body}</tbody></table></div>
<p>The authority collects main terminal improvement fees for eligible capital projects. The main terminal revenue figure excludes the South Terminal facility charge. Collections and construction spending can fall in different years. Selected rows overlap with the consolidated totals, so do not add them together. A negative result means expenses exceeded revenue.</p>
<p>Select a passenger count for its Statistics Canada history. Movements include both arrivals and departures. Multiplying this total by a departure fee would overstate the number charged. The annual figures come directly from published records.</p>
<p><a href="{escape(cfg['statement'])}">YVR consolidated statements (PDF)</a> · Statement of operations and notes 15 and 17(a). <a href="{escape(row[8])}">Statistics Canada annual movements</a></p></section>'''


def page(web, rows):
    cfg = json.loads((web / 'yvr.json').read_text())
    years = cfg['schedulesCents']
    options = ''.join(f'<option>{y}</option>' for y in sorted(years))
    sources = ' · '.join(f'<a href="{escape(s["url"])}">{y} schedule (PDF)</a>' for y,s in sorted(years.items()))
    # An indexable, non-script example uses a fixed weight and each reviewed schedule.
    examples = []
    for year,s in sorted(years.items()):
        rate = s['jet'][sum(79000>x for x in cfg['landingLimitsKg'])]
        charge = max(79*rate,s['minimum'])
        examples.append(f'<strong>${charge/100:,.2f}</strong> in {year} (79 × ${rate/100:.2f})')
    values = {'TITLE':TITLE,'LANDING':' and '.join(examples),'OPTIONS':options,'REVIEWED':escape(cfg['reviewed']),
              'PDFS':sources,'CHECKS':checks(web,cfg),'ACCOUNTS':accounts(web,cfg,rows),
              'DATA':json.dumps(cfg,separators=(',',':')).replace('<',r'\u003c')}
    html = (web/'yvr.html').read_text()
    for token,value in values.items():
        html = html.replace('{{'+token+'}}',value)
    return html
