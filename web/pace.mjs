import {locations} from './gate-model.mjs';
import {amount, comparisonText, pairs} from './pace-model.mjs';
import {sourceLink} from './model.mjs?v=3';

const get = name => document.getElementById('pace-'+name);
const city = place => place.code === 'YYZ' ? 'Toronto Pearson' : place.city;

export function comparison(cfg, data) {
  const airports = locations(data, cfg.airportCodes)
    .map(place => ({...place, periods:pairs(place.rows)})).filter(place => place.periods.length);
  const group = cfg.series.find(s=>s.key==='monthly');
  const airport = get('airport'), month = get('month');
  const bars = document.querySelectorAll('#pace .pace-row');
  let daily = true;
  let place;

  function draw() {
    const pair = place.periods[month.selectedIndex];
    const points = [pair.first, pair.second];
    const value = point => daily ? point.daily : point.total;
    const max = Math.max(...points.map(value), 1);
    const [answer, detail] = comparisonText(pair, daily);
    get('caption').firstElementChild.textContent = city(place)+' · '+pair.label;
    get('answer').textContent = answer;
    get('explanation').textContent = detail;
    for (const key of ['total','daily']) get(key).setAttribute('aria-pressed', (key==='daily')===daily);
    points.forEach((point,i) => {
      const bar = bars[i];
      bar.querySelector('span').textContent = point.name+' · '+point.days+' days';
      bar.querySelector('b').textContent = amount(point,daily);
      bar.style.setProperty('--fill', 100*value(point)/max+'%');
      bar.classList.toggle('ahead',value(point)>value(points[1-i]));
      bar.href = '?'+new URLSearchParams({group:group.name,airport:'monthly-'+place.geo,period:point.key})+'#traffic';
      bar.setAttribute('aria-label', 'Open '+place.code+' chart for '+point.name+' '+point.year+
        ', '+amount(point,daily)+' passenger screenings'+(daily?' per day':''));
    });
    get('history').href = bars[1].href;
    get('history').textContent = 'Open '+place.code+' passenger chart →';
    get('math').textContent = points.map(p => p.name+' · '+amount(p,false)+' ÷ '+p.days+' = '+amount(p,true)+' per day.').join(' ');
    get('source').textContent = place.geo+' · '+points.map(p=>p.key).join(' and ')+' · Checked '+data.checked.slice(0,10)+' UTC';
  }

  function selectAirport(key) {
    place = airports[airport.selectedIndex];
    month.replaceChildren(...place.periods.map(pair=>new Option(pair.menu, pair.second.key)));
    if (place.periods.some(pair=>pair.second.key===key)) month.value = key;
    draw();
  }

  airport.replaceChildren(...airports.map(p=>new Option(p.city+' · '+p.code, p.code)));
  if (airports.some(p=>p.code===cfg.paceExample.code)) airport.value=cfg.paceExample.code;
  get('table').href = sourceLink(group.url);
  selectAirport(cfg.paceExample.month);
  airport.onchange = () => selectAirport(month.value);
  month.onchange = draw;
  get('daily').onclick = () => { daily=true; draw(); };
  get('total').onclick = () => { daily=false; draw(); };
  for (const id of ['caption','chart','controls','history']) get(id).hidden = false;
}
