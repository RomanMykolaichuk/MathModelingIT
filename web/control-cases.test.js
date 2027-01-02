"use strict";
const fs = require("fs");
const path = require("path");
const E = require("./lab-engine.js");
const C = JSON.parse(fs.readFileSync(path.join(__dirname,"control-cases.json"),"utf8"));

function near(a,b,tol=1e-8) {
  if (Math.abs(a-b)>tol) throw new Error("expected "+b+", got "+a);
}
function same(a,b,label) {
  if (JSON.stringify(a)!==JSON.stringify(b)) throw new Error(label+": expected "+JSON.stringify(b)+", got "+JSON.stringify(a));
}

for (const key of ["baseline","scenario"]) {
  const c=C.resource[key];
  near(E.resourceValue(c.time,c.s0,c.rate,c.clamp_zero),c.expected_value);
  near(E.depletionTime(c.s0,c.rate),c.expected_depletion_time);
}

let r=E.cpm(E.BASE_TASKS);
near(r.duration,C.network.baseline.expected_duration);
same(r.path,C.network.baseline.expected_path,"baseline critical path");

for (const key of ["delay_c3","delay_d3"]) {
  const c=C.network[key];
  r=E.cpm(E.applyDelay(E.BASE_TASKS,c.task,c.delay));
  near(r.duration,c.expected_duration);
  if (c.expected_path) same(r.path,c.expected_path,key+" critical path");
}

for (const key of ["baseline","low_reliability"]) {
  const c=C.mcda[key], w=E.focusedWeights(c.reliability_weight);
  const wr=E.rank(E.wsm(w)), tr=E.rank(E.topsis(w));
  if (c.expected_wsm_ranking) same(wr.map(x=>x[0]),c.expected_wsm_ranking,"WSM ranking");
  if (c.expected_topsis_ranking) same(tr.map(x=>x[0]),c.expected_topsis_ranking,"TOPSIS ranking");
  if (c.expected_wsm_leaders) {
    same(wr.filter(([,s])=>wr[0][1]-s<=1e-10).map(([n])=>n).sort(),c.expected_wsm_leaders,"WSM leaders");
  }
  if (c.expected_wsm_top && wr[0][0]!==c.expected_wsm_top) throw new Error("WSM top mismatch");
  if (c.expected_topsis_top && tr[0][0]!==c.expected_topsis_top) throw new Error("TOPSIS top mismatch");
  if (c.expected_wsm_c) near(Object.fromEntries(wr).C,c.expected_wsm_c,1e-9);
  if (c.expected_topsis_c) near(Object.fromEntries(tr).C,c.expected_topsis_c,1e-9);
}

console.log("Web control cases: PASS");

const assert = require("node:assert/strict");
for (const name of ["course-catalog","labs/content","labs/research-cases","labs/course","labs/results","labs/experiments"]) {
  require("./"+name+".js");
}
const catalog=globalThis.MathModelingCatalog;
assert.equal(catalog.length,11);
for (const [index,lesson] of catalog.entries()) {
  assert(fs.existsSync(path.join(__dirname,lesson.workshop.split("?")[0])));
  if (!index) continue;
  const n=index+1, course=globalThis.composeWorkshop(n);
  assert.equal(lesson.workshop,"labs/index.html?lesson="+n);
  assert.equal(course.schema,"cc.course/1");
  assert.equal(course.lessons.length,7);
  assert.equal(course.lessons.reduce((a,l)=>a+l.minutes,0),90);
  const lab=globalThis.experiments[n];
  for (const i of lab.opts.keys()) {
    const view=lab.calc(i);
    assert.match(view,/class="metric"/);
    assert.doesNotMatch(view,/NaN|undefined|Infinity/);
  }
}
assert.match(globalThis.experiments[8].calc(3),/ACEG і ADFG/);
assert.match(globalThis.experiments[9].calc(1),/B і C/);
assert.match(globalThis.experiments[11].calc(3),/16 з 200/);
console.log("Workshop catalog and scenarios: PASS");

require('./labs/research-ui.js');
const counts={};
const researchCodes={promptLab:'T6',verifyAI:'W5',debugLab:'T7',experimentLab:'E5',workflowLab:'T8',portfolioLab:'K5'};
const matchTrace=(n,input,index)=>{
  const values=input.replaceAll('−','-').match(/-?\d+/g).map(Number);
  const [x,y]=values;
  const bool=b=>b?'True':'False';
  switch(n){
    case 1:return [Math.max(0,120-8*x),120-8*x,Math.abs(120-8*x),Math.max(0,120-8*x)][index];
    case 4:return [bool(x*y<=0),bool(x*y>0),bool(x*y<=0),bool(x*y<0)][index];
    case 5:return [Math.max(x,y),Math.min(x,y),Math.min(-x,-y),-Math.min(-x,-y)][index];
    case 10:return [20+12*x,20-12*x,20+12*x,12*x][index];
    default:throw Error('Missing trace control for '+n);
  }
};
for(let n=1;n<=11;n++){
  const d=n===1?require('./lesson-01/course.json'):globalThis.composeWorkshop(n);
  const blocks=d.lessons.flatMap(l=>l.blocks).filter(b=>Object.hasOwn(researchCodes,b.type));
  const types=blocks.map(b=>b.type);
  assert(types.includes('promptLab')&&types.at(-1)==='portfolioLab');
  assert.equal(types.length,n===1?6:3);
  for(const b of blocks){
    const code=researchCodes[b.type];
    counts[code]=(counts[code]||0)+1;
    const rows=b.rows.split('\n').map(line=>line.split('|').map(v=>v.trim()));
    assert(rows.every(row=>row.every(Boolean)));
    if(code==='W5')assert.deepEqual(rows.map(r=>r[1]).sort(),['NO','UNKNOWN','YES']);
    if(code==='T8')assert(new Set(rows.map(r=>r[0])).size===rows.length&&rows.length>=3);
    if(code==='T7'){
      const cases=rows.slice(1);
      assert.equal([3,4].filter(j=>cases.every(r=>r[1]===r[j])).length,1);
      for(const row of cases)for(let j=1;j<5;j++)assert.equal(row[j],String(matchTrace(n,row[0],j-1)));
    }
  }
  if(n===1)continue;
  const table=globalThis.workshopCSV(n,[...globalThis.experiments[n].opts.keys()]);
  assert(table.every(r=>r.length===table[0].length));
  assert(!/undefined|NaN|Infinity/.test(table.flat().join()));
  if(n===2)near(table[11][4],.796333);
  if(n===4)near(table[2][4],13.722813,1e-6);
  if(n===6)near(table[2][2],55);
  if(n===9)near(table[6][2],table[7][2],1e-10);
  if(n===11)assert.deepEqual(table.at(-1).slice(3,6),[16,184,'']);
}
assert.deepEqual(counts,{T6:11,W5:5,T7:4,E5:1,T8:4,K5:11});
console.log('Research blocks, numeric traces and CSV: PASS');

require('../tools/progress.test.cjs');
