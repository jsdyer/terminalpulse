import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {estimate,valid} from '../web/yvr-model.mjs';
const cfg=JSON.parse(readFileSync(new URL('../web/yvr.json',import.meta.url)));
const example=cfg.examples[0];
const calc=(changes={},year='2026')=>estimate(cfg,year,{...example,...changes});
test('published 2026 and 2027 tariffs give separately reproducible examples',()=>{
 assert.deepEqual(calc().lines.map(l=>l.amount),[55458,44552,60840,15000,0]);
 assert.equal(calc().total,175850);
 assert.equal(calc({route:'us'}).total,329378);
 assert.equal(calc({route:'us'},'2027').total,345874);
 assert.equal(calc({route:'abroad'}).total,329378-160*234);
 assert.equal(calc({visits:365}).total,175850*365);
 assert.equal(calc({origin:0,transfer:0,route:'us'}).lines.at(-2).amount,0);
});
test('minimum, whole-tonne rounding, weight bands and apron boundary',()=>{
 const landing=(kg,engine='jet')=>calc({kg,engine}).lines[0].amount;
 assert.equal(landing(1000),5849);
 assert.equal(landing(21000),21*468);
 assert.equal(landing(21001),22*585);
 assert.equal(landing(45000,'other'),45*468);
 assert.equal(landing(45001,'other'),46*585);
 assert.equal(calc({minutes:239}).lines.at(-1).amount,0);
 assert.equal(calc({minutes:240}).lines.at(-1).amount,8217);
 assert.equal(calc({minutes:1440,kg:100001},'2027').lines.at(-1).amount,14400);
});
test('manual inputs work beyond presets and unsupported values fail',()=>{
 const extra={...example,kg:193721,origin:107,size:'wide',minutes:470};
 assert.ok(valid(extra));
 assert.equal(estimate(cfg,2026,extra).lines[0].amount,194*702);
 for(const invalid of [{kg:0},{origin:-1},{transfer:0.5},{minutes:1441},{route:'unknown'},{visits:NaN}])
  assert.throws(()=>calc(invalid),RangeError);
});
