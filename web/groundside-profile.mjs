import {passengerCount, difference} from './model.mjs?v=3';

function setUp(section) {
  const reader=section.querySelector('.date-reader');
  const picker=reader.querySelector('select');
  const anchors=[...section.querySelectorAll('.bars a')];
  const periods=new Map(anchors.map(link=>[new URL(link.href).searchParams.get('period'),link]));
  const counts=new Map([...picker.options].map(option=>[option.value,Number(option.dataset.count)]));
  const ranking=reader.querySelector('.view-rank');
  const target=new URL(ranking.href);
  const chart=reader.querySelector('.view-chart');
  let last;
  function display(date) {
    const value=counts.get(date);
    const yearAgo=String(Number(date.slice(0,4))-1)+date.slice(4);
    const prior=counts.get(yearAgo);
    const report=periods.get(date);
    last?.removeAttribute('aria-current');
    report.setAttribute('aria-current','date');
    last=report;
    reader.querySelector('strong').textContent=passengerCount(value);
    reader.querySelector('b').textContent=difference(value,prior) || (prior===0?'Zero baseline':'Unavailable');
    chart.href=report.href;
    target.searchParams.set('period',date);
    ranking.href=target.href;
  }
  picker.onchange=()=>display(picker.value);
  for(const [date,bar] of periods) {
    const activate=()=>{
      picker.value=date;
      display(date);
    };
    bar.onfocus=activate;
    bar.onpointerenter=e=>{if(e.pointerType==='mouse') activate();};
  }
  display(picker.value);
  reader.hidden=false;
}
for (const section of document.querySelectorAll('.airport-profile .saved-chart')) setUp(section);
