import {calendar, difference, passengerCount, sourceLink, tickStep} from './model.mjs?v=3';

const $ = id => document.getElementById(id);
const ink = ['#105b9f','#aa4012'];
const short = new Intl.NumberFormat('en-CA',{notation:'compact',maximumFractionDigits:2});
const monthName = n => new Date(2020,n-1,1).toLocaleString('en-CA',{month:'long'});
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
  const graph=$('graph'), w=Math.max(190,graph.clientWidth), left=w<360?44:60, right=w-24;
  const top=18, bottom=w<480?190:232, height=bottom+34;
  const max=Math.max(0,...rows.flatMap(r=>r.counts));
  const step=tickStep(max), ceiling=step*Math.max(1,Math.ceil(max/step));
  const x=i=>rows.length===1?(left+right)/2:left+(right-left)*i/(rows.length-1);
  const y=n=>bottom-(bottom-top)*n/ceiling;
  graph.replaceChildren();
  graph.setAttribute('viewBox',`0 0 ${w} ${height}`);
  graph.setAttribute('aria-label',names.join(' and ')+' · '+period(rows[0].date)+' to '+period(rows.at(-1).date)+'. Use the period control for exact passenger counts.');
  for(let n=0;n<=ceiling;n+=step){
    svg('line',{x1:left,x2:right,y1:y(n),y2:y(n),stroke:n?'#d7e2eb':'#81938a'},graph);
    svg('text',{x:left-7,y:y(n)+4,'text-anchor':'end'},graph,short.format(n));
  }
  const monthly=rows[0].date.length>4&&!$('month').value;
  const labels=Math.min(rows.length,Math.max(2,Math.floor((right-left)/(monthly?84:61))));
  for(let i=0;i<labels;i++){
    const j=Math.round(i*(rows.length-1)/Math.max(1,labels-1)), d=rows[j].date;
    svg('text',{x:x(j),y:bottom+22,'text-anchor':monthly&&i===labels-1?'end':'middle'},graph,
      monthly ? monthName(+d.slice(5)).slice(0,3)+' '+d.slice(0,4) : d.slice(0,4));
  }
  names.forEach((_,s)=>{
    let segment=[];
    function finish(){
      if(!segment.length)return;
      const points=segment.join(' ');
      if(names.length===1)svg('polygon',{points:points+' '+segment.at(-1).split(',')[0]+','+bottom+' '+segment[0].split(',')[0]+','+bottom,fill:'#dbedf9'},graph);
      svg('polyline',{points,fill:'none',stroke:ink[s],'stroke-width':2.6,'stroke-linejoin':'round','stroke-dasharray':s?'6 4':'none'},graph);
      if(segment.length===1||rows.length<35)for(const p of segment){
        const [cx,cy]=p.split(',');
        svg('circle',{cx,cy,r:3,fill:ink[s]},graph);
      }
      segment=[];
    }
    rows.forEach((r,i)=>r.counts[s]==null ? finish() : segment.push(x(i)+','+y(r.counts[s])));
    finish();
  });
  const cursor=svg('g',{},graph);
  function inspect(e,save) {
    const px=e.clientX-graph.getBoundingClientRect().left;
    select(Math.max(0,Math.min(rows.length-1,Math.round((px-left)/(right-left)*(rows.length-1)))),save);
  }
  graph.onpointermove=e=>{if(e.pointerType==='mouse')inspect(e,false);};
  graph.onclick=e=>inspect(e,true);
  return i=>{
    cursor.replaceChildren();
    svg('line',{x1:x(i),x2:x(i),y1:top,y2:bottom,stroke:'#263d36','stroke-dasharray':'3 3'},cursor);
    rows[i].counts.forEach((n,s)=>{
      if(n!=null)svg('circle',{cx:x(i),cy:y(n),r:6,fill:ink[s],stroke:'#fff','stroke-width':2},cursor);
    });
  };
}

