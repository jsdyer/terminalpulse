// Counts share a zero baseline within each panel. Decibels use a separate dot scale.
export const activityNames = new Map([
  ["movements","All aircraft movements"],
  ["runway","Runway movements"],
  ["night","Overnight runway movements"]
]);
export function comparisons(years) {
  return years.flatMap((later,i)=>years.slice(0,i).map(earlier=>earlier.year+"-"+later.year)).reverse();
}
export function read(data,params) {
  const periods=comparisons(data.years);
  const period=params.get("period")??periods[0];
  const activity=params.get("activity")??"movements";
  const monitor=params.get("monitor")??String(data.stations[0].id);
  const station=data.stations.find(site=>String(site.id)===monitor);
  const valid=periods.includes(period) && activityNames.has(activity) && !!station;
  return valid?{period,activity,station,valid}:
    {period:periods[0],activity:"movements",station:data.stations[0],valid};
}
export function query(state) {
  return "?"+new URLSearchParams({period:state.period,activity:state.activity,monitor:state.station.id});
}
export function plain(n) {
  return n.toLocaleString("en-CA");
}
function change(diff,places=0) {
  const n=places?Math.abs(diff).toFixed(places):plain(Math.abs(diff));
  return (diff<0?"−":diff>0?"+":"")+n;
}
function trend(diff) {
  return diff>0?"rose":diff<0?"fell":"held steady";
}
export function panel(data,state,key) {
  const sound=key==="leq";
  const years=state.period.split("-").map(Number);
  const values=years.map(y=>sound?state.station.leq[y]:data.years.find(r=>r.year===y)[key]);
  const diff=values[1]-values[0];
  const delta=sound?change(diff,1)+" dBA":change(diff);
  const percent=!sound && values[0]!==0?" ("+change(100*diff/values[0],1)+"%)":"";
  const marks=values.map((value,i)=>({
    year:years[i],text:sound?value.toFixed(1)+" dBA":plain(value),
    x:sound?(value-45)*5:value/Math.max(1,...values)*100
  }));
  return {sound,delta:delta+percent,trend:trend(diff),marks,diff};
}
export function takeaway(from,to,activity,site,flight,sound,reports,people) {
  const words=(n,label)=>n===0?"the same number of "+label:
    plain(Math.abs(n))+(n>0?" more ":" fewer ")+label;
  const title=activity==="movements"?"total aircraft movements":activityNames.get(activity).toLowerCase();
  return "From "+from+" to "+to+", "+title+" "+flight.trend+
    " and the annual sound level at "+site+" "+sound.trend+". YVR received "+
    words(reports.diff,"concerns")+" from "+words(people.diff,"people")+".";
}

export function stationTable(data,choice) {
  return data.stations.map(station=>({
    id:station.id, place:station.place, selected:station.id===choice.station.id,
    ...panel(data,{...choice,station},"leq")
  }));
}

export function diaryRows(data,choice) {
  const rows=[["Year","Selected activity","Selected movements","All movements","Runway movements",
    "Overnight runway movements","Noise concerns","People reporting","Monitor ID","Place",
    "Annual all-source Leq (dBA)","YVR annual report","Reviewed"]];
  for(const year of choice.period.split('-')){
    const r=data.years.find(y=>String(y.year)===year);
    rows.push([r.year,activityNames.get(choice.activity),r[choice.activity],r.movements,r.runway,
      r.night,r.concerns,r.individuals,choice.station.id,choice.station.place,
      choice.station.leq[year].toFixed(1),r.report,data.reviewed]);
  }
  return rows;
}
