"""A useful opening result even before the interactive chart is available."""
from calendar import monthrange
from datetime import date, timedelta
from html import escape
import json


def preview(web, config):
    saved = json.loads((web / 'data/checkpoints.json').read_text())
    example = config['paceExample']
    code = example['code']
    second = date.fromisoformat(example['month'] + '-01')
    first = second - timedelta(days=1)
    geo = next((g for g in saved['airports']
                if config['airportCodes'].get(g.rsplit(', ', 1)[0]) == code), None)
    if not geo:
        raise ValueError('Unknown screening airport in paceExample')
    summary = []
    for month in (first, second):
        value = saved['airports'][geo].get(month.strftime('%Y-%m'), [None])[0]
        if value is None:
            raise ValueError('paceExample needs two consecutive passenger totals')
        days = monthrange(month.year, month.month)[1]
        summary.append(f'{month:%B %Y} averaged {value/days:,.1f} a day ({value:,} over {days} days).')
    return (f'<h2 id="pace-answer">{escape(geo)} · Passenger screenings</h2>'
            f'<p id="pace-explanation">{" ".join(summary)}</p>')
