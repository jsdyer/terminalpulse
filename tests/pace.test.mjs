import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {amount, comparisonText, pairs} from '../web/pace-model.mjs';
import {locations} from '../web/gate-model.mjs';

const load = file => JSON.parse(readFileSync(new URL('../web/'+file, import.meta.url)));
const cfg = load('config.json');
const airports = locations(load('data/checkpoints.json'),cfg.airportCodes);

test('Pearson changes leaders after dividing the passenger totals by calendar days', () => {
  const {code, month} = cfg.paceExample;
  const sample = pairs(airports.find(a=>a.code===code).rows).find(p=>p.second.key===month);
  assert.equal(sample.label,'Jan–Feb 2026');
  assert.equal(amount(sample.first,false),'1,647,324');
  assert.equal(amount(sample.second,false),'1,526,865');
  assert.equal(amount(sample.first,true),'53,139.5');
  assert.equal(amount(sample.second,true),'54,530.9');
  assert.deepEqual(comparisonText(sample,true),[
    'February averaged 1,391 more per day',
    'February was 3 days shorter, with 120,459 fewer screenings.'
  ]);
  assert.equal(comparisonText(sample,false)[0],'February had 120,459 fewer screenings');
});

test('include each available consecutive pair and accept another airport and month', () => {
  for(const airport of airports) {
    const periods = pairs(airport.rows);
    assert.equal(periods.length,Object.keys(airport.rows).length-1);
    assert.equal(periods.find(p=>p.second.key==='2024-02').second.days,29);
    assert.equal(periods.find(p=>p.second.key==='2025-01').label,'Dec 2024–Jan 2025');
  }
  const [newAirport] = locations({airports:{'Extra, Ontario':{'2032-02':[290],'2032-01':[310]}}},{Extra:'EXT'});
  assert.equal(comparisonText(pairs(newAirport.rows)[0],true)[0],'The daily averages were equal');
});

test('missing totals and skipped months break comparisons, measured zero counts still work', () => {
  const adjacent = pairs({'2024-01':[1],'2024-03':[5],'2024-04':[null],'2024-05':[0],
    '2024-06':[0],'2024-07':[1],'2024-13':[2]});
  assert.equal(adjacent.length,2);
  assert.equal(comparisonText(adjacent[1],false)[0],'Both months had the same total');
  assert.equal(comparisonText(adjacent[0],true)[0],'July averaged less than 1 more per day');
});
