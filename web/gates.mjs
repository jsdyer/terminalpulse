import {locations, race, restore, sharedMonths} from './gate-model.mjs';
import {passengerCount as count, sourceLink} from './model.mjs?v=3';

const get = id => document.getElementById('gate-'+id);
const monthName = date => new Date(date+'-01T00:00:00Z').toLocaleDateString('en-CA',
  {year:'numeric',month:'long',timeZone:'UTC'});
const labels = ['Domestic','Canada–US','Other international','Non-passengers'];
function el(tag, text) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  return item;
}

export function board(cfg, data) {
  const airports = locations(data,cfg.airportCodes);
  const series = cfg.series.find(s=>s.key==='monthly');
  const examples = cfg.gateExamples;
  const params = new URLSearchParams(location.search);
  let view = restore(airports, examples, params.get('gates'));
  const stages = [...get('stages').children];
  const steps = ['Add Canada–US →','Add other international →','Add non-passengers →','Start again ↺'];
  const categories = ['Domestic passengers','Domestic and Canada–US passengers','All passengers','Everyone screened at pre-board checkpoints'];

  const address = () => {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('gates',[view.first.code,view.second.code,view.month,view.stage].join('.'));
    url.hash='gates';
    return url;
  };
  function draw(write=true) {
    const {first,second,month,stage} = view;
    const {lanes,scale,leader,gap,flipped} = race(view);
    const date = monthName(month);
    const path = address();
    get('link').href=path;
    if(write) {
      const current = new URL(location.href);
      current.searchParams.set('gates',path.searchParams.get('gates'));
      current.hash='gates';
      history.replaceState(null,'',current);
    }
    get('date').textContent = date;
    get('step').textContent = steps[stage-1];
    for (const item of stages) {
      item.setAttribute('aria-pressed',String(+item.dataset.step===stage));
      item.classList.toggle('included', +item.dataset.step <= stage);
    }
    for(const [i,example] of examples.entries()) {
      const selected = example.codes[0]===first.code && example.codes[1]===second.code && example.month===month;
      get('examples').children[i].setAttribute('aria-pressed',String(selected));
    }
    get('first').value=first.code;
    get('second').value=second.code;
    get('month').replaceChildren(...sharedMonths(first,second).map(m=>new Option(monthName(m),m)));
    get('month').value=month;
    get('lanes').replaceChildren(...lanes.map(({point,parts,count:n,full})=>{
      const lane=el('button');
      lane.type='button';
      lane.className='gate-lane';
      lane.setAttribute('aria-label',point.city+' · '+categories[stage-1]+' · '+count(n)+'. Check the counts.');
      lane.setAttribute('aria-controls','gate-records');
      const name=el('span');
      name.append(el('b',point.code),point.city);
      const track=el('span');
      track.className='gate-track';
      track.setAttribute('aria-hidden','true');
      // An incomplete breakdown must never look like a complete stack.
      if(n!=null) {
        for(const [i,value] of (full?parts:[n]).entries()) {
          const bar=el('i');
          bar.className=full ? 'gate-fill-'+i : 'gate-plain';
          bar.title=(full?labels[i]:categories[stage-1])+' · '+count(value);
          bar.style.width=(value/scale*100)+'%';
          track.append(bar);
        }
      }
      lane.append(name, track, el('strong',count(n)));
      lane.onclick=()=>{
        get('records').open=true;
        get('records').querySelector('summary').focus();
        get('records').scrollIntoView({block:'start'});
      };
      return lane;
    }));
    const incomplete=lanes.some(lane=>!lane.full);
    get('lead').textContent=gap===null?'No comparable count':gap===0?'The counts match':
      (flipped?'The lead flips. ':'')+leader+' leads by '+count(gap);
    const extra=lanes.map(lane=>count(lane.parts.at(-1))+' in '+lane.point.city).join(' and ');
    get('note').textContent=stage===4 ? 'Non-passengers added '+extra+'. These can include crews and staff helping travellers at pre-board security.' :
      stage===3 ? 'That counts all passengers. Who else went through pre-board security?' :
      stage===2 ? 'Canada–US screenings · '+extra+'.' : 'Start with domestic passengers. Add the other groups one at a time.';
    get('axis').textContent=categories[stage-1]+' · Bars run from 0 to '+count(scale)+' screenings.'+
      (incomplete?' Missing sectors stay unknown. Grey bars use published totals only.':'');
    get('names').textContent = 'REF_DATE '+month+' · '+lanes.map(({point})=>point.code+' · '+point.geo).join(' and ');
    get('caption').textContent = date+' · Number of screenings';
    get('label-a').textContent=first.code;
    get('label-b').textContent=second.code;
    get('rows').replaceChildren(...[1,2,3,0,4,5].map(i=>{
      const tr=el('tr');
      const th=el('th',data.columns[i]);
      th.scope='row';
      tr.append(th, ...lanes.map(l=>el('td',count(l.row[i]))));
      if(i===[1,2,0,5][stage-1])tr.className='gate-recent';
      return tr;
    }));
    const chart=new URLSearchParams({group:series.name,airport:'monthly-'+first.geo,against:'monthly-'+second.geo,period:month});
    get('history').href='?'+chart+'#traffic';
  }

  for(const [index,button] of stages.entries()) button.onclick=()=>{view.stage=index+1;draw();};
  get('step').onclick=()=>{view.stage=view.stage%4+1;draw();};
  for(const example of examples) {
    const item=el('button',example.label);
    item.type='button';
    item.title=example.codes.join(' and ')+' · '+monthName(example.month);
    item.onclick=()=>{
      view=restore(airports,examples,[...example.codes,example.month,1].join('.'));
      draw();
    };
    get('examples').append(item);
  }
  for(const [name,other] of [['first','second'],['second','first']]){
    const input=get(name);
    for(const point of airports) input.add(new Option(point.city+' · '+point.code,point.code));
    input.onchange=()=>{
      const picked=airports.find(point=>point.code===input.value);
      if(picked===view[other])view[other]=view[name];
      view[name]=picked;
      const common=sharedMonths(view.first,view.second);
      if(!common.includes(view.month)) view.month=common[0];
      draw();
    };
  }
  get('month').onchange=()=>{view.month=get('month').value;draw();};
  get('source').href=sourceLink(cfg.inputs.monthly);
  get('table').href=sourceLink(series.url);
  get('checked').textContent='Statistics Canada · Table 23-10-0312-01 · Checked '+data.checked.slice(0,10)+' UTC';
  const first=race({...restore(airports,examples),stage:3});
  get('teaser').textContent=first.lanes.map(l=>l.point.city).join(' and ')+
    ' were '+count(first.gap)+' passengers apart. Can one more row flip the lead?';
  draw(false);
  get('loading').hidden=true;
  get('board').hidden=false;
  if(location.hash==='#gates' || params.has('gates') && !location.hash){
    get('tour').open=true;
    document.getElementById('gates').scrollIntoView({block:'start'});
  }
}
