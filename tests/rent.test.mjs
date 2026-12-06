import test from 'node:test';
import assert from 'node:assert/strict';
import {rent} from '../web/rent-model.mjs';
test('new band applies only to the next dollars',()=>{
 for(const [m,pct,owed] of [[0,0,0],[5,1,0],[10,5,50000],[25,8,800000],[100,10,6800000],[250,12,21800000],[300,12,27800000]]){
  assert.equal(rent(m*1e6).total,owed*100);
  assert.equal(rent(m*1e6+1).total,owed*100+pct);
  assert.equal(rent(m*1e6).next,pct);
 }
 for(const x of [-1,NaN,0.1,5e9+1])assert.equal(rent(x),null);
});
