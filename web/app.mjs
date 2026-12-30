import {passengerCount, selectRows, sourceLink} from './model.mjs?v=3';
import {charts} from './chart.mjs?v=gate5';
import {setupFinder, orderedRecords} from './airport-finder.mjs?v=2';
let chart;
const base = new URL('./', import.meta.url);
const $ = id => document.getElementById(id);
const group = $('group'), facet = $('facet'), query = $('query'), output = $('rows'), status = $('status');
const params = new URLSearchParams(location.search);
let rows = [], found = [], page = 0;
let take;
const cached = new Map();

async function fetchJSON(path) {
  const response = await fetch(new URL(path, base));
  if (!response.ok) throw new Error('Download failed');
  return response.json();
}
function el(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
function options(select, labels, first) {
  select.replaceChildren();
  if (first) select.add(new Option(first, ''));
  for (const label of labels) select.add(new Option(label, label));
}
function field(dl, label, value) {
  dl.append(el('dt', label), el('dd', String(value)));
}
async function historyFor(row) {
  const key = String(row[7]);
  const bucket = [...key].reduce((sum, c) => sum + c.codePointAt(0), 0) % 257;
  const file='data/details/'+bucket+'.json';
  if(!cached.has(file)) cached.set(file,await fetchJSON(file));
  const series=cached.get(file)[key];
  if(!series?.length)throw Error('Missing history');
  return series;
}
function draw(cfg) {
  output.replaceChildren();
  for (const row of found.slice(page * take, (page + 1) * take)) {
    const item = el('li'), title = el('h3', row[0]), details = el('dl');
    for (const i of cfg.show) {
      if (row[i] !== '' && row[i] != null) field(details, cfg.columns[i], i === 4 ? passengerCount(row[i]) : row[i]);
    }
    const graph=el('button','Graph this history');
    graph.type='button';graph.className='secondary';
    graph.onclick=()=>chart.open(row);
    item.append(title, details, graph, document.createTextNode(' '));
    for (const [i,label] of cfg.links || []) {
      const url = sourceLink(row[i]);
      if (url) { const a=el('a', label); a.href=url; item.append(a, document.createTextNode(' ')); }
    }
    if (cfg.detailFile && row[cfg.detailFile]) {
      const more=el('details'); more.append(el('summary',cfg.detailLabel));
      more.addEventListener('toggle', async () => {
        if (!more.open || more.dataset.loaded) return;
        more.dataset.loaded='yes';
        try {
          const detail=await historyFor(row);
          const wrapper=el('div'); wrapper.className='scroll';
          const table=el('table'), head=el('tr');
          for (const label of cfg.detailColumns) head.append(el('th',label));
          const thead=el('thead');
          thead.append(head);const tbody=el('tbody');
          table.className='history';
          for (const [period, ...counts] of detail) {
            const tr=el('tr');
            tr.append(el('td',period));
            for (const count of counts) tr.append(el('td',passengerCount(count)));
            tbody.append(tr);
          }
          table.append(thead,tbody);wrapper.append(table);more.append(wrapper);
        } catch {delete more.dataset.loaded;more.append(el('p','Could not load this history. Reopen to retry.'));}
      }); item.append(more);
    }
    output.append(item);
  }
  status.textContent = found.length ? found.length.toLocaleString('en-CA')+' matches · Showing '+(page*take+1)+'–'+Math.min((page+1)*take,found.length) : 'No matches. Try another search or change the filters.';
  $('prev').disabled=page===0; $('next').disabled=(page+1)*take>=found.length;
}
const checkpoints = fetchJSON('data/checkpoints.json');
const configuration = fetchJSON('config.json?v=pace1');
Promise.all([import('./pace.mjs'), configuration, checkpoints])
  .then(([module, cfg, data])=>module.comparison(cfg, data))
  .catch(()=>{ /* The published two-month result is available offline. */ });

async function main() {
  const [cfg,index] = await Promise.all([configuration,fetchJSON('data/index.json')]);
  const groups=await Promise.all(index.groups.map(async g=>{
    const records=await fetchJSON('data/'+g.file);
    cached.set(g.file,records);
    return records;
  }));
  take=cfg.recordBatch||20;
  chart=charts(cfg,historyFor,groups.flat());
  $('checked').textContent='Source checked '+index.checked_at.slice(0,10);
  options(group,index.groups.map(i=>i.label),cfg.allowAll?'All '+cfg.groupLabel.toLowerCase():'');
  const requested=params.get('group'); const defaults=cfg.defaultGroup;
  const hasSearch=['q','facet','extra','scope'].some(k=>params.has(k));
  group.value=!requested&&cfg.allowAll&&hasSearch?'':index.groups.some(g=>g.label===requested)?requested:(index.groups.some(g=>g.label===defaults)?defaults:(cfg.allowAll?'':index.groups.at(-1).label));
  query.value=params.get('q')||'';
  const shortlist=JSON.parse($('airport-list').dataset.shortlist);
  const annual=cfg.series.find(s=>s.key==='annual').name, keys=new Set(shortlist.keys);
  const listed=row=>row[1]!==annual||keys.has(row[7]);
  const toggles=[$('all-airports'),$('all-results')];
  const linkedOutside=groups.flat().some(r=>!listed(r)&&(r[7]===params.get('against')||
    (r[7]===params.get('airport')&&!query.value.trim()&&!params.get('facet'))));
  for(const toggle of toggles){
    toggle.checked=params.get('airports')==='all'||linkedOutside||!keys.size;
    toggle.onchange=()=>{
      for(const other of toggles)other.checked=toggle.checked;
      filter(true,true);
    };
  }
  $('all-label').textContent='Show all '+passengerCount(shortlist.total)+' airports';
  function filter(updateURL,keepPeriod=false,selection=null) {
    page=0;
    const extra = $('extra')?.value;
    const near = $('radius')?.value;
    const lat = $('latitude')?.value, lon = $('longitude')?.value;
    if (near && (!lat || !lon)) {status.textContent='Enter latitude and longitude to search within this radius.'; output.replaceChildren(); found=[]; $('next').disabled=true; $('prev').disabled=true; return;}
    const rad = degree => degree * Math.PI / 180;
    function inRadius(row) {
      if (!near) return true;
      if (!row[10] || !row[11]) return false;
      const a=Math.sin(rad(row[10]-Number(lat))/2)**2 + Math.cos(rad(Number(lat)))*Math.cos(rad(row[10]))*Math.sin(rad(row[11]-Number(lon))/2)**2;
      return 12742*Math.asin(Math.sqrt(Math.min(1,a)))<=Number(near);
    }
    const full=toggles[0].checked, searching=!!(query.value.trim()||facet.value);
    const peers=full?rows:rows.filter(listed);
    const annualView=!group.value||group.value===annual;
    $('airport-list').hidden=toggles[1].parentElement.hidden=!annualView;
    $('list-rule').textContent=(full?'The full list includes smaller airports and short histories. ':
      searching?'Your search covers every airport. The comparison menu uses the shortlist. ':'')+
      'The shortlist includes '+keys.size+' airports with at least '+passengerCount(shortlist.minimumMovements)+
      ' passenger movements in '+shortlist.end+' and positive totals in at least '+shortlist.positiveYears+
      ' of the '+shortlist.windowYears+' years from '+shortlist.start+' to '+shortlist.end+'. ';
    const find=el('a','Search the full archive');find.href='#form';$('list-rule').append(find);
    found=selectRows(searching?rows:peers,query.value,facet.value,cfg.facetIndex,r=>(!extra||r[cfg.extraFacet]===extra)&&inRadius(r));
    if(updateURL) {
      const url=new URL(location.href);
      for(const [key,val] of [['group',group.value],['facet',facet.value],['q',query.value.trim()],['extra',extra]]) {
        if(val) url.searchParams.set(key,val); else url.searchParams.delete(key);
      }
      if(full)url.searchParams.set('airports','all');else url.searchParams.delete('airports');
      if(!group.value && cfg.allowAll) url.searchParams.set('scope','all'); else url.searchParams.delete('scope');
      history.replaceState(null,'',url);
    }
    $('no-chart').hidden=Boolean(found.length);
    $('record-order').querySelector('[value="count"]').disabled=!group.value;
    if(!group.value&&$('record-order').value==='count')$('record-order').value='name';
    sortRecords();
    chart.show(peers,found,updateURL,keepPeriod,selection);
  }
  function sortRecords(){
    page=0;
    const order=$('record-order').value;
    found=orderedRecords(found,order);
    $('sort-note').hidden=order!=='count';
    draw(cfg);
  }
  $('record-order').onchange=sortRecords;
  function load(selectedFacet='', updateURL=true,selection=null) {
    rows=index.groups.filter(g=>!group.value||g.label===group.value).flatMap(g=>cached.get(g.file));
    const values=[...new Set(rows.map(r=>r[cfg.facetIndex]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
    options(facet,values,'All');
    facet.value=values.includes(selectedFacet)?selectedFacet:'';
    filter(updateURL,false,selection);
  }
  group.addEventListener('change',()=>load());
  $('extra')?.addEventListener('change',()=>filter(true));
  facet.addEventListener('change',()=>filter(true));
  $('form').addEventListener('submit',e=>{
    e.preventDefault();filter(true);
    if(found.length){$('traffic').focus({preventScroll:true});($('airport-list').hidden?$('traffic'):$('airport-list')).scrollIntoView();}
    else status.focus();
  });
  $('clear').addEventListener('click',()=>{query.value='';facet.value='';if($('extra'))$('extra').value='';if($('radius'))$('radius').value='';filter(true);query.focus();});
  for(const [id,step] of [['prev',-1],['next',1]]) $(id).addEventListener('click',()=>{page+=step;draw(cfg);status.focus();});
  setupFinder(groups.flat(),cfg,(chosen,compare)=>{
    const primary=$('airport').value,secondary=$('against').value;
    const selection=compare?{airport:primary,against:chosen[7]}:
      {airport:chosen[7],against:chosen[7]===secondary?primary:secondary};
    if(groups.flat().some(row=>[selection.airport,selection.against].includes(row[7])&&!listed(row)))
      for(const toggle of toggles)toggle.checked=true;
    group.value=chosen[1];
    query.value='';
    load('',true,selection);
    $('traffic').focus({preventScroll:true});
    $('view').scrollIntoView({block:'start'});
  });
  load(params.get('facet')||'',false);
  Promise.all([import('./gates.mjs'),checkpoints])
    .then(([module,data])=>module.board(cfg,data))
    .catch(()=>{
      $('gate-loading').textContent='The screening comparison could not load. The main airport charts use separate files.';
      if(location.hash==='#gates')$('gate-tour').open=true;
    });
}
main().catch(()=>{status.textContent='The search index could not be loaded. The saved results below are available.';});

// Keep the catalogue's update link with the data, clear of the illustrated heading.
const introNotice=document.querySelector('.terminal .guide');
function placeNotice(){
  const stamp=introNotice.querySelector('cc-notice');
  if(stamp){
    noticeObserver.disconnect();
    document.querySelector('#sources .edition').after(stamp);
  }
}
const noticeObserver=new MutationObserver(placeNotice);
noticeObserver.observe(introNotice,{childList:true});
placeNotice();
