// Each comparison is two *adjacent calendar months*. A missing month breaks the series.
const months = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];

export function pairs(rows) {
  const result = [];
  let last;
  for (const key of Object.keys(rows).sort()) {
    const total = rows[key]?.[0];
    if (!Number.isSafeInteger(total) || total < 0 || !/^\d{4}-(0[1-9]|1[0-2])$/.test(key)) continue;
    const [year, month] = key.split('-').map(Number);
    const days = new Date(Date.UTC(year,month,0)).getUTCDate();
    const name = months[month-1];
    const point = {key, name, year, days, total, daily:total/days, number:year*12+month};
    if (last && point.number === last.number + 1) {
      const from = last.name.slice(0,3), to = point.name.slice(0,3);
      const label = from + (last.year===year ? '' : ' '+last.year) + '–' + to + ' ' + year;
      const menu = last.year===year ? label : from+' ’'+last.key.slice(2,4)+'–'+to+' ’'+key.slice(2,4);
      result.push({first:last, second:point, label, menu});
    }
    last = point;
  }
  return result.reverse();
}

const quantity = new Intl.NumberFormat('en-CA',{useGrouping:true, maximumFractionDigits:0});
const tenths = new Intl.NumberFormat('en-CA',{useGrouping:true, minimumFractionDigits:1, maximumFractionDigits:1});
export const amount = (point, daily) => daily ? tenths.format(point.daily) : quantity.format(point.total);

function difference(change) {
  const abs = Math.abs(change);
  const size = abs < 0.5 ? 'less than 1' : quantity.format(abs);
  return size + (change > 0 ? ' more' : ' fewer');
}

export function comparisonText({first, second}, daily) {
  const total = second.total - first.total;
  const rate = second.daily - first.daily;
  const days = second.days - first.days;
  const length = Math.abs(days)+(Math.abs(days)===1?' day':' days')+(days>0?' longer':' shorter');
  const perDay = rate ? second.name+' averaged '+difference(rate)+' per day'
                      : 'The daily averages were equal';
  const monthly = total ? second.name+' had '+difference(total)+' screenings'
                        : 'Both months had the same total';
  const detail = days && total
    ? second.name+' was '+length+', with '+difference(total)+' screenings.'
    : monthly+'.';
  return daily ? [perDay, detail] : [monthly, perDay+'.'];
}
