import {rent,incrementalRent,bandRows} from './rent-model.mjs?v=2';
import {setTools} from './yvr-tools.mjs';
const el=id=>document.getElementById(id),input=el('income'),slide=el('slide'),out=el('totals'),share=el('share');
const money=cents=>(cents/100).toLocaleString('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0});
const params=new URLSearchParams(location.search);
if(params.has('millions'))input.value=params.get('millions');
function add(parent,tag,text){
 const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
}
function draw(){
 const dollars=Math.round(input.valueAsNumber*1e6),q=input.validity.valid?rent(dollars):null;
 out.replaceChildren();
 el('add').disabled=!q||dollars>4999e6;
 el('subtract').disabled=!q||dollars<1e6;
 for(const button of document.querySelectorAll('[data-m]')){
  button.setAttribute('aria-pressed',String(!!q&&Number(button.dataset.m)*1e6===dollars));
 }
 el('exports').hidden=el('next-amount').hidden=share.hidden=el('bands').hidden=!q;
 if(!q){out.textContent='Enter 0 to 5,000 million with up to two decimal places.';return}
 slide.value=input.value;
 slide.setAttribute('aria-valuetext',money(dollars*100));
 const addition=incrementalRent(dollars);
 el('next-amount').textContent=addition==null?
  'The next $1 million would exceed this calculator’s $5 billion limit.':
  'Another $1 million in revenue would add '+money(addition)+' in rent.';
 const item=add(out,'div','Annual rent');
 add(item,'strong',money(q.total));
 add(item,'span',dollars?(q.total/dollars).toFixed(2)+'% of revenue':'No revenue');
 const next=add(out,'div','On the next dollar');
 add(next,'strong',q.next+'¢');
 add(next,'span','Earlier bands stay the same');
 el('bands').caption.textContent='At '+money(dollars*100)+' of annual revenue';
 const max=Math.max(...q.parts,1);
 [...el('bands').tBodies[0].rows].forEach((row,i)=>{
  const cell=row.cells[2];cell.textContent=money(q.parts[i]);
  const rail=add(cell,'span','');rail.className='rail';
  add(rail,'i','').style.width=100*q.parts[i]/max+'%';
 });
 const url=new URL(location.href);url.search=new URLSearchParams({millions:input.value});url.hash='calculator';share.href=url;
 setTools('airport-rent-'+dollars+'-CAD',bandRows(dollars,el('band-source').href));
}
for(const b of document.querySelectorAll('[data-m]'))b.onclick=()=>{input.value=b.dataset.m;draw()};
el('subtract').onclick=()=>{input.value=(input.valueAsNumber-1).toFixed(2);draw()};
el('add').onclick=()=>{input.value=(input.valueAsNumber+1).toFixed(2);draw()};
input.oninput=draw;slide.oninput=()=>{input.value=slide.value;draw()};
el('controls').hidden=out.hidden=false;draw();
