import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchRanks, rankCSV} from '../web/groundside.mjs';

const rows = [[1,'A','ON',100],[2,'B','BC',93],[3,'Café','QC',70],[4,'A','NS',55]];
const before = [[1,'A','NS',150],[2,'Café','QC',82],[3,'A','ON',0]];

test('Ranking filters keep national positions, ignore accents and preserve absent prior observations',()=>{
  assert.equal(matchRanks(rows,before,{term:'cafe'}).at(0).rank,3);
  const byChange=matchRanks(rows,before,{order:'rise'});
  assert.deepEqual(byChange.map(r=>r.change),[100,-12,-95,null]);
  assert.deepEqual(matchRanks(rows,before,{order:'down'}).map(r=>r.places),[-3,-1,2,null]);
  assert.equal(matchRanks([...rows,[10,'F','NS',2],[10,'G','NS',2],[12,'H','NS',0]],before,{top:true}).length,6);
});
test('Ranking exports keep zero and unknown counts distinct',()=>{
  const csv = rankCSV(matchRanks(rows,before),{measure:'Annual',period:'2025',against:'2019'});
  assert.match(csv,/"ON","100","2019","3","0","2","100"/);
  assert.match(csv,/"BC","93","2019","","","",""/);
});
