import test from 'node:test';
import assert from 'node:assert/strict';
import {matchingAirports,orderedRecords} from '../web/airport-finder.mjs';
const a=['A YVR strip','Annual','Ontario','2018',null],b=['Vancouver (YVR)','Annual','British Columbia','2019',0],c=['Montréal (YUL)','Annual','Quebec','2025',5000];
test('airport finder prioritises the code and supports accents and multi-word locations',()=>{
  assert.deepEqual(matchingAirports([a,b,c],'yvr'),[b,a]);
  assert.deepEqual(matchingAirports([a,b,c],'montreal qué'),[c]);
  assert.deepEqual(matchingAirports([a,b,c],'2018'),[]);
  assert.equal(matchingAirports(Array.from({length:30},()=>a),'Ont').length,30);
});
test('latest observed counts keep genuine zeros ahead of missing data without changing the source',()=>{
  const rows=[a,c,b];
  assert.deepEqual(orderedRecords(rows,'count'),[c,b,a]);
  assert.deepEqual(orderedRecords(rows,'latest'),[c,b,a]);
  assert.deepEqual(rows,[a,c,b]);
});

test('annual previews rank matching cities by latest year, then traffic, without changing the finder',()=>{
  const old=['Toronto A','Annual','Ontario','2019',5000];
  const small=['Toronto B','Annual','Ontario','2025',0];
  const large=['Toronto C (YYZ)','Annual','Ontario','2025',1000];
  const rows=[old,small,large];
  assert.deepEqual(matchingAirports(rows,'Toronto',true),[large,small,old]);
  assert.deepEqual(matchingAirports(rows,'Toronto'),[old,small,large]);
  assert.deepEqual(matchingAirports([a,b],'YVR',true),[b,a]);
});
