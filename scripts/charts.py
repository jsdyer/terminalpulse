"""Static airport charts remain useful when scripts are unavailable."""
from html import escape
import json
from urllib.parse import urlencode


def shortcuts(config, base):
    links = []
    for series in config['series']:
        codes = [p['q'] for p in config['pages'] if p.get('q') in config['airportCodes'].values()]
        for code in codes[:3]:
            query = urlencode(dict(group=series['name'], q=code))
            label = 'by year' if series['key'] == 'annual' else 'by screening month'
            links.append(f'<a href="{escape(base + "?" + query)}#traffic">{escape(code)} {label}</a>')
    return ''.join(links)


def history_chart(web, row, base):
    key = row[7]
    data = json.loads((web / 'data/details' / f'{sum(map(ord, key)) % 257}.json').read_text())
    counts = {date: n for date, n, *_ in data[key] if n is not None}
    first, last = min(counts), max(counts)
    peak = max(counts.values())
    high = min(d for d, n in counts.items() if n == peak)
    monthly = len(first) == 7
    periods = [f'{y}-{m:02}' if monthly else str(y)
               for y in range(int(first[:4]), int(last[:4]) + 1)
               for m in range(1, 13 if monthly else 2)]
    query = dict(group=row[1], q=row[0], facet=row[2])

    def url(date):
        return escape(base + '?' + urlencode(dict(query, period=date)) + '#traffic')

    bars = []
    for date in periods:
        if not first <= date <= last:
            continue
        if date not in counts:
            bars.append(f'<span class="absent" title="{date} · Unreported"></span>')
            continue
        n = counts[date]
        label = f'{date} · {n:,} passengers'
        percent = 100 * n / (peak or 1)
        style = 'zero' if n == 0 else ''
        bars.append(f'<a href="{url(date)}" title="{label}" aria-label="{label}">'
                    f'<span class="{style}" style="height:{percent:.5f}%"></span></a>')
    period = 'month of screening' if monthly else 'year of arrivals and departures'
    return (f'<section class="saved-chart"><h2>{escape(row[0])} · {escape(row[1])}</h2>'
            f'<p>Each bar shows one {period}. The scale runs from zero to the highest reported count, '
            f'<strong>{peak:,}</strong> in {high}. Select a bar for the exact count and comparisons.</p>'
            f'<div class="bars">{"".join(bars)}</div><div class="ends"><span>{first}</span><span>{last}</span></div>'
            f'<p><a href="{url(last)}">Explore {escape(row[1].lower())} by airport and sector</a></p></section>')
