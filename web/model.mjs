const counts = new Intl.NumberFormat('en-CA', {useGrouping: true});

export function passengerCount(value) {
  if (value == null) return 'Unreported';
  return Number.isSafeInteger(value) ? counts.format(value) : String(value);
}

export function fold(value) {
  return String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('en-CA');
}

export function selectRows(rows, query, facet, facetIndex, extra = () => true) {
  const words = fold(query).replace(/\b\d{1,3}(?:,\d{3})+\b/g, n => n.replaceAll(',', '')).trim().split(/\s+/u).filter(Boolean);
  return rows.filter(row => (!facet || String(row[facetIndex]) === facet) && extra(row) &&
    (!words.length || words.every(word => fold(row.filter(cell => typeof cell !== 'string' ||
      !/^https?:\/\//i.test(cell)).join(' ')).includes(word))));
}

export function sourceLink(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

// Fill the calendar before drawing so an omitted observation breaks the line.
export function calendar(histories, sector, month = '') {
  const series = histories.map(rows => new Map(rows.map(row => [row[0], row[sector] ?? null])));
  const dates = series.flatMap(s => [...s.keys()]).sort();
  if (!dates.length) return [];
  const monthly = dates[0].length === 7;
  const out = [];
  for (let year = +dates[0].slice(0,4); year <= +dates.at(-1).slice(0,4); year++) {
    for (let m = 1; m <= (monthly ? 12 : 1); m++) {
      const suffix = String(m).padStart(2,'0');
      if (monthly && month && month !== suffix) continue;
      const date = String(year) + (monthly ? '-' + suffix : '');
      if (date >= dates[0] && date <= dates.at(-1)) {
        out.push({date, counts:series.map(s => s.get(date) ?? null)});
      }
    }
  }
  return out;
}

export function difference(value, baseline) {
  if (value == null || !(baseline > 0)) return null;
  const delta = (value / baseline - 1) * 100;
  if (!delta) return 'unchanged';
  return (Math.abs(delta) < .05 ? 'under 0.1' : Math.abs(delta).toFixed(1)) + '% ' + (delta > 0 ? 'higher' : 'lower');
}

export function tickStep(max) {
  if (!(max > 0)) return 1;
  const unit = Math.max(1, 10 ** Math.floor(Math.log10(max / 4)));
  return [1, 2, 2.5, 5, 10].map(n => n * unit).find(n => Number.isInteger(n) && 5*n >= max);
}
