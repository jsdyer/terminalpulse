const script = document.querySelector('script[data-source]');
const base = new URL('./', import.meta.url);
const select = document.querySelector('#rank-period');
const formatter = new Intl.NumberFormat('en-CA');
const measure = script.dataset.measure;

function render(period, records) {
  const body = document.createDocumentFragment();
  for (const [rank, name, province, count] of records) {
    const tr = document.createElement('tr');
    const position = document.createElement('th');
    position.scope = 'row';
    position.textContent = rank;
    tr.append(position);
    const a = document.createElement('a');
    const url = new URL(base);
    url.search = new URLSearchParams({group:measure, q:name, facet:province});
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
    body.append(tr);
  }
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
  const requested = url.searchParams.get('period');
  if (Object.hasOwn(periods, requested)) {
    select.value = requested;
    render(requested, periods[requested]);
  }
  document.querySelector('#period-control').hidden = false;
  select.addEventListener('change', () => {
    render(select.value, periods[select.value]);
    url.searchParams.set('period', select.value);
    history.replaceState(null, '', url);
  });
}
init().catch(() => {
  document.querySelector('#rank-summary').append(' Historic period selection is unavailable. The latest ranking is shown.');
});
