import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {breakdown, city, locations, race, restore, sharedMonths} from '../web/gate-model.mjs';

const read = file => JSON.parse(readFileSync(new URL('../web/'+file,import.meta.url)));
const cfg=read('config.json');
const data=read('data/checkpoints.json');
const airports=locations(data, cfg.airportCodes);
const state = key => restore(airports,cfg.gateExamples,key);

test('Halifax and Winnipeg close the gap and change leader at the same checkpoints',()=>{
  const stages=[1,2,3,4].map(step=>race(state('YHZ.YWG.2019-04.'+step)));
  assert.deepEqual(stages.map(s=>s.gap),[20668,20204,73,2304]);
  assert.deepEqual(stages.map(s=>s.leader),['Winnipeg','Winnipeg','Winnipeg','Halifax']);
  assert.equal(stages[3].flipped,true);
  assert.equal(stages[3].scale,151536);
  assert.deepEqual(stages[3].lanes[0].parts,[104233,20740,22776,3787]);
  assert.deepEqual(stages[2].lanes.map(l=>l.count),[147749,147822]);
  assert.deepEqual(stages[3].lanes.map(l=>l.count),[151536,149232]);
});

test('monthly records use published totals even when sectors are missing',()=>{
  const values=[100,40,null,60,1,101];
  assert.equal(breakdown(values,2).count,null);
  assert.equal(breakdown(values,3).count,100);
  assert.equal(breakdown(values,4).count,101);
  assert.equal(breakdown(values,3).full,false);
  assert.equal(breakdown([0,0,0,0,0,0],2).count,0);
  const missing=race(state('YHZ.YWG.2021-08.2'));
  assert.equal(missing.gap,null);
  assert.equal(missing.leader,'');
});

test('other settings include two switches, reject impossible links, and allow a new airport',()=>{
  assert.deepEqual([1,2,3].map(i=>race(state('YOW.YWG.2022-03.'+i)).leader),
    ['Ottawa','Winnipeg','Ottawa']);
  assert.equal(city('Edmonton International (YEG)'),'Edmonton');
  for(const key of ['YHZ.YHZ.2019-04.3','YHZ.YWG.1999-12.1','YOW.YWG.__proto__.1','YOW.YWG.2022-03.5'])
    assert.deepEqual(state(key),state(null));
  const more=locations({airports:{...data.airports,'Test Field, Ontario':{'2019-04':[147749,147749,0,0,0,147749]}}},
    {...cfg.airportCodes,'Test Field':'TST'});
  const added=restore(more,cfg.gateExamples,'TST.YHZ.2019-04.3');
  assert.deepEqual(sharedMonths(added.first,added.second),['2019-04']);
  assert.equal(race(added).gap,0);
});
