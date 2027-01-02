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

require('../web/progress/roster.js');
const group=new Map(), reserved=new Set(['G001']);
const parse=MMIRoster.parse;
const add=line=>MMIRoster.register(group,parse(line),reserved);
assert.equal(add('Повідомлення від учасника https://github.com/student-a/own.lab.git'),'added');
assert.equal(group.get('G002').repo,'student-a/own.lab');
assert.equal(add('https://github.com/STUDENT-A/OWN.LAB/'),'duplicate');
assert.equal(add('A07 https://github.com/student-b/lab_2027'),'added');
assert.equal(add('A07 https://github.com/student-c/test'),'conflict');
assert.equal(add('https://github.com/student-b/lab_2027/pull/3'),'updated');
assert.equal(group.get('A07').pr,'3');
assert.deepEqual([...MMIRoster.restore([...group.values()],new Map()).values()].map(x=>x.repo),
                 ['student-a/own.lab','student-b/lab_2027']);
for(const url of ['https://github.com/../lab','https://example.org/lab/repo','https://github.com/user/repo?token=x',
  'https://github.com/user/repo/tree/main','https://github.com/a/r https://github.com/b/r',
  'https://github.com/RomanMykolaichuk/MathModelingIT','https://github.com/DrRomanMykolaichuk/MyResearchLab',
  'https://github.com@bad.example/test/lab','https://github.com/x/repo/pull/0']){
  assert.equal(parse(url),null,url);
}
assert.throws(()=>MMIRoster.restore([{code:'G001',repo:'../../lab',pr:''}],new Map()));
const custom='https://github.com/learner/project_2027/pull/12';
assert.deepEqual(check(report.replace(pr,custom),table,2,custom).errors,[]);
assert(check(report.replace(pr,custom),table,2,pr).errors.includes('pr'));
console.log('2.1: personal GitHub links, duplicates, conflicts, restore and PR scope PASS');
