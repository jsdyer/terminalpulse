import {fold} from './model.mjs?v=3';

export const station = (name, province) => JSON.stringify([name, province]);

// Compute changes before filtering to preserve the rank within the whole series.
export function matchRanks(current, previous, {term='', top=false, order='position'}={}) {
  const before = new Map(previous.map(([rank, name, province, count]) =>
    [station(name, province), {rank, count}]));
  const words = fold(term).split(/\s+/).filter(Boolean);
  const matches = [];
  for (const [rank, name, province, count] of current) {
    if (top && rank > 10) continue;
    const label = fold(name + ' ' + province);
    if (!words.every(word => label.includes(word))) continue;
    const id = station(name, province);
    const prior = before.get(id);
    matches.push({id, rank, name, province, count, prior,
      places:prior ? prior.rank - rank : null, change:prior ? count - prior.count : null});
  }
  if (order !== 'position') {
    const field = ['up','down'].includes(order) ? 'places' : 'change';
    const sign = ['down','fall'].includes(order) ? 1 : -1;
    matches.sort((a,b) => (a[field] === null) - (b[field] === null) || sign * (a[field] - b[field]));
  }
  return matches;
}

export function rankCSV(matches, {measure, period, against, source, checked}) {
  const rows = [['Measure','Period','National rank','Airport','Province or territory','Count',
    'Comparison period','Earlier rank','Earlier count','Ranks gained','Count change','Source','Checked']];
  for (const r of matches) rows.push([measure,period,r.rank,r.name,r.province,r.count,
    against,r.prior?.rank,r.prior?.count,r.places,r.change,source,checked]);
  const quote = value => {
    const text = String(value ?? '').replaceAll('"','""');
    return '"' + (typeof value === 'string' && /^\s*[-+=@]/.test(text) ? "'" : '') + text + '"';
  };
  return rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
}
