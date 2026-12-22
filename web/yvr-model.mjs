// Integer cents throughout. One ordinary, bridged Main Terminal turn, at most 24 hours.
export const limits={kg:[1,1000000],origin:[0,1000],transfer:[0,1000],minutes:[1,1440],visits:[1,10000]};
const choices={engine:['jet','other'],size:['regional','narrow','wide'],route:['canada','us','abroad']};
export function valid(input){
 return Object.entries(limits).every(([k,[lo,hi]])=>Number.isInteger(input[k])&&input[k]>=lo&&input[k]<=hi)
  &&Object.entries(choices).every(([k,values])=>values.includes(input[k]));
}
const band=(limits,kg)=>limits.filter(limit=>kg>limit).length;
export function estimate(config,year,input){
 if(!valid(input))throw new RangeError('Check the aircraft, passenger counts, time and visits.');
 const {engine,size,kg,route,origin,transfer,minutes,visits}=input;
 const rate=config.schedulesCents[year],domestic=route==='canada';
 const unit=rate[engine][band(config.landingLimitsKg,kg)],tonnes=Math.ceil(kg/1000);
 const landing=Math.max(rate.minimum,unit*tonnes);
 const gate=rate[domestic?'domesticGate':'internationalGate'][size];
 const parking=minutes<240?0:rate.parking[band(config.parkingLimitsKg,kg)];
 const leaving=domestic?rate.canada:rate.abroad;
 const lines=[
  {label:'Landing',amount:landing,quantity:tonnes,unit,minimum:rate.minimum},
  {label:'Gate use',amount:gate,detail:domestic?'One domestic gate use':'One international gate use'},
  {label:'Starting at YVR',amount:origin*leaving,quantity:origin,unit:leaving},
  {label:'Connecting at YVR',amount:transfer*rate.transfer,quantity:transfer,unit:rate.transfer},
  ...(route==='us'?[{label:'US preclearance',amount:(origin+transfer)*rate.preclear,quantity:origin+transfer,unit:rate.preclear}]:[]),
  {label:'Aircraft parking',amount:parking,detail:minutes<240?'Under four hours':'One apron day'}
 ];
 const turn=lines.reduce((sum,row)=>sum+row.amount,0);
 return {lines,turn,total:turn*visits};
}

export function routeOptions(config,year,input) {
 return choices.route
  .map(route=>({route,total:estimate(config,year,{...input,route}).total}));
}

export function chargeRows(config,year,input) {
 const {lines}=estimate(config,year,input);
 const source=config.schedulesCents[year].url;
 return [
  ['YVR charge before tax','Fee per visit CAD','Visits','Total CAD','Schedule year',
   'Route','Engine','Gate category','Max takeoff kg','Minutes','Starting passengers',
   'Connecting passengers','YVR schedule','Rates reviewed'],
  ...lines.map(r=>[r.label,(r.amount/100).toFixed(2),input.visits,(r.amount*input.visits/100).toFixed(2),year,
   input.route,input.engine,input.size,input.kg,input.minutes,input.origin,input.transfer,source,config.reviewed])
 ];
}
