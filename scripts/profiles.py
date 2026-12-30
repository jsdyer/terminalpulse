"""Build full airport histories from the same two series as the interactive chart."""
from calendar import month_name
from html import escape
from urllib.parse import urlencode

from charts import chart_bars, history_values, period_url

BASE = '../../'
SECTORS = ('Domestic', 'Canada–US', 'Other international')


def percent(current, previous):
    if not previous:
        return '—'
    return f'{(current / previous - 1) * 100:+.1f}%' if current != previous else '0.0%'


def comparison(current, previous):
    if current == previous:
        return 'equal to'
    direction = 'above' if current > previous else 'below'
    return f'{abs(current - previous):,} ({abs(current / previous - 1):.1%}) {direction}'


def annual_summary(counts):
    first, last = min(counts), max(counts)
    if not counts.get('2019') or last < '2021':
        raise ValueError('Airport recovery requires 2019 and later observations')
    years = [str(i) for i in range(2020, int(last) + 1)]
    if not all(y in counts for y in years):
        raise ValueError('Incomplete post-2019 airport history')
    low = min(years, key=counts.get)
    baseline = counts['2019']
    return_year = next((y for y in years if counts[y] >= baseline), None)
    result = (f'{return_year} was the first year since 2019 to reach that baseline.'
              if return_year else f'Every year from 2020 through {last} fell short of the 2019 total.')
    return first, last, low, result


def annual_table(row, counts):
    records = []
    for year in sorted(counts, reverse=True):
        previous = counts.get(str(int(year) - 1))
        value = counts[year]
        records.append(
            f'<tr><th scope="row"><a href="{period_url(row, BASE, year)}">{year}</a></th>'
            f'<td>{value:,}</td><td>{percent(value, previous)}</td>'
            f'<td>{percent(value, counts["2019"])}</td></tr>')
    return (
        '<h2 id="years">Passenger movements by year</h2>'
        '<p>Each boarding and each arrival counts once. A traveller changing planes can count twice. '
        'Select a year to explore it in the interactive chart.</p>'
        '<table class="history"><thead><tr><th scope="col">Year</th><th scope="col">Movements</th>'
        '<th scope="col">Change from prior year</th><th scope="col">Change from 2019</th>'
        f'</tr></thead><tbody>{"".join(records)}</tbody></table>'
        '<p class="hint">A dash means the earlier count is missing or zero. '
        'Percentages use the earlier count as the denominator.</p>')


def sector_table(row, series, last):
    old, new = series['2019'][1:], series[last][1:]
    if any(n is None for n in old + new):
        return '<p>The full sector breakdown is unavailable for this comparison.</p>'
    changes = [b - a for a, b in zip(old, new)]
    if any(sum(v[1:]) != v[0] for v in (series['2019'], series[last])):
        raise ValueError('Sector totals disagree with passenger movements')
    _, us, other = changes
    lead = (f'Domestic traffic was {comparison(new[0], old[0])} its 2019 level. '
            if old[0] else '')
    if us and other and (us > 0) == (other > 0):
        lead += (f'Canada–US and other international routes together accounted for '
                 f'{abs(us + other):,} {"more" if us > 0 else "fewer"} movements than in 2019.')
    elif us < 0 < other:
        lead += (f'Other international routes gained {other:,} movements, '
                 f'while Canada–US routes lost {-us:,}.')
    records = []
    for i, label in enumerate(SECTORS):
        url = period_url(row, BASE, last, sector=i + 2)
        label = label.replace('international', 'inter&shy;national')
        records.append(
            f'<tr><th scope="row"><a href="{url}">{label}</a></th>'
            f'<td>{old[i]:,}</td><td>{new[i]:,}</td><td>{changes[i]:+,}</td></tr>')
    return (
        f'<h2>How each sector changed since 2019</h2><p>{lead}</p>'
        '<table class="sectors"><thead><tr><th scope="col">Sector</th>'
        f'<th scope="col">2019</th><th scope="col">{last}</th><th scope="col">Change</th>'
        f'</tr></thead><tbody>{"".join(records)}</tbody></table>'
        '<p class="hint">Select a sector to see its annual passenger movements. '
        'Other international includes routes between Canada and countries outside the US.</p>')


def period_reader(row, code, counts, ranking):
    latest = max(counts)
    monthly = len(latest) == 7
    name = 'month' if monthly else 'year'
    units = 'Screened passengers' if monthly else 'Passenger movements'
    options = ''.join(f'<option value="{date}" data-count="{counts[date]}">{date}</option>'
                      for date in sorted(counts, reverse=True))
    ranking_url = '../' + escape(ranking['slug']) + '/?' + escape(urlencode({'period': latest, 'code': code}))
    return (
        f'<div class="date-reader" hidden><label>Choose a {name}<select>{options}</select></label>'
        f'<div aria-live="polite"><span>{units}</span><strong></strong></div>'
        '<div><span>Year over year</span><b></b></div><a class="view-chart">Open chart →</a>'
        f'<a class="view-rank" href="{ranking_url}">View {code} rank</a></div>')


