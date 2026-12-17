import {activityNames,comparisons,read,query,panel,takeaway} from "./noise-model.mjs";
const el=id=>document.getElementById(id);
const data=JSON.parse(el("facts").textContent);
const state=read(data,new URLSearchParams(location.search));
el("notice").hidden=state.valid;
for(const p of comparisons(data.years)) el("period").add(new Option(p.replace("-"," to "),p));
for(const monitor of data.stations) {
  el("monitor").add(new Option(monitor.place+" · "+monitor.id,monitor.id));
}
el("period").value=state.period;
el("activity").value=state.activity;
el("monitor").value=String(state.station.id);

function element(tag,text,css) {
  const e=document.createElement(tag);
  if(css) e.className=css;
  if(text) e.textContent=text;
  return e;
}
function card(title,group,caption) {
  const box=element("article",null,"card");
  box.append(element("h3",title),element("strong",group.delta));
  for(const mark of group.marks) {
    const row=element("div",null,"reading");
    const track=element("div",null,group.sound?"sound":"volume");
    track.setAttribute("aria-hidden","true");
    const dot=element("span");
    dot.style[group.sound?"left":"width"]=mark.x+"%";
    track.append(dot);
    row.append(element("span",String(mark.year)),track,element("b",mark.text));
    box.append(row);
  }
  if(group.sound) box.append(element("small","Dot scale · 45 to 65 dBA"));
  box.append(element("p",caption));
  return box;
}
function draw(choice) {
  const {activity,station,period}=choice;
  const flight=panel(data,choice,activity);
  const sound=panel(data,choice,"leq");
  const reports=panel(data,choice,"concerns");
  const people=panel(data,choice,"individuals");
  const title=activityNames.get(activity);
  const scope={
    movements:"All takeoffs and landings, including helicopter and floatplane activity.",
    runway:"Runway takeoffs and landings at all hours.",
    night:"Runway takeoffs and landings between midnight and 6 am, local time."
  };
  const [from,to]=period.split("-");
  el("takeaway").textContent=takeaway(from,to,activity,station.place,flight,sound,reports,people);
  el("signals").replaceChildren(
    card(title,flight,scope[activity]),
    card("Sound at "+station.place,sound,"All sources combined, including road traffic. Annual Leq at monitor "+station.id+"."),
    card("Noise concerns",reports,"All submissions to YVR throughout the year. One person may submit several."),
    card("People reporting",people,"Individuals who contacted YVR about noise during the year, counted once each.")
  );
  const url=query(choice);
  el("share").href=url;
  history.replaceState(null,"",url);
  const link=el("annual").querySelector('a[href*="period='+to+'#"]');
  el("passengers").hidden=!link;
  if(link) {
    el("passengers").href=link.href;
    el("passengers").textContent="YVR passenger traffic in "+to;
  }
}
el("choices").onchange=()=>{
  el("notice").hidden=true;
  draw(read(data,new URLSearchParams({
    period:el("period").value,activity:el("activity").value,monitor:el("monitor").value
  })));
};
el("choices").onsubmit=e=>e.preventDefault();
draw(state);
el("compare-noise").hidden=false;
