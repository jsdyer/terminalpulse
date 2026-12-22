import {matchRanks, station, rankCSV} from './groundside.mjs';

const $ = id => document.getElementById(id);
const node = (tag,text) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent=text;
  return element;
};
const script = document.querySelector('script[data-source]');
const base = new URL('./', import.meta.url);
const select = $('rank-period'), compare = $('rank-against'), find = $('rank-find');
const order = $('rank-sort'), topTen = $('top-ten');
const {measure,source,group,unit,checked} = script.dataset;
const format = new Intl.NumberFormat('en-CA').format;
const picks = new Set();
let visible = [], keys, periods;

function historyLink(name, province, period) {
  const a = node('a',name);
  const url = new URL(base);
  url.search = new URLSearchParams({group:measure, q:name, facet:province, period});
  url.hash = 'traffic';
  a.href = url;
  return a;
}

function renderLeaders(period, records) {
  const [, first,, count] = records[0];
  const leaders = records.filter(row => row[0] <= 3);
  const total = records.reduce((n,row)=>n+row[3],0);
  const share = total ? 100*leaders.reduce((n,row)=>n+row[3],0)/total : null;
  $('rank-heading').textContent = measure + ' in ' + period;
  $('rank-year').textContent = '· ' + period;
  $('rank-first').textContent = first + ' ranked first with ' + format(count) + ' ' + unit + ' in ' + period + '.';
  $('leaders').replaceChildren(...leaders.map(([rank,name,province,n])=>{
    const a=historyLink(name,province,period);
    a.prepend(node('b','#'+rank+' · '+format(n)));
    return a;
  }));
  $('rank-share').textContent = share!==null && leaders.length>1 ?
    'These '+leaders.length+' airports accounted for '+share.toFixed(1)+'% of the reported total.' : '';
  $('rank-summary').textContent = format(records.length) + ' airports reported a value for ' + period +
    '. Bars use the busiest airport as their scale.';
}

function updatePair() {
  const chosen = [...picks];
  $('pair-tray').hidden = !picks.size;
  $('pair-picks').replaceChildren(...chosen.map(id=>{
    const [name,province] = JSON.parse(id);
    const button = node('button',(name.match(/\(([A-Z]{3})\)$/)?.[1] || name)+' ×');
    button.setAttribute('aria-label','Remove '+name+', '+province);
    button.onclick = ()=>{
      picks.delete(id);
      updatePair();
      ($('pair-picks').querySelector('button') || find).focus();
    };
    return button;
  }));
  if (chosen.length===1) $('pair-picks').append('Pick another airport');
  const chart = $('pair-chart');
  chart.hidden = chosen.length!==2;
  if (!chart.hidden) {
    const url = new URL(base);
    url.search = new URLSearchParams({group:measure, airport:keys.get(chosen[0]),
      against:keys.get(chosen[1]), period:select.value});
    url.hash='traffic';
    chart.href=url;
  } else chart.removeAttribute('href');
  for (const button of $('ranked').querySelectorAll('button')) {
    const picked=picks.has(button.value);
    button.disabled=!picked && picks.size===2;
    button.textContent=picked ? '✓ Picked' : '+ Pick';
    button.setAttribute('aria-pressed',String(picked));
  }
}

function movement(cell, row) {
  const old = compare.value;
  if (!row.prior) {
    cell.textContent = 'No rank in '+old;
    return;
  }
  const {places, prior, change} = row;
  const move = places ? (places>0?'Up ':'Down ')+Math.abs(places) : 'Same';
  const value = node('b',move);
  if (places) value.className = places>0 ? 'rank-up' : 'rank-down';
  const delta = change ? format(Math.abs(change))+(change>0?' more':' fewer') : 'No change in traffic';
  const rate = prior.count && change ? ' (' + (100*Math.abs(change)/prior.count).toLocaleString('en-CA',{maximumFractionDigits:1}) + '%)' : '';
  cell.append(value,' ('+old+' rank '+prior.rank+')',
    node('small',delta+rate+' compared with '+format(prior.count)+' in '+old));
}

