// Input dollars. Rates are integer percentages, so products are cents.
export const bands=[[0,0],[5e6,1],[10e6,5],[25e6,8],[100e6,10],[250e6,12]];
export function rent(dollars){
 if(!Number.isSafeInteger(dollars)||dollars<0||dollars>5e9)return null;
 const parts=bands.map(([floor,pct],i)=>Math.max(0,Math.min(dollars,bands[i+1]?.[0]??Infinity)-floor)*pct);
 return {parts,total:parts.reduce((a,b)=>a+b,0),next:bands.filter(([floor])=>dollars>=floor).at(-1)[1]};
}

export function incrementalRent(dollars,step=1e6) {
 const now=rent(dollars), later=rent(dollars+step);
 return now&&later ? later.total-now.total : null;
}

export function bandRows(dollars,source) {
 const {parts}=rent(dollars);
 return [
  ['Annual lease revenue CAD','Band starts CAD','Band ends CAD','Rate percent','Revenue in band CAD','Ground rent CAD','Federal schedule'],
  ...bands.map(([floor,percent],i)=>{
   const ceiling=bands[i+1]?.[0]??Infinity;
   const inBand=Math.max(0,Math.min(dollars,ceiling)-floor);
   return [dollars,floor,ceiling===Infinity?'':ceiling,percent,inBand,(parts[i]/100).toFixed(2),source];
  })
 ];
}
