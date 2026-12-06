// Input dollars. Rates are integer percentages, so products are cents.
export const bands=[[0,0],[5e6,1],[10e6,5],[25e6,8],[100e6,10],[250e6,12]];
export function rent(dollars){
 if(!Number.isSafeInteger(dollars)||dollars<0||dollars>5e9)return null;
 const parts=bands.map(([floor,pct],i)=>Math.max(0,Math.min(dollars,bands[i+1]?.[0]??Infinity)-floor)*pct);
 return {parts,total:parts.reduce((a,b)=>a+b,0),next:bands.filter(([floor])=>dollars>=floor).at(-1)[1]};
}