function renderTable() {
  const records = periods[select.value];
  visible = matchRanks(records,periods[compare.value]||[],{
    term:find.value, top:topTen.getAttribute('aria-pressed')==='true', order:order.value});
  $('rank-change').hidden=!compare.value;
  $('rank-change').textContent='Rank vs '+compare.value;
  const body = document.createDocumentFragment();
  for (const row of visible) {
    const {name,province,count,rank,id}=row;
    const tr = node('tr'), position = node('th',rank);
    position.scope = 'row';
    tr.append(position);
    tr.insertCell().append(historyLink(name,province,select.value));
    tr.insertCell().textContent=province;
    const cell = tr.insertCell();
    cell.className='rank-count';
    const bar=node('span');
    bar.style.width=(100*count/(records[0][3]||1))+'%';
    cell.append(format(count),bar);
    if(compare.value) movement(tr.insertCell(),row);
    const pick=node('button');
    pick.value=id;
    pick.setAttribute('aria-label','Pick '+name+', '+province+' for comparison');
    pick.onclick=()=>{
      if(picks.has(id)) picks.delete(id);
      else if(picks.size<2) picks.add(id);
      updatePair();
    };
    tr.insertCell().append(pick);
    body.append(tr);
  }
  $('rank-match').textContent = visible.length ?
    format(visible.length)+' shown. Open a history by name or pick two airports to chart together. Filters keep national ranks.' :
    'No matches for this period. Check the top 10 filter, airport name, code or province.';
  $('rank-export').disabled=!visible.length;
  $('ranked').replaceChildren(body);
  updatePair();
}

async function init() {
  async function load(path){
    const response=await fetch(new URL(path,base));
    if(!response.ok) throw Error('Unavailable');
    return response.json();
  }
  const [archive, airports] = await Promise.all([load('rankings/'+source+'.json'),load('data/'+group)]);
  periods=archive;
  keys=new Map(airports.map(row=>[station(row[0],row[2]),row[7]]));
  const params=new URLSearchParams(location.search);
  const dates=Object.keys(periods).sort().reverse();
  const requested=params.get('period');
  if (Object.hasOwn(periods, requested)) select.value = requested;
  const code=params.get('code');
  if(code && /^[A-Z]{3}$/.test(code) && airports.some(r=>r[0].endsWith('('+code+')'))) find.value=code;
  function choices(preferred) {
    const older = dates.filter(p => p < select.value);
    compare.replaceChildren(new Option('No comparison',''));
    for (const p of older) compare.add(new Option(p,p));
    const priorYear = String(Number(select.value.slice(0,4))-1) + select.value.slice(4);
    compare.value = preferred === '' || older.includes(preferred) ? preferred :
      (older.includes(priorYear) ? priorYear : '');
    const baseline='2019'+select.value.slice(4);
    $('rank-baseline').hidden=!older.includes(baseline);
    $('rank-baseline').textContent='Compare with '+baseline;
    $('rank-baseline').onclick=()=>{compare.value=baseline; update(true);};
  }
  function update(save) {
    if(!compare.value) order.value='position';
    order.disabled=!compare.value;
    const records=periods[select.value];
    const ids=new Set(records.map(([,name,province])=>station(name,province)));
    for(const id of picks) if(!ids.has(id)) picks.delete(id);
    renderLeaders(select.value,records);
    renderTable();
    const share=new URL(location.pathname, location.origin);
    share.search=new URLSearchParams({period:select.value,against:compare.value});
    $('share-period').href=share.href;
    if(save) history.replaceState(null,'',share);
  }
  choices(params.get('against'));
  $('pair-title').hidden=false;
  update(false);
  $('period-control').hidden=false;
  $('rank-actions').hidden=false;
  topTen.onclick=()=>{
    topTen.setAttribute('aria-pressed',String(topTen.getAttribute('aria-pressed')!=='true'));
    renderTable();
  };
  $('rank-reset').onclick=()=>{
    find.value='';
    topTen.setAttribute('aria-pressed','false');
    order.value='position';
    picks.clear();
    select.value=dates[0];
    choices(null);
    update(true);
  };
  $('rank-export').onclick=()=>{
    const csv=rankCSV(visible,{measure,period:select.value,against:compare.value,
      source:document.querySelector('#rank-notes a').href,checked});
    const link=node('a');
    link.download='airport-ranks-'+select.value+'.csv';
    link.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  select.onchange=()=>{choices(null);update(true);};
  compare.onchange=()=>update(true);
  order.onchange=renderTable;
  find.oninput=renderTable;
}
init().catch(() => {
  $('rank-summary').append(' Historic period selection is unavailable. The latest ranking is shown.');
});
