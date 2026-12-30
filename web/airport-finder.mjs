import {fold,passengerCount,sourceLink} from './model.mjs?v=3';
const collator=new Intl.Collator('en-CA',{sensitivity:'base',numeric:true});
export function orderedRecords(records,order){
  const compareName=(a,b)=>collator.compare(a[0],b[0])||collator.compare(a[2],b[2]);
  return [...records].sort((a,b)=>{
    if(order==='count')return (b[4]??-1)-(a[4]??-1)||compareName(a,b);
    if(order==='latest')return String(b[3]).localeCompare(String(a[3]))||compareName(a,b);
    return compareName(a,b);
  });
}
export function matchingAirports(rows,query,latestFirst=false){
  const words=fold(query).trim().split(/\s+/).filter(Boolean);
  const results=rows.filter(r=>{
    const text=fold(r[0]+' '+r[2]);
    return words.every(w=>text.includes(w));
  });
  if(!words.length)return orderedRecords(results,'name');
  const priority=r=>fold(r[0]).endsWith('('+words[0]+')')?0:
    fold(r[0]).startsWith(words[0])?1:2;
  const recent=(a,b)=>String(b[3]).localeCompare(String(a[3]))||(b[4]??-1)-(a[4]??-1);
  return orderedRecords(results,'name').sort((a,b)=>priority(a)-priority(b)||(latestFirst?recent(a,b):0));
}

