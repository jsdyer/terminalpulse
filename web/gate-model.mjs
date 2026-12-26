// Display the code alongside a recognizable name, including on touch screens.
export function city(airport) {
  return airport.split('/')[0].replace(/ International( \([A-Z]{3}\))?$/, '');
}

export function locations(data, codes) {
  return Object.entries(data.airports).map(([geo, rows]) => {
    const name = geo.slice(0, geo.lastIndexOf(', '));
    return {geo, rows, code:codes[name], city:city(name)};
  }).filter(p => p.code).sort((a,b) => a.city.localeCompare(b.city,'en-CA'));
}

export function sharedMonths(a,b) {
  return Object.keys(a.rows).filter(date => b.rows[date]).sort().reverse();
}

export function restore(options, examples, saved) {
  const [one,two,month,step] = (saved || '').split('.');
  const byCode = code => options.find(o => o.code === code);
  const defaultPair = examples[0];
  const first = byCode(one), second = byCode(two);
  if (first && second && first !== second && Object.hasOwn(first.rows,month) && Object.hasOwn(second.rows,month) &&
      ['1','2','3','4'].includes(step)) {
    return {first,second,month,stage:Number(step)};
  }
  const a = byCode(defaultPair.codes[0]) || options[0];
  const b = byCode(defaultPair.codes[1]) || options.find(o => o !== a);
  const common = sharedMonths(a,b);
  return {first:a, second:b, month:common.includes(defaultPair.month) ? defaultPair.month : common[0], stage:1};
}

// A cumulative illustration, never a time series. Both final totals are
// published counts. Never subtract a missing sector from another total.
export function breakdown(row, stage) {
  const [passengers, domestic, us, other, non, all] = row;
  const parts = [domestic, us, other, non].slice(0,stage);
  const full = parts.every(n => Number.isSafeInteger(n));
  const count = stage === 4 ? all : stage === 3 ? passengers :
    full ? parts.reduce((x,y) => x+y,0) : null;
  return {parts, full, count};
}

export function race({first,second,month,stage}) {
  const lanes = [first,second].map(point => {
    const row = point.rows[month];
    return {point, row, ...breakdown(row,stage)};
  });
  const scale = Math.max(...lanes.map(lane=>lane.row[5]),1);
  const [a,b] = lanes.map(lane=>lane.count);
  const gap = a == null || b == null ? null : Math.abs(a-b);
  const leader = gap ? lanes[a>b?0:1].point.city : '';
  const passengerGap = lanes[0].row[0]-lanes[1].row[0];
  return {lanes,scale,gap,leader,flipped:stage===4 && (a-b)*passengerGap<0};
}