export function charts(cfg, historyFor, allGroups) {
  const panel=$('traffic'), primary=$('airport'), second=$('against'), sector=$('sector'), month=$('month'), slider=$('period');
  const params=new URLSearchParams(location.search);
  const monthly=cfg.series.find(s=>s.key==='monthly').name;
  const preferred=cfg.chartAirport;
  let all=[], matches=[], serial=0, data=[], airports=[], axis=[], cursor, pos=0, pinned=0;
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
      const button=text('button',code);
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
  function select(i,save){
    pos=i;
    const {date,counts}=axis[i];
    slider.value=i;
    slider.setAttribute('aria-valuetext',period(date)+' · '+counts.map(passengerCount).join(' and '));
    $('earlier').disabled=i===0;
    $('later').disabled=i===axis.length-1;
    $('when').textContent=period(date);
    $('totals').replaceChildren();
    airports.forEach((r,s)=>{
      const box=text('div',''), n=counts[s], name=text('strong',r[0]);
      name.className='key key'+s;
      const count=text('b',passengerCount(n));
      if(Number.isSafeInteger(n)) count.className='digits';
      box.append(name,count);
      const previous=String(+date.slice(0,4)-1)+date.slice(4), base='2019'+date.slice(4);
      const notes=[...new Set([previous,base])].filter(d=>d!==date).map(d=>{
        const ref=data[s].find(row=>row[0]===d)?.[+sector.value];
        const change=difference(n,ref);
        return change ? change+(change==='unchanged'?' from ':' than ')+period(d)+' ('+passengerCount(ref)+')' : '';
      }).filter(Boolean);
      box.append(text('small',notes.length?notes.join(' · '):n==null?'No published value here.':'No comparable percentage for this period.'));
      $('totals').append(box);
    });
    cursor(i);
    $('share').href=url();
    if(save){
      pinned=i;
      const current=url();
      current.hash=location.hash;
      history.replaceState(null,'',current);
    }
  }
  function paint(date,save){
    axis=calendar(data,+sector.value,month.value);
    $('chart-body').hidden=!axis.length;
    if(!axis.length){$('chart-status').textContent='No dates for this month. Choose another month.';return;}
    const names=airports.map(r=>r[0]), isMonth=airports[0][1]===monthly;
    const label=sector.selectedOptions[0].text;
    $('measure').textContent=airports[0][1]+' · '+label+(month.value?' · '+monthName(+month.value)+' only':'');
    $('chart-status').textContent=isMonth?'Counts people screened at security each month.':'Counts passengers boarding and leaving aircraft each year. One person can count more than once.';
    $('gap').textContent=axis.every(r=>r.counts.every(n=>n==null))?'No counts were published for this selection. Try all traffic.':'Gaps mean no published count. A point at zero is a reported zero.';
    slider.max=axis.length-1;
    cursor=plot(axis,names,select);
    const i=axis.findIndex(r=>r.date===date);
    const last=axis.findLastIndex(r=>r.counts[0]!=null);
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
    swap.hidden=!target;
    if(target){
      swap.textContent=(other.name===monthly?'Monthly screening':'Annual movements')+(otherRow?'':' at '+preferred);
      const next=new URLSearchParams({group:other.name,airport:target[7]});
      if($('all-airports').checked)next.set('airports','all');
      swap.href='?'+next+'#traffic';
    }
    const rank=cfg.rankings.find(r=>r.measure===row[1]);
    $('rank-link').href='results/'+rank.slug+'/';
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
  $('graph').onpointerleave=()=>{if(!$('chart-body').hidden)select(pinned,false);};
  primary.onchange=()=>load(second.value,null,true);
  second.onchange=()=>load(second.value,axis[pos]?.date,true);
  sector.onchange=month.onchange=()=>{
    if(data.length && (!$('chart-body').hidden || !axis.length))paint(axis[pos]?.date,true);
  };
  slider.oninput=()=>select(+slider.value,true);
  $('earlier').onclick=()=>select(pos-1,true);
  $('later').onclick=()=>select(pos+1,true);
  new ResizeObserver(()=>{
    if(!panel.hidden&&!$('chart-body').hidden&&axis.length)paint(axis[pinned].date,false);
  }).observe($('graph'));
  let initial=true;
  return {
    show(rows,subset,updateURL,keepPeriod=false){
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
      const picked=matches.find(r=>r[7]===(initial?params.get('airport'):primary.value)) ||
        matches.find(r=>r[0]===prior?.[0]) ||
        matches.find(r=>r[0].endsWith('('+preferred+')')) || matches[0];
      fill(primary,matches,null,$('group').value==='');
      primary.value=picked[7];
      load(initial?params.get('against'):second.value,initial?params.get('period'):keepPeriod?axis[pinned]?.date:null,updateURL);
      initial=false;
    },
    open(row){
      primary.value=row[7];load(second.value,null,true);
      panel.focus();panel.scrollIntoView({block:'start'});
    }
  };
}
