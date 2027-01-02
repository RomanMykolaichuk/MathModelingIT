// node tools/lesson01.dom.test.mjs [offline.html]
// Use linkedom from npm, or set LINKEDOM to an absolute worker.mjs path.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const {parseHTML}=await import(process.env.LINKEDOM || 'linkedom');
const base=fileURLToPath(new URL('../web/lesson-01/',import.meta.url));
const read=p=>fs.readFileSync(p,'utf8');
const pause=()=>new Promise(resolve=>setImmediate(resolve));
async function load(store,offline){
  const {document,Event}=parseHTML(read(offline||base+'index.html'));
  const blobs=[];
  const context=vm.createContext({document,Blob,URL:{createObjectURL:b=>{blobs.push(b);return 'blob:test'}},
    confirm:()=>true,navigator:{},fetch:async p=>({json:async()=>JSON.parse(read(base+p))}),
    localStorage:store,setTimeout:()=>{},scrollTo:()=>{}});
  context.window=context;
  for(const el of document.querySelectorAll('script')){
    vm.runInContext(el.src?read(base+el.src):el.textContent,context);
  }
  await pause();
  const el=sel=>{const x=document.querySelector(sel);assert(x,sel);return x};
  const set=(id,v)=>{const x=el('#'+id);x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))};
  const click=sel=>el(sel).click();
  const next=i=>{click('#next');assert.equal(el('[aria-current="step"]').dataset.step,String(i),el('#notice').textContent)};
  return {el,click,next,set,blobs,document,context};
}
const file=process.argv[2];
const act=(click,name,v=0)=>click(`[data-lab="${name}"][data-id="${v}"]`);
function promptAndClaims(click,next,set){
  act(click,'build');
  act(click,'judge','0-NO');act(click,'judge','1-NO');act(click,'judge','2-UNKNOWN');
  set('reason_verifyAI','Поділяю 120 на 8. Період вимірювань невідомий.');
  next(3);act(click,'judge','0-YES');next(4);
}
function patch(click,set,next){
  act(click,'reproduce');act(click,'patch',3);
  set('reason_debugLab','Після 20 годин модуль створює фіктивний залишок.');
  next(4);act(click,'patch',4);next(5);
  act(click,'order',1);next(5);act(click,'undo');
  for(let i=0;i<5;i++)act(click,'order',i);
  set('reason_workflowLab','Спершу відтворюємо розбіжність.');
}
for(const offline of file?[null,file]:[null]){
 for(const ai of ['ChatGPT','Claude'])for(const mode of ['manual','agent']){
  const store={getItem(){return this.data},setItem(k,v){this.data=v},removeItem(){delete this.data}};
  let ui=await load(store,offline);
  assert(!ui.document.querySelector('#chart'));
  assert(ui.el('[data-step="6"]').disabled);
  ui.next(0);
  ui.el('#persist').checked=true;
  ui.set('guess','-40');ui.next(1);ui.set('route-number','0');ui.click('#route-submit');
  ui.click('[data-rate="0"]');assert.match(ui.el('#readout').textContent,/120 л/);
  ui.click('[data-rate="5"]');assert.match(ui.el('#readout').textContent,/24 год/);
  ui.click('[data-lab="extra"]');ui.click('[data-lab="extra"]');
  assert.match(ui.el('#extraNote').textContent,/вже записано/);
  ui.click('[data-lab="csv"]');assert((await ui.blobs.pop().text()).includes('"120","8","16","0"'));
  ui.set('time','20');ui.next(1);ui.set('time','24');ui.next(2);
  ui=await load(store,offline);
  const {el,click,next,set,blobs,document}=ui;
  if(offline)assert.equal(Buffer.compare(Buffer.from(el('#rescue').href.split(',')[1],'base64'),fs.readFileSync(base+'MyResearchLab.zip')),0);
  const repo='https://github.com/demo-learner/MyResearchLab-01';
  set('repo','https://github.com/DrRomanMykolaichuk/MyResearchLab');next(2);
  set('repo',repo);set('marker','x');next(2);set('marker','MRL-L1-120');
  click('[data-option="1"]');next(2);click('[data-option="2"]');next(3);
  click('[data-value="'+ai+'"]');click('[data-value="'+mode+'"]');
  assert(el('#access').value.includes('demo-learner/MyResearchLab-01'));
  assert(el('#lesson').textContent.includes(ai==='Claude'?'Add from GitHub':'Plugins'));
  el('#access').select=()=>{};click('[data-copy="access"]');await pause();
  assert.match(el('#access-info').textContent,/Ctrl/);
  set('advice','Перевірю нестачу окремо від залишку.');promptAndClaims(click,next,set);
  assert.equal(!!document.querySelector('#fix'),mode==='agent');
  set('before','0');next(4);set('before','-40');next(4);
  patch(click,set,next);
  set('test','48');set('pr',repo+'/pull/1');set('log','STOP');next(5);
  set('log','VS Code OK 6/6');set('pr','https://github.com/another/MyResearchLab/pull/1');next(5);
  set('pr',repo+'/pull/2');set('test','72');next(5);set('route-number','6');click('#route-submit');set('test','48');next(6);
  click('#next');assert.equal(blobs.length,0);
  set('limit','За поповнення потрібен додатковий потік.');
  set('transfer','Порівняти розряд акумулятора за сталого навантаження.');
  click('#next');assert.equal(blobs.length,1);
  const report=await blobs[0].text();assert(report.startsWith('# MyResearchLab')&&report.includes('S_l,r_l_per_h,t_h,R_l')&&report.includes(ai)&&report.includes('/pull/2'));
  click('#reset');assert.equal(store.data,undefined);assert(el('#guess'));
  click('#draft');assert((await blobs[1].text()).includes('Чернетка'));
  console.log(offline?'offline':'site',ai,mode,'PASS');
 }
}
for(const offline of file?[null,file]:[null]){
 const denied=()=>{throw Error('storage denied')};
 const {el,click,set,next,blobs}=await load({getItem:denied,setItem:denied,removeItem:denied},offline);
 set('guess','0');next(1);set('route-number','0');click('#route-submit');set('time','24');next(1);click('[data-rate="5"]');click('[data-rate="0"]');next(2);
 click('[data-value="practice"]');set('marker','MRL-L1-120');click('[data-option="2"]');next(3);
 set('advice','Перевірю нестачу окремо від залишку.');promptAndClaims(click,next,set);
 set('before','-40');patch(click,set,next);
 set('log','Colab OK 6/6');set('test','48');next(6);
 set('limit','Не охоплює повторне наповнення.');set('transfer','Перевірка витрати обчислювальних ресурсів.');
 click('#next');assert((await blobs[0].text()).includes('Чернетка'));
 click('[data-step="2"]');click('[data-value="real"]');assert(el('#repo'));next(2);
 console.log(offline?'offline':'site','practice + blocked storage PASS');
}
