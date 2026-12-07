"""Rank airports within one measure and one reference period from saved histories."""
from collections import defaultdict
from html import escape
import json
from urllib.parse import urlencode


def by_period(airports, histories):
    periods = defaultdict(list)
    for row in airports:
        seen = set()
        for period, passengers, *_ in histories[row[7]]:
            if period in seen:
                raise ValueError(f"Repeated reference period in {row[7]}")
            seen.add(period)
            if passengers is None:
                continue
            if type(passengers) is not int or passengers < 0:
                raise ValueError("Unexpected passenger count")
            periods[period].append([row[0], row[2], passengers])
    for entries in periods.values():
        entries.sort(key=lambda e: (-e[2], e[0], e[1]))
        previous = None
        for position, entry in enumerate(entries, 1):
            if entry[2] != previous:
                rank = position
                previous = entry[2]
            entry.insert(0, rank)
    return dict(sorted(periods.items(), reverse=True))


def annual_shortlist(records, histories, rule):
    """Use one common calendar window, even when an airport stopped reporting."""
    minimum, window, required = (rule[k] for k in ('minimumMovements', 'windowYears', 'positiveYears'))
    if not all(type(n) is int and n > 0 for n in (minimum, window, required)) or required > window:
        raise ValueError('Invalid annualShortlist thresholds')
    counts = {r[7]: {int(year): n for year, n, *_ in histories[r[7]] if n is not None} for r in records}
    end = max(year for series in counts.values() for year in series)
    start = end - window + 1
    keys = [key for key, series in counts.items() if series.get(end, 0) >= minimum
            and sum(series.get(y, 0) > 0 for y in range(start, end + 1)) >= required]
    return dict(keys=keys, start=start, end=end, total=len(records), **rule)


def publish_rankings(dist, web, records, config, base, render, checked_at):
    folder = dist / 'rankings'
    folder.mkdir()
    histories = {}
    for path in (web / 'data/details').glob('*.json'):
        histories.update(json.loads(path.read_text()))
    annual = next(series for series in config['series'] if series['key'] == 'annual')
    known = {f'{name} ({code})': code for name, code in config['airportCodes'].items()}
    airports = {}
    for row in records:
        if row[1] != annual['name'] or row[0] not in known:
            continue
        code = known[row[0]]
        if code in airports:
            raise ValueError(f"Ambiguous airport code: {code}")
        years = {period:count for period,count,*sectors in histories[row[7]] if count is not None}
        if any(not (year.isdecimal() and len(year) == 4) for year in years):
            raise ValueError("Unexpected annual reference period")
        airports[code] = {'name':row[0], 'province':row[2], 'years':years}
    if not airports:
        raise ValueError("No recognized airports with annual observations")
    airport_years = {'schema_version':1, 'source':annual['url'], 'checked_at':checked_at,
                     'measure':annual['name'], 'unit':'passengers', 'airports':airports}
    (dist / 'airport-years.json').write_text(json.dumps(airport_years, ensure_ascii=False, separators=(',', ':')) + '\n')
    links = []
    for spec in config['rankings']:
        measure = spec['measure']
        periods = by_period([row for row in records if row[1] == measure], histories)
        latest = next(iter(periods))
        values = periods[latest]
        (folder / (spec['key'] + '.json')).write_text(json.dumps(periods, ensure_ascii=False, separators=(',', ':')))
        path = 'results/' + spec['slug'] + '/'
        title = spec['title']
        options = ''.join(f'<option>{escape(p)}</option>' for p in periods)
        def history_url(name, province):
            return base + '?' + urlencode(dict(group=measure, q=name, facet=province, period=latest)) + '#traffic'
        rows = ''.join(f'<tr><th scope="row">{rank}</th><td><a href="{escape(history_url(name,prov))}">{escape(name)}</a></td>'
                       f'<td>{escape(prov)}</td><td class="rank-count">{count:,}<span style="width:{100*count/(values[0][3] or 1):.5f}%"></span></td></tr>' for rank,name,prov,count in values)
        subtitle = f'{len(values):,} airports reported a value for {latest}.'
        sources = f'<a href="{escape(spec["source"])}">Statistics Canada source table</a>'
        lead_name, lead_count = values[0][1], values[0][3]
        unit = 'passenger movements' if spec['key'] == 'annual' else 'screened passengers'
        leaders = [row for row in values if row[0] <= 3]
        first = f'{lead_name} ranked first with {lead_count:,} {unit} in {latest}.'
        podium = ''.join(f'<a href="{escape(history_url(name, province))}"><b>#{rank} · {count:,}</b>{escape(name)}</a>'
                         for rank, name, province, count in leaders)
        total = sum(row[3] for row in values)
        share = 100 * sum(row[3] for row in leaders) / total if total else None
        lead = (f'These {len(leaders)} airports accounted for {share:.1f}% of the reported total.' if share is not None and len(leaders)>1 else '')
        definition = spec['definition'] + (' One person can count more than once on a trip.' if spec['key'] == 'annual' else '')
        body = (f'<h1>{escape(title)} <span id="rank-year">· {latest}</span></h1>'
                f'<p id="rank-first">{escape(first)}</p><div id="leaders">{podium}</div>'
                f'<p id="rank-share">{lead}</p><p>{escape(definition)}</p>'
                '<p data-coolcode-commitments><small>No CoolCode account · No ads · <a href="/about/#our-commitments">How CoolCode works</a></small></p>'
                f'<p>{sources}. Equal counts share a rank. Airports without a value for the selected period are omitted.</p>'
                f'<div id="period-control" hidden><label>Reporting period <select id="rank-period" aria-label="Reporting period">{options}</select></label>'
                '<label>Compare traffic and rank with<select id="rank-against"></select></label>'
                '<label>Find an airport or province<input type="search" id="rank-find" placeholder="Try YVR or Alberta"></label></div>'
                f'<h2 id="rank-heading">{escape(measure)} in {latest}</h2><p id="rank-summary" role="status">{escape(subtitle+" Bars use the busiest airport as their scale.")}</p>'
                '<div id="rank-actions" hidden><button type="button" id="top-ten" aria-pressed="false">Top 10 only</button> '
                '<a id="share-period">Link to these periods</a></div>'
                '<p id="rank-match" role="status"></p>'
                f'<div class="scroll"><table class="ranking"><thead><tr><th scope="col">Rank</th><th scope="col">Airport</th>'
                f'<th scope="col">Province or territory</th><th scope="col">{escape(unit.capitalize())}</th><th scope="col" id="rank-change" hidden>Change</th></tr></thead><tbody id="ranked">{rows}</tbody></table></div>'
                f'<p><a href="../">Browse all saved airport results</a> · <a href="../yvr-airline-fees/">What do airlines pay to use YVR?</a> · <a href="../airport-ground-rent/">Compare federal airport rent</a></p>'
                f'<script type="module" src="../../rankings.mjs?v=5" data-source="{escape(spec["key"])}" data-measure="{escape(measure)}" data-unit="{unit}"></script>')
        page_title, description = title, first + ' ' + subtitle
        if spec['key'] == 'annual':
            page_title = f"Busiest airports in Canada in {latest} by passenger traffic"
            description = first + f" See the top 10, search all {len(values):,} reporting airports and compare yearly totals and ranks."
        render(path, page_title, description, body)
        links.append('<li><a href="'+base+path+'">'+escape(title)+'</a></li>')
    shortlist = annual_shortlist([r for r in records if r[1] == annual['name']], histories, config['annualShortlist'])
    return ''.join(links), shortlist
