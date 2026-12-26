import {city} from './gate-model.mjs';
import {calendar, passengerCount, sourceLink, tickStep} from './model.mjs?v=3';

import {anchors, brief, comparisons, flightCsv} from './flight.mjs';

const $ = id => document.getElementById(id);
const ink = ['#005cc0','#bf451e'];
const short = new Intl.NumberFormat('en-CA',{notation:'compact',maximumFractionDigits:2});
const months = Array.from({length:12},(_,i)=>new Date(2020,i,1).toLocaleString('en-CA',{month:'long'}));
const monthName = n => months[n-1];
const period = d => d.length===4 ? d : monthName(+d.slice(5))+' '+d.slice(0,4);
const text = (tag, value) => Object.assign(document.createElement(tag), {textContent:value});
function svg(tag,attrs,parent,label) {
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [k,v] of Object.entries(attrs)) e.setAttribute(k,v);
  if (label != null) e.textContent=label;
  parent.append(e);
  return e;
}
function plot(rows, names, select) {
  const graph=$('graph'), w=Math.max(190,graph.clientWidth), left=w<360?48:62, right=w-19;
  const top=16, bottom=w<480?180:224, height=bottom+36;
  const max=Math.max(0,...rows.flatMap(r=>r.counts));
  const step=tickStep(max), ceiling=step*Math.max(1,Math.ceil(max/step));
  const x=i=>rows.length===1?(left+right)/2:left+(right-left)*i/(rows.length-1);
  const y=n=>bottom-(bottom-top)*n/ceiling;
  graph.replaceChildren();
  graph.setAttribute('viewBox',`0 0 ${w} ${height}`);
  graph.setAttribute('aria-label',names.join(' and ')+' · '+period(rows[0].date)+' to '+period(rows.at(-1).date)+'. Use the period control for exact passenger counts.');
  const gradient=svg('linearGradient',{id:'flight-fade',x1:0,y1:0,x2:0,y2:1},svg('defs',{},graph));
  svg('stop',{offset:0,'stop-color':'#1b8dfa','stop-opacity':.24},gradient);
  svg('stop',{offset:1,'stop-color':'#1b8dfa','stop-opacity':.025},gradient);
  for(let n=0;n<=ceiling;n+=step){
    svg('line',{x1:left,x2:right,y1:y(n),y2:y(n),stroke:n?'#dae4ef':'#869bb4','stroke-dasharray':n?'3 4':'none'},graph);
    svg('text',{x:left-7,y:y(n)+4,'text-anchor':'end'},graph,short.format(n));
  }
  const monthly=rows[0].date.length>4&&!$('month').value;
  const labels=Math.min(rows.length,Math.max(2,1+Math.floor((right-left)/(monthly?103:51))));
  const ticks=[];
  for(let i=0;i<labels;i++){
    const j=Math.round(i*(rows.length-1)/Math.max(1,labels-1)), d=rows[j].date;
    ticks.push(svg('text',{x:x(j),y:bottom+23,'text-anchor':monthly&&i===labels-1?'end':'middle'},graph,
      monthly ? monthName(+d.slice(5)).slice(0,3)+' '+d.slice(0,4) : d.slice(0,4)));
  }
  names.forEach((_,s)=>{
    let segment=[];
    function finish(){
      if(!segment.length)return;
      const points=segment.join(' ');
      if(names.length===1)svg('polygon',{points:points+' '+segment.at(-1).split(',')[0]+','+bottom+' '+segment[0].split(',')[0]+','+bottom,fill:'url(#flight-fade)'},graph);
      svg('polyline',{points,fill:'none',stroke:ink[s],'stroke-width':2.8,'stroke-linejoin':'round','stroke-linecap':'round','stroke-dasharray':s?'6 5':'none'},graph);
      if(segment.length===1||rows.length<35)for(const p of segment){
        const [cx,cy]=p.split(',');
        svg('circle',{cx,cy,r:3.4,fill:'#fff',stroke:ink[s],'stroke-width':1.9},graph);
      }
      segment=[];
    }
    rows.forEach((r,i)=>r.counts[s]==null ? finish() : segment.push(x(i)+','+y(r.counts[s])));
    finish();
  });
  const cursor=svg('g',{'pointer-events':'none'},graph);
  const labelWidths=ticks.map(t=>[t.getBBox().x,t.getBBox().x+t.getBBox().width]);
  function inspect(e,save) {
    const px=e.clientX-graph.getBoundingClientRect().left;
    select(Math.max(0,Math.min(rows.length-1,Math.round((px-left)/(right-left)*(rows.length-1)))),save);
  }
  graph.onpointermove=e=>{if(e.pointerType==='mouse')inspect(e,false);};
  graph.onclick=e=>inspect(e,true);
  return i=>{
    cursor.replaceChildren();
    const d=rows[i].date;
    const label=monthly ? monthName(+d.slice(5)).slice(0,3)+' '+d.slice(0,4) : d.slice(0,4);
    const width=monthly?82:52;
    const at=Math.max(width/2,Math.min(x(i),w-width/2));
    ticks.forEach((t,j)=>{
      const [a,b]=labelWidths[j];
      t.style.visibility=a<at+width/2+6&&b>at-width/2-6?'hidden':'';
    });
    svg('line',{x1:x(i),x2:x(i),y1:top,y2:bottom+7,stroke:'#203956','stroke-dasharray':'3 3'},cursor);
    svg('rect',{x:at-width/2,y:bottom+6,width,height:27,rx:6,fill:'#0b1b36'},cursor);
    svg('text',{x:at,y:bottom+24,'text-anchor':'middle',class:'flight-pin'},cursor,label);
    rows[i].counts.forEach((n,s)=>{
      if(n==null)return;
      svg('circle',{cx:x(i),cy:y(n),r:10,fill:ink[s],opacity:.16},cursor);
      svg('circle',{cx:x(i),cy:y(n),r:6,fill:ink[s],stroke:'#fff','stroke-width':2},cursor);
    });
  };
}

