import {fold,passengerCount} from './model.mjs?v=3';
const collator=new Intl.Collator('en-CA',{sensitivity:'base',numeric:true});
export function orderedRecords(records,order){
  const compareName=(a,b)=>collator.compare(a[0],b[0])||collator.compare(a[2],b[2]);
  return [...records].sort((a,b)=>{
    if(order==='count')return (b[4]??-1)-(a[4]??-1)||compareName(a,b);
    if(order==='latest')return String(b[3]).localeCompare(String(a[3]))||compareName(a,b);
    return compareName(a,b);
  });
}
export function matchingAirports(rows,query){
  const words=fold(query).trim().split(/\s+/).filter(Boolean);
  const results=rows.filter(r=>{
    const text=fold(r[0]+' '+r[2]);
    return words.every(w=>text.includes(w));
  });
  if(!words.length)return orderedRecords(results,'name');
  const priority=r=>fold(r[0]).endsWith('('+words[0]+')')?0:
    fold(r[0]).startsWith(words[0])?1:2;
  return orderedRecords(results,'name').sort((a,b)=>priority(a)-priority(b));
}

export function setupFinder(all,cfg,choose){
  const $=id=>document.getElementById(id);
  const dialog=$('finder'),input=$('find-term'),list=$('picks'),more=$('more-picks');
  const batch=cfg.airportBatch||12;
  const make=(tag,label)=>{const el=document.createElement(tag);el.textContent=label;return el;};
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
