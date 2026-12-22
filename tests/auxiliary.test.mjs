import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routeOptions,chargeRows,estimate} from '../web/yvr-model.mjs';
import {stationTable,read,diaryRows} from '../web/noise-model.mjs';
import {incrementalRent,bandRows,rent} from '../web/rent-model.mjs';
import {csvText} from '../web/yvr-tools.mjs';

const cfg=JSON.parse(readFileSync(new URL('../web/yvr.json',import.meta.url)));
const facts=JSON.parse(readFileSync(new URL('../scripts/noise.json',import.meta.url)));

test('noise comparison covers every monitor and exports only the chosen years',()=>{
 const selected=read(facts,new URLSearchParams({monitor:11,activity:'night',period:'2023-2025'}));
 const sites=stationTable(facts,selected);
 assert.equal(sites.length,facts.stations.length);
 assert.deepEqual(sites.filter(r=>r.selected).map(r=>r.delta),['−1.6 dBA']);
 const [,first,last]=diaryRows(facts,selected);
 assert.equal(first[2],9642);
 assert.equal(last[2],11404);
 assert.equal(last[10],'59.6');
 assert.ok(last[11].includes('2025'));
});

test('airport fees change the route without changing aircraft or passengers',()=>{
 const input={...cfg.examples[0],visits:2};
 const options=routeOptions(cfg,'2026',input);
 assert.equal(options.find(option=>option.route==='us').total,329378*2);
 assert.equal(input.route,'canada');
 for(const {route,total} of options) {
  const next={...input,route};
  const sum=chargeRows(cfg,'2026',next).slice(1).reduce((a,r)=>a+Math.round(Number(r[3])*100),0);
  assert.equal(sum,total);
  assert.equal(sum,estimate(cfg,'2026',next).total);
 }
});

test('next million crosses a rent threshold and band revenues balance',()=>{
 assert.equal(incrementalRent(99.5e6),9e6);
 assert.equal(incrementalRent(5e9),null);
 for(const revenue of [0,5e6,249.75e6,300e6,5e9]) {
  const rows=bandRows(revenue,'source').slice(1);
  assert.equal(rows.reduce((n,r)=>n+r[4],0),revenue);
  assert.equal(rows.reduce((n,r)=>n+Number(r[5])*100,0),rent(revenue).total);
 }
});

test('CSV safely quotes labels, blocks formulas and preserves negatives',()=>{
 assert.equal(csvText([['A, "B"', '-2.3', '=formula']]),'"A, ""B""","-2.3","\'=formula"\r\n');
});
