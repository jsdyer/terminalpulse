const script = document.querySelector('script[data-source]');
const base = new URL('./', import.meta.url);
const select = document.querySelector('#rank-period');
const formatter = new Intl.NumberFormat('en-CA');
const measure = script.dataset.measure;

const compare = document.querySelector('#rank-against');
const find = document.querySelector('#rank-find');
const fold = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
function render(period, records, previous) {
  const ranks = new Map(previous.map(([rank,name,province]) => [JSON.stringify([name,province]),rank]));
  const terms = fold(find.value).split(/\s+/).filter(Boolean);
  const heading = document.querySelector('#rank-change');
  heading.hidden = !compare.value;
  heading.textContent = 'Rank vs ' + compare.value;
  const body = document.createDocumentFragment();
  for (const [rank, name, province, count] of records) {
    const text = fold(name + ' ' + province);
    if (!terms.every(term => text.includes(term))) continue;
    const tr = document.createElement('tr');
    const position = document.createElement('th');
    position.scope = 'row';
    position.textContent = rank;
    tr.append(position);
    const a = document.createElement('a');
    const url = new URL(base);
    url.search = new URLSearchParams({group:measure, q:name, facet:province, period});
    url.hash = "traffic";
    a.href = url;
    a.textContent = name;
    tr.insertCell().append(a);
    tr.insertCell().textContent = province;
    const cell = tr.insertCell();
    cell.className = 'rank-count';
    cell.textContent = formatter.format(count);
    const bar = document.createElement('span');
    bar.style.width = (100 * count / (records[0][3] || 1)) + '%';
    cell.append(bar);
    if (compare.value) {
      const old = ranks.get(JSON.stringify([name,province]));
      const move = tr.insertCell();
      move.textContent = old == null ? 'No rank in ' + compare.value : (old === rank ? 'Same' :
        (old > rank ? 'Up ' : 'Down ') + Math.abs(old-rank)) + ' (' + compare.value + ' rank ' + old + ')';
    }
    body.append(tr);
  }
  const shown = body.childElementCount;
  document.querySelector('#rank-match').textContent = (shown ?
    formatter.format(shown) + ' shown. Choose an airport for its traffic chart. Filtering keeps the original ranks.' :
    'No matches for this period. Try another airport name, code or province.') +
    (compare.value ? ' Rank changes compare reporting airports in each period. Coverage can change.' : '');
  document.querySelector('#ranked').replaceChildren(body);
  document.querySelector('#rank-heading').textContent = measure + ' in ' + period;
  const [, first,, count] = records[0];
  document.querySelector('#rank-summary').textContent = formatter.format(records.length)
    + ' airports reported a value for ' + period + '. ' + first + ' ranked first with '
    + formatter.format(count) + ' passengers in ' + period + '. Bars show each count relative to the busiest reporting airport.';
}

async function init() {
  const response = await fetch(new URL('rankings/' + script.dataset.source + '.json', base));
  if (!response.ok) throw Error('Unavailable');
  const periods = await response.json();
  const url = new URL(location.href);
  const dates = Object.keys(periods).sort().reverse();
  const requested = url.searchParams.get('period');
  if (Object.hasOwn(periods, requested)) select.value = requested;
  function choices(preferred) {
    const older = dates.filter(p => p < select.value);
    compare.replaceChildren(new Option('No comparison',''));
    for (const p of older) compare.add(new Option(p,p));
    const priorYear = String(Number(select.value.slice(0,4))-1) + select.value.slice(4);
    compare.value = preferred === '' || older.includes(preferred) ? preferred :
      (older.includes(priorYear) ? priorYear : '');
  }
  choices(url.searchParams.get('against'));
  function update(save) {
    render(select.value, periods[select.value], periods[compare.value] || []);
    if (save) {
      url.searchParams.set('period',select.value);
      url.searchParams.set('against',compare.value);
      history.replaceState(null,'',url);
    }
  }
  update(false);
  document.querySelector('#period-control').hidden = false;
  select.addEventListener('change', () => { choices(null); update(true); });
  compare.addEventListener('change', () => update(true));
  find.addEventListener('input', () => update(false));
}
init().catch(() => {
  document.querySelector('#rank-summary').append(' Historic period selection is unavailable. The latest ranking is shown.');
});
