import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {read, query, panel, comparisons} from "../web/noise-model.mjs";

const source=JSON.parse(readFileSync(new URL("../scripts/noise.json",import.meta.url)));
const state=params=>read(source,new URLSearchParams(params));

test("annual movements, concerns and people can move in different directions",()=>{
  const s=state({});
  assert.equal(s.period,"2024-2025");
  assert.equal(panel(source,s,"movements").delta,"+7,955 (+2.7%)");
  assert.equal(panel(source,s,"individuals").delta,"−22 (−11.2%)");
  assert.equal(panel(source,s,"concerns").delta,"+325 (+29.6%)");
});
test("sound uses tenths of dBA without ratio or percentage over different periods",()=>{
  const s=state({monitor:11,activity:"night",period:"2023-2025"});
  assert.equal(panel(source,s,"leq").delta,"−1.6 dBA");
  assert.equal(panel(source,s,"leq").marks[0].text,"61.2 dBA");
  assert.equal(panel(source,s,s.activity).delta,"+1,762 (+18.3%)");
  assert.deepEqual(state(query(s)),s);
  assert.equal(state({activity:"runway"}).activity,"runway");
});
test("invalid URL does not mix periods, categories or station results",()=>{
  for(const p of [{monitor:6},{monitor:13},{period:"2024-2023"},{activity:"reports"}]) {
    assert.equal(state(p).valid,false);
    assert.equal(state(p).period,"2024-2025");
  }
});
test("extra station and year become available independently of defaults",()=>{
  const expanded=structuredClone(source);
  expanded.stations.push({id:30,place:"Example",leq:{2025:55,2026:55.1}});
  expanded.years.push({year:2026});
  assert.equal(comparisons(expanded.years).length,6);
  const selected=read(expanded,new URLSearchParams({monitor:30}));
  assert.equal(panel(expanded,selected,"leq").delta,"+0.1 dBA");
});
