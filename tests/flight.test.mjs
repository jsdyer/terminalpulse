import test from 'node:test';
import assert from 'node:assert/strict';
import {anchors, comparisons, brief, flightCsv} from '../web/flight.mjs';
import {calendar} from '../web/model.mjs';

test('Peak uses the most recent tie in the chosen category and latest skips gaps',()=>{
  const series=calendar([[['2019',7,0],['2021',9,3],['2022',8,3],['2023',10,null]]],2);
  assert.deepEqual(anchors(series),{high:3,latest:3});
  assert.deepEqual(anchors([{counts:[0]}]),{high:0,latest:0});
  assert.deepEqual(anchors([{counts:[null,7]}]),{high:-1,latest:-1});
  assert.match(brief(series,0,3,['First'],x=>x),/3 below the peak of 3 in 2022/);
  assert.match(brief(series,1,3,['First'],x=>x),/No published count/);
});

test('Comparisons keep the same month, omit zero denominators and avoid double-counting 2019',()=>{
  const series=calendar([[['2019-10',20],['2020-10',0],['2021-09',1],['2021-10',24]]],1,'10');
  assert.deepEqual(comparisons(series,2,0),[{base:'2019-10',ref:20,change:'20.0% higher'}]);
  assert.deepEqual(comparisons(series,1,0),[{base:'2019-10',ref:20,change:'100.0% lower'}]);
});

test('The airport gap always uses the same period, and cannot substitute zero for missing',()=>{
  const rows=calendar([[['2021',0],['2022',4]],[['2022',6]]],1);
  const args=[0,['Airport one (XXX)','Airport two (YYY)'],x=>x];
  assert.match(brief(rows,0,...args),/Both airports need/);
  assert.equal(brief(rows,1,...args),'YYY recorded 2 more than XXX in 2022.');
});

test('Traffic CSV is dated, preserves gaps, distinguishes zeros, escapes names and flags the selected period',()=>{
  const airports=[['=Foo, "Bar"','Annual passenger movements','Quebec',0,0,0,0,'id','https://example.org/table']];
  const axis=calendar([[['2022',0],['2024',7]]],1);
  const file=flightCsv({airports,axis,sector:'All traffic',selected:'2023',checked:'2026-12-02'});
  const rows=file.trim().split('\r\n');
  assert.equal(rows.length,4);
  assert.ok(rows[1].startsWith('"\'=Foo, ""Bar"""'));
  assert.ok(rows[1].includes('"2022","0","Reported","No"'));
  assert.ok(rows[2].endsWith('"2023","","Unreported","Yes","2026-12-02","https://example.org/table"'));
});
