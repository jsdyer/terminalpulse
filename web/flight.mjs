import {difference, passengerCount, sourceLink} from './model.mjs?v=3';

// Rows are the contiguous calendar from model.calendar, oldest first.
// A tie points at the most recent high. Measured zeros remain observations.
export function anchors(rows) {
  let high=-1, latest=-1;
  for (const [i,{counts:[count]}] of rows.entries()) {
    if (count==null) continue;
    latest=i;
    if (high<0 || count>=rows[high].counts[0]) high=i;
  }
  return {high,latest};
}

export function comparisons(rows, index, series) {
  const {date,counts}=rows[index];
  const years=new Set([Number(date.slice(0,4))-1,2019]);
  const results=[];
  for (const year of years) {
    const base=year+date.slice(4);
    if (base===date) continue;
    const ref=rows.find(r=>r.date===base)?.counts[series];
    const change=difference(counts[series],ref);
    if (change) results.push({base,ref,change});
  }
  return results;
}

export function brief(rows,index,high,names,period) {
  const {counts:[a,b],date}=rows[index];
  const [first,second]=names.map(name=>name.match(/\(([A-Z0-9]{3})\)$/)?.[1]||name);
  if (names.length===2) {
    if (a==null||b==null) return 'Both airports need a published count for a comparison in '+period(date)+'.';
    if (a===b) return 'Both airports reported the same count in '+period(date)+'.';
    const [larger,smaller]=a>b?[first,second]:[second,first];
    return larger+' recorded '+passengerCount(Math.abs(a-b))+' more than '+smaller+' in '+period(date)+'.';
  }
  if (high<0) return 'No published counts in this series.';
  const peak=rows[high];
  if (a==null) return 'No published count for '+period(date)+'.';
  if (a===peak.counts[0]) return period(date)+' matched the highest count in this series.';
  return passengerCount(peak.counts[0]-a)+' below the peak of '+passengerCount(peak.counts[0])+' in '+period(peak.date)+'.';
}

// Quoted text stays literal even if an airport name begins with a formula marker.
export function flightCsv({airports,axis,sector,selected,checked}) {
  const rows=[['Airport','Province or territory','Measure','Traffic','Period','Passenger count',
    'Availability','Selected period','Source checked','Statistics Canada table']];
  for (const {date,counts} of axis) {
    airports.forEach((record,i)=>{
      const n=counts[i];
      rows.push([record[0],record[2],record[1],sector,date,n??'',n==null?'Unreported':'Reported',
        selected===date?'Yes':'No',checked,sourceLink(record[8])]);
    });
  }
  const cell=value=>'"'+String(value).replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"';
  return rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
