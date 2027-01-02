// npm install --no-save linkedom, or use LINKEDOM=/absolute/path/to/worker.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const {parseHTML}=await import(process.env.LINKEDOM || 'linkedom');
const base=fileURLToPath(new URL('../web/labs/',import.meta.url));
const read=p=>readFileSync(base+p,'utf8');
function load(n,storage){
 const {document,Event}=parseHTML(read('index.html')), blobs=[];
 const ctx=vm.createContext({document,Blob,location:{search:'?lesson='+n},URLSearchParams,
   URL:{createObjectURL:b=>{blobs.push(b);return 'blob:test'}},localStorage:storage,
   navigator:{},setTimeout:()=>{},confirm:()=>true,scrollTo(){}});
 ctx.window=ctx;
 for(const el of document.querySelectorAll('script'))vm.runInContext(read(el.src),ctx,{filename:el.src});
 const el=sel=>{const x=document.querySelector(sel);assert(x,sel);return x};
 const set=(id,v)=>{const x=el('#'+id);x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))};
 const click=s=>el(s).click();
 const next=i=>{click('#next');assert.equal(el('[aria-current="step"]').dataset.step,String(i),el('#notice').textContent)};
 const choose=(name,v)=>click(`[data-choice="${name}"][data-value="${v}"]`);
 return {el,click,next,set,choose,ctx,blobs};
}
const response='Фактичний результат за другої умови порівнюю з ручним розрахунком.';
const store=new Map();
const local={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const blocked={getItem(){throw Error()},removeItem(){throw Error()},setItem(){throw Error()}};
for(const n of [0,12,'bad'])assert(load(n,blocked).el('#controls').hidden);
let count=0,scenarios=0;
for(let n=2;n<=11;n++){
 for(const [ai,mode] of [['ChatGPT','manual'],['Claude','manual'],['ChatGPT','agent'],['Claude','agent'],['Claude','practice']]){
  const {el,next,set,click,choose,ctx,blobs}=load(n,mode==='practice'?blocked:local);
  const course=JSON.parse(decodeURIComponent(el('#source').getAttribute('href').split(',')[1]));
  const {test}=ctx.workshops[n];
  const activity=course.lessons[1].blocks[2];
  const rows=activity.rows.split('\n').map(line=>line.split('|').map(v=>v.trim()));
  const act=(k,v=0)=>click(`[data-lab="${k}"][data-id="${v}"]`);
  assert.equal(course.schema,'cc.course/1');
  assert.equal(course.lessons.length,7);
  assert.equal(course.lessons.reduce((sum,l)=>sum+l.minutes,0),90);
  assert.equal(ctx.MathModelingCatalog[n-1].workshop,'labs/index.html?lesson='+n);
  if(mode==='manual')el('#persist').checked=true;
  next(0);set('guess',response);next(1);next(1);set('route-number',String(ctx.MMIPath.bank[n][1]));click('#route-submit');
  if(mode==='manual')assert.equal(load(n,local).el('[aria-current="step"]').dataset.step,'1');
  next(1);set('reason_'+activity.type,response);
  switch(activity.type){
    case 'verifyAI':
      rows.forEach((r,i)=>act('judge',i+'-'+(i===0?(r[1]==='NO'?'YES':'NO'):r[1])));
      next(1);act('judge','0-'+rows[0][1]);break;
    case 'workflowLab':
      act('order',1);next(1);act('undo');
      rows.forEach((r,i)=>act('order',i));break;
    case 'debugLab':{
      act('reproduce');
      const right=rows.slice(1).every(r=>r[1]===r[3])?3:4;
      act('patch',7-right);next(1);act('patch',right);break;
    }
    default:throw Error(activity.type);
  }
  next(2);
  set('compare',response);next(2);
  const exp=ctx.experiments[n];
  for(const i of exp.opts.keys()){
    choose('scenario',i);
    const html=el('#labResult').innerHTML;
    assert.doesNotMatch(html,/NaN|undefined|Infinity/);
    assert(el('#labResult .metric').textContent);
    if(n===9&&i===1)assert.match(html,/B і C/);
    if(n===8&&i===3)assert.match(html,/ACEG і ADFG/);
    if(n===11&&i===3)assert.match(html,/16 з 200/);
    if(ai==='ChatGPT'&&mode==='manual')scenarios++;
  }
  act('csv');const csv=await blobs.pop().text();
  assert(csv.trim().split('\n').length>exp.opts.length);
  assert.doesNotMatch(csv,/undefined|NaN|Infinity/);
  next(3);choose('ai',ai);choose('mode',mode);set('decision',response);
  next(3);act('build');
  if(n>=3)next(3);
  if(n>2){set('request',response+' [10, 15]');set('probe',response);act('build')}
  if(mode==='agent')assert.match(el('#assembled').value,/Не зливай PR/);
  set('probe',response+' Зміна');next(3);act('build');set('decision',response);next(4);
  next(4);set('log',response);next(5);
  set('numeric','99999');next(5);assert.equal(el('#feedback').className,'bad');
  set('route-number',String(ctx.MMIPath.bank[n][4]));click('#route-submit');
  set('numeric',String(test[1]));set('audit',response);
  if(mode!=='practice'){
   set('pr','https://github.com/DrRomanMykolaichuk/MyResearchLab/pull/1');next(5);
   set('pr','https://github.com/learner/MyResearchLab/pull/3?token=a');assert.equal(el('#pr').value,'');
   set('pr','https://github.com/learner/MyResearchLab/pull/3');
  }
  next(6);next(6);assert.equal(blobs.length,0);
  set('defense',response+'\n# Інший заголовок');set('transfer',response);next(6);
  assert.equal(blobs.length,1);
  const text=await blobs[0].text();
  assert(text.includes('    # Інший заголовок'));assert(text.startsWith('# MyResearchLab'));assert(text.includes('Незалежна перевірка'));assert(text.includes(ai));assert(text.includes(mode==='practice'?'Чернетка':'До захисту'));
  assert.equal(text.includes('learner/MyResearchLab/pull/3'),mode!=='practice');
  click('#reset');assert.equal(el('#guess').value,'');
  count++;
 }
}
console.log('PASS',count,'paths and',scenarios,'distinct scenario options');


const home=parseHTML(read('../index.html'));
const page=vm.createContext({document:home.document,localStorage:blocked});
page.window=page;page.addEventListener=()=>{};
for(const tag of home.document.querySelectorAll('script[src]')){
 vm.runInContext(read('../'+tag.src),page,{filename:tag.src});
}
const cards=home.document.querySelectorAll('#course-catalog a.primary');
assert.equal(cards.length,11);
for(const [i,a] of [...cards].entries())assert.equal(a.getAttribute('href'),page.MathModelingCatalog[i].workshop);
const slider=home.document.querySelector('#reliability-weight');
slider.value='0.10';slider.dispatchEvent(new home.Event('input'));
assert.match(home.document.querySelector('#mcda-insight').textContent,/B і C/);
assert(home.document.querySelector('#storage-warning'));
console.log("PASS landing links, blocked storage, WSM tie");
