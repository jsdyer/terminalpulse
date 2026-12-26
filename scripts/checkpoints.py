"""Capture the full pre-board screening breakdown from the monthly input."""
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path

from store_data import dump, table

EXTRA = ['Non-passengers', 'Total screened traffic']
COMBINED = 'Total of eight largest airports, Canada'


def screening_rows(rows, series):
    columns = [*series['measures'], *EXTRA]
    airports = {}
    for row in rows:
        geo = row['GEO']
        field = row[series['field']]
        if ', ' not in geo or field not in columns:
            continue
        if row['UOM'] != 'Number' or row['SCALAR_FACTOR'] != 'units':
            raise ValueError('Unexpected screening units')
        date = row['REF_DATE']
        if datetime.strptime(date, '%Y-%m').strftime('%Y-%m') != date:
            raise ValueError('Unexpected month')
        month = airports.setdefault(geo, {}).setdefault(date, {})
        if field in month:
            raise ValueError(f'Duplicate screening row for {geo} {date} {field}')
        value = int(row['VALUE']) if row['VALUE'] else None
        if value is not None and value < 0:
            raise ValueError('Negative screening count')
        month[field] = value

    combined = airports.pop(COMBINED, {})
    result = {}
    for geo, months in sorted(airports.items()):
        result[geo] = {}
        for date, month in sorted(months.items()):
            values = [month.get(name) for name in columns]
            passengers, domestic, us, other, non, total = values
            if None in (passengers, non, total) or passengers + non != total:
                raise ValueError(f'Incomplete screening totals for {geo} {date}')
            if None not in (domestic, us, other) and domestic + us + other != passengers:
                raise ValueError(f'Sector mismatch for {geo} {date}')
            result[geo][date] = values
    if not result:
        raise ValueError('No airport screening records')
    # Reject incomplete monthly downloads. Never fill absent sectors with
    # zeros, or derive a missing value from an aggregate.
    dates = {d for months in result.values() for d in months}
    if set(combined) != dates or any(set(months) != dates for months in result.values()):
        raise ValueError('Incomplete screening month coverage')
    for date, totals in combined.items():
        for index, column in enumerate(columns):
            values = [months[date][index] for months in result.values()]
            if not any(n is not None for n in values) and totals.get(column) is None:
                continue
            if sum(n for n in values if n is not None) != totals.get(column):
                raise ValueError(f'Combined airport counts differ for {date} {column}')
    return result


def preserve_coverage(current, previous):
    # A blank sector is legitimate, but never silently replace a known figure with a blank.
    for geo, months in previous.items():
        for date, old in months.items():
            new = current.get(geo, {}).get(date)
            if not new or any(x is not None and y is None for x, y in zip(old, new, strict=True)):
                raise ValueError(f'Lost screening data for {geo} {date}')


def checkpoints(source, config, stage):
    series = next(s for s in config['series'] if s['key'] == 'monthly')
    with table(source) as rows:
        current = screening_rows(rows, series)
    target = Path(__file__).resolve().parents[1] / 'web/data/checkpoints.json'
    prior = json.loads(target.read_text()) if target.exists() else {}
    preserve_coverage(current, prior.get('airports', {}))
    digest = sha256(source.read_bytes()).hexdigest()
    checked = datetime.now(timezone.utc).isoformat(timespec='seconds')
    if prior.get('sha256') == digest and prior.get('checked', '')[:10] == checked[:10]:
        checked = prior['checked']
    dump(stage / 'checkpoints.json', {
        'checked': checked, 'sha256': digest, 'columns': [*series['measures'], *EXTRA],
        'airports': current
    })


if __name__ == '__main__':
    # Import the additional fields alone from a reviewed monthly ZIP. Verify all
    # overlapping values against the committed series before writing the file.
    import sys
    from tempfile import TemporaryDirectory
    web = Path(__file__).resolve().parents[1] / 'web'
    config = json.loads((web / 'config.json').read_text())
    with TemporaryDirectory() as folder:
        stage = Path(folder)
        checkpoints(Path(sys.argv[1]), config, stage)
        capture = json.loads((stage / 'checkpoints.json').read_text())
        monthly = {key.removeprefix('monthly-'): {row[0]: row[1:] for row in history}
                   for shard in (web / 'data/details').glob('*.json')
                   for key, history in json.loads(shard.read_text()).items()
                   if key.startswith('monthly-')}
        if monthly != {geo: {d: r[:4] for d, r in months.items()}
                       for geo, months in capture['airports'].items()}:
            raise ValueError('Run a full refresh to reconcile the two screening series')
        dump(web / 'data/checkpoints.json', capture)
