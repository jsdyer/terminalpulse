import {estimate,limits,valid,routeOptions,chargeRows} from './yvr-model.mjs?v=2';
import {setTools} from './yvr-tools.mjs';
const get=id=>document.getElementById(id);
const cfg=JSON.parse(get('fee-data').textContent),form=get('turn'),years=Object.keys(cfg.schedulesCents);
const money=n=>(n/100).toLocaleString('en-CA',{style:'currency',currency:'CAD'});
const count=n=>n.toLocaleString('en-CA');
const el=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
const yearNow=new Intl.DateTimeFormat('en',{timeZone:'America/Vancouver',year:'numeric'}).format(new Date());
const defaultYear=years.filter(y=>y<=yearNow).at(-1)||years[0];
if(yearNow>years.at(-1))get('past').hidden=false;
const keys=['engine','size','route',...Object.keys(limits)];
const parse=(k,v)=>k in limits?(v==null||v.trim()===''?NaN:Number(v)):v;
function updateRoutes(input,year,selected){
 const labels={canada:'Canada',us:'US preclearance',abroad:'Other international'};
 get('route-note').textContent=year+' fees in CAD for '+count(input.visits)+' visit'+(input.visits===1?'':'s')+' before tax. Choose a destination to update the bill.';
 const box=get('route-options');
 for(const {route,total} of routeOptions(cfg,year,input)){
  let button=box.querySelector('[data-route="'+route+'"]');
  if(!button) {
   button=el('button','');
   button.dataset.route=route;
   button.type='button';
   button.onclick=()=>{get('route').value=route;refresh()};
   box.append(button);
  }
  button.setAttribute('aria-pressed',String(route===input.route));
  const diff=total-selected;
  const delta=diff?money(Math.abs(diff))+(diff>0?' more':' less'):'Same fees';
  button.replaceChildren(el('span',labels[route]),el('strong',money(total)),
    el('small',route===input.route?'Selected':delta));
 }
}
function refresh(){
 const input=Object.fromEntries(keys.map(k=>[k,parse(k,get(k).value)])),year=get('schedule').value;
 for(const [i,b] of [...get('scenarios').children].entries())b.setAttribute('aria-pressed',String(keys.every(k=>cfg.examples[i][k]===input[k])));
 const ok=valid(input)&&form.checkValidity();
 get('routes').hidden=!ok;get('quick').hidden=!ok;get('ticket').hidden=!ok;get('invalid').hidden=ok;
 if(!ok)return;
 const {lines,turn,total}=estimate(cfg,year,input);
 get('quick-total').textContent=year+' selected fees · '+money(total)+' CAD for '+count(input.visits)+' visit'+(input.visits===1?'':'s')+' · See breakdown ↓';
 get('amount').textContent=money(total);
 get('caption').textContent=year+' · '+count(input.visits)+' visit'+(input.visits===1?'':'s')+' · CAD before tax';
 get('per').textContent=input.visits===1?'One landing and one departure':money(turn)+' per visit × '+count(input.visits)+' identical visits';
 const items=lines.map(r=>{
  const li=el('li',''),meter=el('span','','meter'),bar=el('i','');
  const formula=r.detail||count(r.quantity)+(r.minimum?' billed tonnes':r.quantity===1?' person':' people')+' × '+money(r.unit)+(r.minimum?' (minimum '+money(r.minimum)+')':'');
  bar.style.width=100*r.amount/turn+'%';meter.append(bar);
  li.append(el('b',r.label),el('strong',money(r.amount*input.visits)),el('span',formula+(input.visits>1?' · '+money(r.amount)+' per visit':'')),meter);
  return li;
 });
 get('charges').replaceChildren(...items);
 get('comparison').replaceChildren(...years.filter(y=>y!==year).map(y=>{
  const other=estimate(cfg,y,input).total,diff=other-total;
  return el('p','Same inputs at '+y+' rates · '+money(other)+(diff?' ('+money(Math.abs(diff))+(diff>0?' more)':' less)'):' (unchanged)'));
 }));
 get('pdf').href=cfg.schedulesCents[year].url+'#page=2';
 get('pdf').textContent='Check the '+year+' rates on pages 2–5 (PDF)';
 get('share').href='#'+new URLSearchParams({year,...input});
 updateRoutes(input,year,total);
 setTools('yvr-fees-'+year+'-'+input.route,chargeRows(cfg,year,input));
 if(location.hash.startsWith('#year='))history.replaceState(null,'',get('share').href);
}
function apply(input,year){
 for(const k of keys)get(k).value=input[k];
 get('schedule').value=year;
 refresh();
}
function restore(){
 const q=new URLSearchParams(location.hash.slice(1));
 const input=Object.fromEntries(keys.map(k=>[k,parse(k,q.get(k))]));
 const shared=q.has('year'),ok=shared&&years.includes(q.get('year'))&&valid(input);
 get('bad-link').hidden=!shared||ok;
 if(!shared&&form.dataset.ready)return;
 apply(ok?input:cfg.examples[0],ok?q.get('year'):defaultYear);
 if(shared)get('calculator').scrollIntoView();
 form.dataset.ready='yes';
}
for(const [k,[min,max]] of Object.entries(limits))Object.assign(get(k),{min,max});
for(const example of cfg.examples){
 const b=el('button',example.name);b.type='button';
 b.onclick=()=>{apply(example,get('schedule').value);get('bad-link').hidden=true};
 get('scenarios').append(b);
}
form.addEventListener('input',refresh);
form.addEventListener('submit',e=>e.preventDefault());
window.addEventListener('hashchange',restore);
get('calculator').hidden=false;
restore();
