'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
for(const file of ['lab-engine','labs/content','labs/results','labs/experiments','progress/route','progress/review']){
  require('../web/'+file+'.js');
}
const {check,cases}=MMIReview, table=cases();
const rules=fs.readFileSync(path.join(__dirname,'../templates/MyResearchLab/checks/rules.cjs'),'utf8');
for(const module of ['route','review']){
  assert(rules.includes(fs.readFileSync(path.join(__dirname,'../web/progress/'+module+'.js'),'utf8')),
    'Run node tools/build_checks.cjs');
}
const {table:cached}=require('../templates/MyResearchLab/checks/rules.cjs');
for(let n=1;n<=11;n++){
  const question=MMIPath.bank[n];
  const direct={}, guided={};
  for(const x of ['', ' ', 'NaN', 'Infinity', '1+1', '0x0'])MMIPath.submit(n,direct,x);
  assert.deepEqual(direct,{});
  MMIPath.submit(n,direct,question[1]);
  assert.equal(MMIPath.status(n,direct),'direct');
  MMIPath.submit(n,direct,question[6]);
  assert.equal(MMIPath.status(n,direct),'advanced');
  MMIPath.submit(n,guided,'9999');
  MMIPath.submit(n,guided,'9999');
  assert.equal(MMIPath.status(n,guided),'retry');
  MMIPath.submit(n,guided,String(question[4]).replace('.',','));
  assert.equal(MMIPath.status(n,guided),'guided');
  assert.equal(guided.attempts,3);
  if(n===1)continue;
  assert.equal(table[n].answer,cached[n].answer);
  assert.equal(table[n].groups.length,cached[n].groups.length);
  const csv=[table[n].header,...table[n].groups.flat()].join('\n');
  const probe='# MyResearchLab · '+MMIReview.label(n)+' · Test\n\n## Синтетичні проби CSV\n\n    '+csv.replaceAll('\n','\n    ');
  assert(!check(probe,cached).errors.includes('trials'));
  assert(check(probe.slice(0,probe.lastIndexOf(',')+1)+'999999',cached).errors.includes('trials'));
}
const pr='https://github.com/learner/MyResearchLab/pull/3';
const fields={'Прогноз':'дані моделі','Контрольне число':'80','PR':pr,
  'Маршрут 2.1':'{"code":"A07","first":30,"attempts":1}',
  'Синтетичні проби CSV':[table[2].header,...table[2].groups.slice(0,2).flat()].join('\n')};
for(const title of ['Порівняння','Рішення щодо ШІ','Запуск','Перевірка','Висновок','Перенесення',
 'Зібраний запит','Мій текст завдання','Моя перевірка запиту','W5 · Перевірка відповіді ШІ']){
  fields[title]='Синтетичний приклад.';
}
const report=['# MyResearchLab · L02 · Test','До захисту · самоопис зовнішньої роботи',
  ...Object.entries(fields).map(([k,v])=>'## '+k+'\n\n    '+v.replaceAll('\n','\n    '))].join('\n\n');
const errors=s=>check(s,table,2,pr).errors;
assert.deepEqual(errors(report),[]);
assert.throws(()=>check(report,table,3));
for(const [a,b,flag] of [['80\n','81\n','numeric'],['До захисту','Чернетка','draft'],
  [pr,pr+'2','pr'],['## Запуск','## Інше','evidence'],['"first":30','"first":12','route'],
  ['3000,0','3000,9','trials'],['## Висновок','## Запуск','format']]){
  assert(errors(report.replace(a,b)).includes(flag),flag);
}
console.log('2.1: all diagnostic routes, reference data and invalid reports PASS');