export function setupFinder(all,cfg,choose){
  const $=id=>document.getElementById(id);
  const dialog=$('finder'),input=$('find-term'),list=$('picks'),more=$('more-picks');
  const batch=cfg.airportBatch||12;
  const make=(tag,label)=>{const el=document.createElement(tag);el.textContent=label;return el;};
  const annual=cfg.series.find(series=>series.key==='annual').name;
  setupLookup(all.filter(row=>row[1]===annual),cfg,choose,$,make);
  let rows,current,shown,filtered;
  function fill(){
    const page=filtered.slice(shown,shown+batch);
    for(const row of page){
      const item=make('li',''),info=make('div','');
      info.append(make('strong',row[0]),make('span',row[2]+' · '+row[3]+' · '+passengerCount(row[4])));
      item.append(info);
      for(const compare of [false,true]){
        const label=compare?'Compare':'View';
        const button=make('button',label);
        button.type='button';
        button.setAttribute('aria-label',label+' '+row[0]);
        if(compare&&(!current||row===current))button.disabled=true;
        if(!compare&&row===current)button.textContent='Selected';
        button.onclick=()=>{dialog.close();choose(row,compare);};
        item.append(button);
      }
      list.append(item);
    }
    shown+=page.length;
    more.hidden=shown>=filtered.length;
    $('pick-count').textContent=filtered.length?'Showing '+shown+' of '+filtered.length+
      ' · Latest reported counts':'No airports found. Try a city or a shorter name.';
  }
  function search(){
    shown=0;
    filtered=matchingAirports(rows,input.value);
    list.replaceChildren();
    list.scrollTop=0;
    fill();
  }
  more.onclick=()=>{
    const next=shown;
    fill();
    list.children[next]?.querySelector('button')?.focus();
  };
  input.oninput=search;
  dialog.addEventListener('keydown',event=>{
    const selected=document.activeElement;
    if(selected===input&&event.key==='Enter'){
      event.preventDefault();
      list.querySelector('button')?.click();
    }
    if(!['ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();
    if(selected===input){
      if(event.key==='ArrowDown')list.querySelector('button')?.focus();
    }else if(list.contains(selected)){
      const item=selected.closest('li');
      const sibling=event.key==='ArrowDown'?item.nextElementSibling:item.previousElementSibling;
      if(!sibling){
        if(event.key==='ArrowUp')input.focus();
        else if(!more.hidden)more.focus();
        return;
      }
      const target=sibling.querySelectorAll('button')[selected===item.lastChild?1:0];
      (target.disabled?sibling.querySelector('button'):target).focus();
    }
  });
  $('close-finder').onclick=()=>dialog.close();
  $('open-finder').hidden=false;
  $('open-finder').onclick=()=>{
    current=$('traffic').hidden?null:all.find(r=>r[7]===$('airport').value);
    const measure=current?.[1]||$('group').value||cfg.defaultGroup;
    rows=all.filter(r=>r[1]===measure);
    $('pick-scope').textContent=measure+' · '+rows.length+' airports. '+
      (current?'Choose Compare to add a second airport alongside '+current[0]+'. ':'')+
      'Choosing an airport clears directory filters.';
    input.value='';
    search();
    dialog.showModal();
    input.focus();
  };
}

// Keep previews local. Only opening the chart changes the selected series or URL.
function setupLookup(annual,cfg,choose,$,make){
  const input=$('airport-lookup'),examples=$('airport-examples'),list=$('airport-matches');
  const more=$('lookup-more'),status=$('lookup-status'),panel=$('pace-panel');
  const clear=$('lookup-clear');
  const profiles=new Map(cfg.pages.filter(page=>page.q).map(page=>[page.q,page.slug]));
  const batch=cfg.airportBatch||12;
  let matches=[];
  function fill(){
    const start=list.children.length;
    for(const row of matches.slice(start,start+batch)){
      const item=make('li',''),label=make('div',''),answer=make('div','');
      const count=make('strong',passengerCount(row[4]));
      count.className='count';
      label.append(make('strong',row[0]),make('small',row[2]));
      const units=make('small','passenger movements in '+row[3]);
      const source=sourceLink(row[8]);
      if(source){
        const link=make('a','Source');
        link.href=source;
        link.setAttribute('aria-label','Statistics Canada source for '+row[0]);
        units.append(' · ',link);
      }
      answer.append(count,units);
      const chart=make('button','View chart');
      chart.type='button';
      chart.setAttribute('aria-label','View chart for '+row[0]);
      chart.onclick=()=>choose(row,false);
      item.append(label,answer,chart);
      const profile=profiles.get(cfg.airportCodes[row[0].replace(/ \([A-Z]{3}\)$/,'')]);
      if(profile){
        const link=make('a','Airport profile');
        link.href='results/'+profile+'/';
        link.setAttribute('aria-label','Airport profile for '+row[0]);
        item.append(link);
      }
      list.append(item);
    }
    more.hidden=list.children.length>=matches.length;
    if(start)list.children[start].querySelector('button').focus();
  }
  function preview(){
    const term=input.value.trim();
    const searching=Boolean(term);
    if(searching!==examples.hidden){
      examples.hidden=searching;
      panel.querySelector('summary').hidden=!searching;
      panel.open=!searching;
    }
    clear.hidden=!input.value;
    matches=searching?matchingAirports(annual,term.replace(/\s+airport$/i,''),true):[];
    list.replaceChildren();
    fill();
    const first=matches[0];
    status.className=first?'sr-only':'';
    status.textContent=!term?'':first?(matches.length===1?'One match. ':matches.length+' matching airports. ')+first[0]+', '+
      passengerCount(first[4])+' passenger movements in '+first[3]+'.':
      'No match in '+annual.length+' airports. Try a city or province. Only some airports have codes.';
  }
  clear.onclick=()=>{
    input.value='';
    preview();
    input.focus();
  };
  input.oninput=preview;
  input.onkeydown=event=>{
    if(event.isComposing)return;
    if(event.key==='Escape')clear.click();
    if(event.key==='Enter'&&matches.length)choose(matches[0],false);
    if(event.key==='ArrowDown'&&matches.length){
      event.preventDefault();
      list.querySelector('button').focus();
    }
  };
  more.onclick=fill;
  for(const button of examples.querySelectorAll('button')){
    button.onclick=()=>{
      input.value=button.textContent;
      preview();
      input.focus();
    };
  }
  input.disabled=false;
  input.closest('.lookup').hidden=false;
  preview();
}