export function charts(cfg, historyFor, allGroups) {
  const panel=$('traffic'), primary=$('airport'), second=$('against'), sector=$('sector'), month=$('month'), slider=$('period');
  const params=new URLSearchParams(location.search);
  const monthly=cfg.series.find(s=>s.key==='monthly').name;
  const preferred=cfg.chartAirport;
  let all=[], matches=[], serial=0, data=[], airports=[], axis=[], cursor, pos=0, pinned=0;
  let points, rankPath;
  const airportLabel=r=>r[0]+' · '+r[2];
  function fill(select,rows,empty,measure=false){
    select.replaceChildren();
    if(empty)select.add(new Option(empty,''));
    for(const r of rows)select.add(new Option(airportLabel(r)+(measure?' · '+r[1]:''),r[7]));
  }
  for(let i=1;i<=12;i++)month.add(new Option(monthName(i)+' only',String(i).padStart(2,'0')));
  if(['1','2','3','4'].includes(params.get('sector')))sector.value=params.get('sector');
  if([...month.options].some(o=>o.value===params.get('month')))month.value=params.get('month');

  // Use the same peers as the full comparison selector. The available codes
  // change with the chosen measure, province and shortlist.
  function shortcuts(peers) {
    const list=$('peers');
    const focused=list.contains(document.activeElement) && document.activeElement.dataset.airport;
    list.replaceChildren();
    for(const code of Object.values(cfg.airportCodes||{})) {
      const row=peers.find(r=>r[0].endsWith('('+code+')'));
      if(!row) continue;
      const button=text('button',city(row[0])+' · '+code);
      button.type='button';
      button.dataset.airport=row[7];
      button.title=row[0];
      button.setAttribute('aria-label','Compare with '+row[0]);
      button.setAttribute('aria-pressed',String(second.value===row[7]));
      button.onclick=()=>{
        second.value=second.value===row[7]?'':row[7];
        second.dispatchEvent(new Event('change',{bubbles:true}));
      };
      list.append(button);
      if(focused===row[7])button.focus({preventScroll:true});
    }
    $('quick').hidden=!list.childElementCount;
  }
  function url(){
    const u=new URL(location.href);
    for(const [k,v] of Object.entries({airport:primary.value,against:second.value,sector:sector.value==='1'?'':sector.value,month:month.value,period:axis[pos]?.date})){
      if(v)u.searchParams.set(k,v);else u.searchParams.delete(k);
    }
    u.hash='traffic';
    return u;
  }
  function shareLink(date) {
    // Share the chart selection without unrelated search terms or form entries.
    const link=new URL(location.pathname,location.origin);
    link.searchParams.set('group',airports[0][1]);
    if($('all-airports').checked)link.searchParams.set('airports','all');
    for(const [key,value] of Object.entries({airport:primary.value,against:second.value,
        sector:sector.value==='1'?'':sector.value,month:month.value,period:date})){
      if(value)link.searchParams.set(key,value);
    }
    link.hash='traffic';
    return link;
  }

  function table(){
    const title=$('flight-heading');
    title.replaceChildren();
    for(const label of ['Period',...airports.map(r=>r[0])]){
      const th=text('th',label);th.scope='col';title.append(th);
    }
    $('flight-caption').textContent=$('measure').textContent;
    const rows=document.createDocumentFragment();
    for(const {date,counts} of axis.slice().reverse()){
      const row=text('tr',''),head=text('th',''),a=text('a',period(date));
      head.scope='row';a.href=shareLink(date);head.append(a);row.append(head);
      for(const n of counts)row.append(text('td',passengerCount(n)));
      rows.append(row);
    }
    $('flight-rows').replaceChildren(rows);
    $('flight-rule').textContent='Change is the difference divided by the earlier count for the same traffic category, using the same month for screening. The earlier count must be above zero. Peak and latest use published counts at '+airports[0][0]+' in the displayed series. Peak uses the most recent tie.';
  }

  function jumps(index){
    const base='2019'+axis[index].date.slice(4);
    const baseline=axis.findIndex(row=>row.date===base && row.counts[0]!=null);
    for(const [id,at] of [['2019',baseline],['peak',points.high],['latest',points.latest]]){
      const button=$('flight-'+id);
      button.disabled=at<0;
      button.title=at<0?'No published count for this selection':period(axis[at].date)+' · '+airports[0][0];
      button.dataset.index=at;
      button.setAttribute('aria-pressed',String(index===at));
    }
  }

  function inspect(i,save){
    if(i!==pos || save)select(i,save);
  }

  function select(i,save){
    if(!axis[i])return;
    pos=i;
    const {date,counts}=axis[i];
    slider.value=i;
    slider.setAttribute('aria-valuetext',period(date)+' · '+counts.map(passengerCount).join(' and '));
    $('earlier').disabled=i===0;
    $('later').disabled=i===axis.length-1;
    $('when').textContent=period(date);
    $('flight-date').value=date;
    $('flight-note').textContent=brief(axis,i,points.high,airports.map(r=>r[0]),period);
    jumps(i);
    $('totals').replaceChildren();
    airports.forEach((r,s)=>{
      const box=text('div',''), n=counts[s], name=text('strong',r[0]);
      name.className='key key'+s;
      const count=text('b',passengerCount(n));
      if(Number.isSafeInteger(n)) count.className='digits';
      box.append(name,count);
      const refs=comparisons(axis,i,s);
      const notes=text('small','');
      for(const {base,ref,change} of refs) {
        const note=text('span',''),delta=text('em',change);
        note.append(delta,' vs '+period(base)+' ('+passengerCount(ref)+')');
        notes.append(note);
      }
      if(!refs.length)notes.textContent=n==null?'No published count here.':'No comparable percentage.';
      box.append(notes);
      $('totals').append(box);
    });
    cursor(i);
    const link=shareLink(date);
    if($('share').href!==link.href) {
      $('flight-copy').textContent='Copy chart link';
      $('share').hidden=true;
    }
    $('share').href=link;
    $('rank-link').href=rankPath+'?period='+date;
    $('rank-link').textContent='Rank airports · '+period(date)+' · All traffic';
    if(save || i===pinned){
      const list=$('flight-rows');
      list.querySelector('[aria-current]')?.removeAttribute('aria-current');
      list.children[axis.length-1-i]?.setAttribute('aria-current','true');
    }
    if(save){
      pinned=i;
      const current=url();
      current.hash=location.hash;
      history.replaceState(null,'',current);
    }
  }
  function paint(date,save){
    axis=calendar(data,+sector.value,month.value);
    const swap=$('swap');
    if(!swap.hidden){
      const target=new URL(swap.href);
      if(sector.value==='1')target.searchParams.delete('sector');
      else target.searchParams.set('sector',sector.value);
      swap.href=target;
    }
    $('chart-body').hidden=!axis.length;
    if(!axis.length){$('chart-status').textContent='No dates for this month. Choose another month.';return;}
    const names=airports.map(r=>r[0]), isMonth=airports[0][1]===monthly;
    const label=sector.selectedOptions[0].text;
    $('measure').textContent=airports[0][1]+' · '+label+(month.value?' · '+monthName(+month.value)+' only':'');
    $('chart-status').textContent=isMonth?'Counts people screened at security each month.':'Counts passengers boarding and leaving aircraft each year. One person can count more than once.';
    $('gap').textContent=axis.every(r=>r.counts.every(n=>n==null))?'No counts were published for this selection. Try all traffic.':'Gaps mean no published count. A point at zero is a reported zero.';
    slider.max=axis.length-1;
    points=anchors(axis);
    const dates=$('flight-date');
    dates.replaceChildren();
    for(const {date} of axis.slice().reverse())dates.add(new Option(period(date),date));
    table();
    cursor=plot(axis,names,inspect);
    const i=axis.findIndex(r=>r.date===date);
    const last=points.latest;
    pinned=i>=0?i:last>=0?last:axis.length-1;
    select(pinned,save);
  }
  async function load(compare,date,save){
    const version=++serial, row=matches.find(r=>r[7]===primary.value);
    $('chart-body').hidden=true;
    data=[];axis=[];
    if(!row)return;
    const peers=all.filter(r=>r[1]===row[1]&&r[7]!==row[7]);
    fill(second,peers,'One airport');
    if(peers.some(r=>r[7]===compare))second.value=compare;
    primary.title=primary.selectedOptions[0].text;
    second.title=second.selectedOptions[0].text;
    shortcuts(peers);
    airports=[row,...peers.filter(r=>r[7]===second.value)];
    $('month-label').hidden=row[1]!==monthly;
    if(row[1]!==monthly)month.value='';
    $('chart-status').textContent='Loading passenger history…';
    $('chart-source').href=sourceLink(row[8]);
    const matched=airports.filter(r=>cfg.planeHere?.[r[7].replace(/^(annual|monthly)-/,'')]);
    const link=document.createElement('a');
    const query=new URLSearchParams();
    matched.forEach((r,i)=>query.set(i?'b':'a',cfg.planeHere[r[7].replace(/^(annual|monthly)-/,'')]));
    if(query.get('a')==='169' && !query.has('b'))query.set('b','161');
    link.href='https://coolcode.ca/planehere/airport-traffic/'+(matched.length?'?'+query:'');
    link.textContent='Explore aircraft movements'+(matched.length?' at '+matched.map(r=>r[0]).join(' and '):' in Canada')+' in Plane Here';
    $('plane-links').replaceChildren(link,'. A training circuit can add aircraft movements even when nobody boards.');
    const other=cfg.series.find(s=>s.name!==row[1]);
    const otherRow=allGroups.find(r=>r[1]===other.name&&r[0]===row[0]&&r[2]===row[2]);
    const target=otherRow || allGroups.find(r=>r[1]===other.name&&r[0].endsWith('('+preferred+')'));
    const swap=$('swap');
    $('active-mode').textContent=row[1]===monthly?'Monthly screening':'Annual movements';
    $('modes').classList.toggle('monthly',row[1]===monthly);
    $('traffic').classList.toggle('monthly',row[1]===monthly);
    swap.hidden=!target;
    if(target){
      swap.textContent=(other.name===monthly?'Monthly screening':'Annual movements')+(otherRow?'':' at '+preferred);
      const next=new URLSearchParams({group:other.name,airport:target[7]});
      const otherPeer=otherRow&&airports[1]&&allGroups.find(
        r=>r[1]===other.name&&r[0]===airports[1][0]&&r[2]===airports[1][2]);
      if(otherPeer)next.set('against',otherPeer[7]);
      if(sector.value!=='1')next.set('sector',sector.value);
      if($('all-airports').checked)next.set('airports','all');
      swap.href='?'+next+'#traffic';
    }
    const rank=cfg.rankings.find(r=>r.measure===row[1]);
    rankPath='results/'+rank.slug+'/';
    try{
      const series=await Promise.all(airports.map(historyFor));
      if(version!==serial)return;
      data=series;
      paint(date,save);
      if(!save&&location.hash==='#traffic')$('view').scrollIntoView({block:'start'});
    }catch{
      if(version===serial)$('chart-status').textContent='This history could not load. Choose an airport again or reopen the page.';
    }
  }
  $('graph').onpointerleave=()=>{if(!$('chart-body').hidden)inspect(pinned,false);};
  // Keep the chosen month or year when changing the primary airport,
  // so comparisons don't silently switch to each airport's latest count.
  primary.onchange=()=>load(second.value,axis[pinned]?.date,true);
  second.onchange=()=>load(second.value,axis[pos]?.date,true);
  sector.onchange=month.onchange=()=>{
    if(data.length && (!$('chart-body').hidden || !axis.length))paint(axis[pos]?.date,true);
  };
  for(const name of ['2019','peak','latest']){
    const button=$('flight-'+name);
    button.onclick=()=>select(+button.dataset.index,true);
  }
  $('flight-date').onchange=e=>select(axis.findIndex(r=>r.date===e.target.value),true);
  $('flight-copy').onclick=async()=>{
    const link=$('share'), address=link.href;
    try{
      await navigator.clipboard.writeText(address);
      if(link.href===address)$('flight-copy').textContent='Copied ✓';
    }catch{
      link.hidden=false;
      link.focus();
    }
  };
  $('flight-export').onclick=()=>{
    const csv=flightCsv({airports,axis,sector:sector.selectedOptions[0].text,selected:axis[pinned].date,
      checked:$('checked').textContent.replace('Source checked ','')});
    const file=new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'});
    const a=text('a','Download traffic history');
    a.download='airport-traffic-'+axis[pinned].date+'.csv';
    a.href=URL.createObjectURL(file);a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  };
  slider.oninput=()=>select(+slider.value,true);
  $('earlier').onclick=()=>select(pos-1,true);
  $('later').onclick=()=>select(pos+1,true);
  new ResizeObserver(()=>{
    if(!panel.hidden&&!$('chart-body').hidden&&axis.length){
      cursor=plot(axis,airports.map(r=>r[0]),inspect);
      cursor(pos);
    }
  }).observe($('graph'));
  let initial=true;
  return {
    show(rows,subset,updateURL,keepPeriod=false,selection=null){
      all=rows;matches=subset;
      panel.hidden=!matches.length;
      if(!matches.length){
        if(updateURL){
          const empty=new URL(location.href);
          for(const key of ['airport','against','sector','month','period'])empty.searchParams.delete(key);
          history.replaceState(null,'',empty);
        }
        serial++;$('swap').hidden=true;
        if(location.hash==='#traffic')$('form').scrollIntoView();
        return;
      }
      const prior=airports[0];
      const picked=matches.find(r=>r[7]===(selection?.airport??(initial?params.get('airport'):primary.value))) ||
        matches.find(r=>r[0]===prior?.[0]) ||
        matches.find(r=>r[0].endsWith('('+preferred+')')) || matches[0];
      fill(primary,matches,null,$('group').value==='');
      primary.value=picked[7];
      load(selection?.against??(initial?params.get('against'):second.value),initial?params.get('period'):(keepPeriod||selection?.airport===prior?.[7])?axis[pinned]?.date:null,updateURL);
      initial=false;
    },
    open(row){
      primary.value=row[7];load(second.value,null,true);
      panel.focus();panel.scrollIntoView({block:'start'});
    }
  };
}