def screening(web, row, code, ranking):
    counts = {d: n for d, n, *_ in history_values(web, row) if n is not None}
    last = max(counts)
    year, month = last.split('-')
    label = month_name[int(month)]
    baseline = counts.get('2019-' + month)
    compare = (f' That was {comparison(counts[last], baseline)} the {baseline:,} '
               f'screenings in {label} 2019.' if baseline else '')
    url = period_url(row, BASE, last, month=month)
    return (
        f'<section class="saved-chart" id="screenings"><h2>Security screening at {code}</h2>'
        f'<p>In {label} {year}, <strong>{counts[last]:,}</strong> passengers went through screening.'
        f'{compare} This separate series counts people at security. Adding it to annual traffic '
        'would double-count travellers.</p>'
        f'{period_reader(row, code, counts, ranking)}'
        f'{chart_bars(row, counts, BASE)}'
        f'<p class="hint">One bar per month, from zero to the peak of {max(counts.values()):,} screenings.</p>'
        f'<a href="{url}">Compare {label} screening counts across years</a> · '
        f'<a href="{escape(row[8])}">Statistics Canada screening table</a></section>')


def airport_row(rows, code, key):
    found = [r for r in rows if r[0].endswith(f'({code})') and r[7].startswith(key + '-')]
    if len(found) != 1:
        raise ValueError(f'Expected one {key} series for {code}')
    return found[0]


def short_name(spec):
    return spec['title'].partition(' airport passenger traffic')[0]


def page(web, spec, config, selected, allrows):
    code = spec['q']
    peers = [p for p in config['pages'] if p.get('q') in config['airportCodes'].values() and p['q'] != code]
    peer = spec.get('compareWith') or peers[0]['q']
    rankings = {item['key']: item for item in config['rankings']}
    destinations = ''.join(f'<a href="../{escape(p["slug"])}/" title="{escape(p["title"])}">{escape(p["q"])}</a>'
                           for p in peers)
    annual = airport_row(selected, code, 'annual')
    monthly = airport_row(selected, code, 'monthly')
    other = airport_row(allrows, peer, 'annual')
    related = next(p for p in config['pages'] if p['q'] == peer)
    series = {d: values for d, *values in history_values(web, annual) if values[0] is not None}
    counts = {d: values[0] for d, values in series.items()}
    first, last, low, result = annual_summary(counts)
    baseline, latest = counts['2019'], counts[last]
    peak = max(counts, key=counts.get)
    compare = period_url(annual, BASE, last, against=other[7])
    title = f'{spec["title"]}, {first}–{last}'
    intro = (f'{annual[0]} recorded {latest:,} passenger movements in {last}, '
             f'{comparison(latest, baseline)} the 2019 total.')
    summary = (f'<strong>{latest:,}</strong> passenger movements in {last}'
               f'<span>{comparison(latest, baseline)} the 2019 total</span>')
    growth = (f'Traffic rose by <strong>{latest - counts[low]:,}</strong> movements from the '
              f'{low} low to {last}.' if latest > counts[low] else
              f'The {last} total was the lowest since 2019.')
    body = f'''<article class="airport-profile">
<section class="station-head">
<div class="profile-id"><span>Airport</span><strong>{escape(code)}</strong><span>{escape(annual[2])}</span></div>
<div class="profile-headline"><h1>{escape(short_name(spec))}</h1><p class="intro">{summary}</p></div>
</section>
<p data-coolcode-commitments><small>No CoolCode account · No ads · <a href="/about/#our-commitments">How CoolCode works</a></small></p>
<nav aria-label="In this profile"><a href="#years">Annual table</a><a href="#screenings">Monthly screening</a>
<a href="{compare}">Compare {code} with {peer}</a><a href="../../?q={escape(code)}#traffic">Open charts</a></nav>
<section class="saved-chart" id="movements">
<h2>Annual passenger movements, {first}–{last}</h2>
{period_reader(annual, code, counts, rankings['annual'])}
<div class="timeline" style="--level:{baseline/max(counts.values()):.5%}">{chart_bars(annual, counts, BASE)}</div>
<dl class="milestones">
<div><dt>2019 baseline</dt><dd>{baseline:,}</dd></div>
<div><dt>Post-2019 low · {low}</dt><dd>{counts[low]:,}</dd></div>
<div><dt>Latest year · {last}</dt><dd>{latest:,}</dd></div>
</dl>
<p class="hint">The dashed line marks 2019 traffic. Each bar opens one year. The scale starts at zero. The busiest year was {peak} with {counts[peak]:,} movements.</p>
<p>{growth} {result}</p>
<p class="hint"><a href="{escape(annual[8])}">Statistics Canada annual table</a> · {escape(annual[0])}</p>
</section>
{sector_table(annual, series, last)}
{annual_table(annual, counts)}
{screening(web, monthly, code, rankings['monthly'])}
<nav class="more-airports" aria-label="Other airport profiles"><b>Airport profiles</b>{destinations}</nav>
<nav aria-label="More airport histories"><a href="../{escape(related['slug'])}/">{escape(related['title'])}</a>
<a href="../busiest-canadian-airports/">Annual airport rankings</a><a href="../">All airport histories</a></nav>
</article>
<script type="module" src="../../groundside-profile.mjs"></script>'''
    return title, intro, body, summary
