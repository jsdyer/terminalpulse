import test from 'node:test';
import assert from 'node:assert/strict';
import {passengerCount,selectRows,sourceLink} from '../web/model.mjs';
test('search supports new records, accents, extra words and exact facets',()=>{
 const rows=[['Montréal','QC','2023',51],['Halifax','NS','2025',17],['Other','QC','2025',27]];
 assert.deepEqual(selectRows(rows,'montreal 51','2023',2),[rows[0]]);
 assert.deepEqual(selectRows(rows,'','2025',2),rows.slice(1));
 assert.deepEqual(selectRows(rows,'other','',2),[rows[2]]);
});
test('external source links must use a public web scheme',()=>{
 assert.equal(sourceLink('javascript:alert(1)'),'');
 assert.equal(sourceLink('https://user:pw@example.org/'),'');
 assert.equal(sourceLink('https://example.org/'),'https://example.org/');
});

test('passenger counts use comma groups and distinguish zero from missing data',()=>{
 assert.equal(passengerCount(23456789),'23,456,789');
 assert.equal(passengerCount(1000),'1,000');
 assert.equal(passengerCount(0),'0');
 assert.equal(passengerCount(null),'Unreported');
});
test('a copied passenger count matches the same raw record',()=>{
 const rows=[['Vancouver YVR','2025',23456789]];
 for (const q of ['YVR 23,456,789','YVR 23456789']) assert.deepEqual(selectRows(rows,q,'',1),rows);
});

import {calendar,difference,tickStep} from '../web/model.mjs';
test('annual charts keep missing years and distinguish unknown sectors from zero',()=>{
 const lines=[[['2023',14,null],['2021',9,0]],[['2024',18,7],['2021',12,4]]];
 assert.deepEqual(calendar(lines,2),[
  {date:'2021',counts:[0,4]}, {date:'2022',counts:[null,null]},
  {date:'2023',counts:[null,null]}, {date:'2024',counts:[null,7]}
 ]);
 assert.equal(calendar(lines,1)[2].counts[0],14);
});
test('screening months cross year boundaries and can be compared seasonally',()=>{
 const h=[[['2019-11',3],['2021-01',4]]];
 assert.equal(calendar(h,1).length,15);
 assert.deepEqual(calendar(h,1,'11'),[{date:'2019-11',counts:[3]},{date:'2020-11',counts:[null]}]);
 assert.equal(calendar(h,1)[2].date,'2020-01');
});
test('percentage comparisons need a positive base, preserve real zero and rounded small changes',()=>{
 assert.equal(difference(null,4),null);
 assert.equal(difference(10,0),null);
 assert.equal(difference(0,10),'100.0% lower');
 assert.equal(difference(10,10),'unchanged');
 assert.equal(difference(10001,10000),'under 0.1% higher');
 for(const n of [0,1,6,27,8000,26013167])assert.ok(tickStep(n)>0 && n<=5*tickStep(n));
});
