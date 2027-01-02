'use strict';
// Website adapter for ContentCreator research blocks. No student code or Markdown is evaluated.
globalThis.researchUI=function researchUI(n,course,getState,save,notify){
 const $=id=>document.getElementById(id);
 const e=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const blocks=course.lessons.flatMap(l=>l.blocks);
 const block=type=>blocks.find(b=>b.type===type);
 const rows=b=>b.rows.split('\n').map(line=>line.split('|').map(x=>x.trim()));
 const keys={YES:'Підтверджено',NO:'Спростовано',UNKNOWN:'Бракує даних'};
 const labels={verifyAI:'W5 · Перевірка відповіді ШІ',debugLab:'T7 · Налагодження',workflowLab:'T8 · Дослідницький процес'};
 const id='L'+String(n).padStart(2,'0');
 const btn=(action,v,title,active=false,disabled=false)=>`<button type="button" data-lab="${action}" data-id="${v}" aria-pressed="${active}" ${disabled?'disabled':''}>${e(title)}</button>`;
 const field=(k,label,hint,value='')=>`<label for="${k}">${e(label)}</label><textarea id="${k}" data-field="${k}" rows="2" maxlength="1800" placeholder="${e(hint)}">${e(getState()[k]??value)}</textarea>`;
 const reasonKey=k=>'reason_'+k;
 const reason=k=>String(getState()[reasonKey(k)]||'').trim();
 const blank=k=>String(getState()[k]||'').trim().length<8;
 function status(kind){
   const s=getState(), r=rows(block(kind));
   if(kind==='verifyAI')return r.every(([,key],i)=>s.verdicts?.[i]===key);
   if(kind==='debugLab')return s.reproduced&&[3,4].includes(s.patch)&&r.slice(1).every(row=>row[1]===row[s.patch]);
   return r.every((_,i)=>s.order?.[i]===i)&&s.order.length===r.length;
 }
 function problem(kind){
   if(!status(kind))return {verifyAI:'Зіставте всі три тези з умовою. Для непідтвердженого твердження бракує даних.',
    debugLab:'Відтворіть збій і виберіть правку, яка проходить усі проби.',
    workflowLab:'Упорядкуйте всі дії, орієнтуючись на результат попередньої.'}[kind];
   if(reason(kind).length<8)return 'Запишіть власне обґрунтування під вправою.';
 }
 function trace(r,j){
   return `<div class="cc-scroll"><table><thead><tr><th>${e(r[0][0])}</th><th>Очікуємо</th><th>Отримали</th></tr></thead><tbody>${r.slice(1).map(row=>
   `<tr><td>${e(row[0])}</td><td>${e(row[1])}</td><td class="${row[j]===row[1]?'cc-ok':'cc-fail'}">${row[j]===row[1]?'✓':'×'} ${e(row[j])}</td></tr>`).join('')}</tbody></table></div>`;
 }
 function challenge(kind){
   const b=block(kind),r=rows(b),s=getState();
   let ui='',q='';
   if(kind==='verifyAI'){
     q='Який розрахунок або факт підтверджує ваш вибір?';
     ui=r.map(([claim,key,why],i)=>{
       const answer=s.verdicts?.[i];
       return `<div class="cc-claim"><strong>${i+1}. ${e(claim)}</strong>
        <div class="actions">${Object.entries(keys).map(([v,label])=>btn('judge',i+'-'+v,label,answer===v)).join('')}</div>
        ${answer?`<p role="status" class="${answer===key?'cc-ok':'cc-fail'}">${answer===key?'✓ ':'Спробуйте ще. '}${e(why)}</p>`:''}</div>`
     }).join('');
   }else if(kind==='debugLab'){
     q='Яка проба розрізняє дві правки і чому?';
     ui=`<p class="muted">Симуляція за таблицею тестів. Python тут не виконується. Реальну зміну запустіть окремо.</p>
       <pre>${e(r[0][2])}</pre>${btn('reproduce',0,'Відтворити збій',false,s.reproduced)}
       ${s.reproduced?`<div class="actions">${[3,4].map(i=>btn('patch',i,r[0][i],s.patch===i)).join('')}</div>
       <p>${s.patch?'Після правки':'Початковий код'}</p>${trace(r,[3,4].includes(s.patch)?s.patch:2)}
       ${s.patch?btn('original',0,'Знову показати початковий код'):''}`:''}`;
   }else{
     q='Що саме перевірите перед наступною дією?';
     const order=s.order||[],wrong=order.findIndex((v,i)=>v!==i);
     const bank=r.map((_,i)=>i).sort((a,b)=>((a*7+n)%11)-((b*7+n)%11));
     if(bank.every((x,i)=>x===i))bank.reverse();
     ui=`<p class="muted">Вибирайте дії по черзі. Якщо помилилися, поверніться на крок назад.</p>
      <div class="cc-order">${bank.filter(i=>!order.includes(i)).map(i=>btn('order',i,r[i][0])).join('')}</div>
      <ol>${order.map((v,i)=>`<li>${e(r[v]?.[0])}${i===v?' → '+e(r[v][1]):''}</li>`).join('')}</ol>
      ${wrong>=0?`<p class="cc-fail">На кроці ${wrong+1} потрібен результат «${e(r[wrong][1])}».</p>`:''}
      ${btn('undo',0,'Скасувати останню дію',false,!order.length)}`;
   }
   return `<section class="cc-box" id="challenge" data-kind="${kind}"><span class="tag">${labels[kind]}</span><h3 tabindex="-1" id="challengeTitle">${e(b.title)}</h3>
     <p>${e(b.body)}</p>${ui}
     <div role="status" class="cc-ok">${status(kind)?'✓ '+e(b.feedback):''}</div>
     ${field(reasonKey(kind),q,'Обґрунтуйте рішення своїми словами.')}</section>`;
 }
 function assemble(){
   const b=block('promptLab'),r=rows(b),s=getState();
   const task=(s.request||'').trim(),probe=(s.probe||'').trim();
   if(task.length<25||probe.length<8)return '';
   if(n>=3&&n<=6&&(r[0][1].match(/\[[^\]]+\]/g)||[]).some(tag=>task.includes(tag)))return '';
   const context=n>1&&s.mode==='agent'?`Працюй лише з ${id.toLowerCase()}-trial у моїй копії MyResearchLab. До погодження плану нічого не змінюй. Не зливай PR.`:
     'Відповідай у чаті. Файли не змінюй.';
   return [b.body,context,r[0][0]+'\n'+task,r[1][0]+'\n'+probe,'Відокрем припущення від розрахунків. Познач, чого ти не перевіряв.'].join('\n\n');
 }
 function prompt(){
   const s=getState(),b=block('promptLab'),r=rows(b);
   if(s.request==null)s.request=n<=6?r[0][1]:'';
   if(s.probe==null)s.probe=n===1?'Перевір t = 0 і випадок без витрати. Покажи розрахунки в літрах.':n===2?r[1][1]:'';
   const built=s.prepared&&s.prepared===assemble();
   return `<section class="cc-box"><span class="tag">T6 · Конструктор запиту</span>
    <h3>${e(b.title)}</h3><p>${e(b.body)}</p>
    <p>${n<=2?'Прочитайте готові частини й уточніть за потреби.':n<=6?'Замініть усі підказки у квадратних дужках конкретними умовами.':e(r[0][1])}</p>
    ${field('request',r[0][0],'Мета, вхідні дані й обмеження') + field('probe',r[1][0],r[1][1])}
    ${btn('build',0,'Зібрати запит')}
    <div id="cc-preview" ${built?'':'hidden'}><label for="assembled">Готовий текст для ${e(n!==1&&s.mode==='agent'?(s.ai==='Claude'?'Claude Code':'Codex'):s.ai)}</label>
     <textarea id="assembled" rows="8" readonly>${built?e(s.prepared):''}</textarea>
     <div class="actions">${btn('copy',0,'Копіювати запит')}<span id="copied" role="status"></span></div></div>
    <p class="muted">Сторінка нічого не надсилає. У режимі репетиції перевірте запит з колегою.</p></section>`;
 }
 function promptIssue(){
   const text=assemble();
   if(!text)return 'Доповніть завдання та незалежну перевірку. Замініть позначені поля шаблону.';
   if(getState().prepared!==text)return 'Натисніть «Зібрати запит» після останньої зміни.';
 }
 const csvButton=()=>btn('csv',0,'Завантажити CSV ↓');
 function addTrial(stock,rate,time){
   const s=getState();
   if(![stock,rate,time].every(x=>Number.isInteger(x)&&x>=0&&x<=100000))return 'Потрібні три цілі числа від 0 до 100 000.';
   s.trials??=[];
   if(s.trials.some(row=>row[0]===stock&&row[1]===rate&&row[2]===time))return 'Таку пробу вже записано.';
   if(s.trials.length>=23)return 'Уже додано 20 власних проб.';
   s.trials.push([stock,rate,time,Math.max(0,stock-rate*time)]);
 }
 function planned(){
   const s=getState();
   return rows(block('experimentLab')).every(row=>s.trials?.some(t=>row.every((v,i)=>+v===t[i])));
 }
 function series(){
   const data=getState().trials||[];
   return `<div class="cc-scroll"><table><thead><tr><th>Запас, л</th><th>л/год</th><th>Год</th><th>Залишок, л</th></tr></thead><tbody>${data.map(row=>'<tr>'+row.map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
    ${planned()?'<p class="cc-ok">✓ Три контрольні проби виконано. Перевірте власну умову за бажанням.</p>':'<p>Перемкніть витрату на графіку, щоб записати всі три проби.</p>'}${csvButton()}`;
 }
 function water(){
   return `<section class="cc-box"><span class="tag">E5 · Серія проб</span><div id="series">${series()}</div><details id="extra" ${planned()?'':'hidden'}><summary>Власна умова</summary>
   ${['Запас, л','Витрата, л/год','Час, год'].map((label,i)=>`<label>${label}<input type="number" min="0" max="100000" step="1" id="param${i}" value="${[120,8,16][i]}"></label>`).join('')}
   ${btn('extra',0,'Додати пробу')}<p id="extraNote" role="status"></p></details></section>`;
 }
 function updateSeries(){
   $('series').innerHTML=series();$('extra').hidden=!planned();
 }
 function csv(){
   const s=getState();
   if(n===1)return [['S_l','r_l_per_h','t_h','R_l'],...s.trials||[]];
   return globalThis.workshopCSV(n,s.seen);
 }
 function download(filename,body,type){
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([body],{type:type+';charset=utf-8'}));a.download=filename;
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 function evidence(){
   const s=getState(), items=[['Зібраний запит',s.prepared]];
   for(const b of blocks.filter(b=>labels[b.type])){
     const r=rows(b);
     const result=b.type==='verifyAI'?r.map(([q],i)=>q+' → '+(keys[s.verdicts?.[i]]||'…')).join('\n'):
      b.type==='debugLab'?'Симуляція за таблицею. Вибрано '+(r[0][s.patch]||'…'):
      (s.order||[]).map((v,i)=>(i+1)+'. '+r[v]?.[0]).join('\n');
     items.push([labels[b.type],result+'\n'+reason(b.type)]);
   }
   items.push(['Синтетичні проби CSV',csv().map(r=>r.join(',')).join('\n')]);
   return items;
 }
 const path=globalThis.MMIPath;
 function adaptive(){
   const s=getState(), stage=path.status(n,s.route);
   $('learner').value=path.code(s.learner);
   $('share-note').textContent='';
   if(s.step===1 || (s.step===5 && s.route?.help))return path.panel(n,s.route);
   if(s.step>1)return '<p class="micro">Маршрут · '+path.labels[stage]+'</p>';
   return '';
 }
 function pending(){
   if(getState().step<1)return false;
   const stage=path.status(n,getState().route);
   if(stage==='start'||stage==='retry'){
     $('route-number')?.focus();
     return true;
   }
   return false;
 }
 function support(){
   const s=getState();
   if(s.step!==5 || !['direct','advanced'].includes(path.status(n,s.route)))return;
   s.route.help=true;
   const panel=$('lesson').querySelector('.micro');
   if(panel)panel.outerHTML=path.panel(n,s.route);
   else $('lesson').insertAdjacentHTML('afterbegin',path.panel(n,s.route));
   $('route-number').focus();
   changed();
 }
 $('learner').oninput=()=>{
   getState().learner=path.code($('learner').value.trim().toUpperCase());
   $('share-note').textContent=getState().learner?'':'Почніть з літери A–Z, далі літери, цифри, _ або -. Від 2 до 20 символів.';
   save();
 };
 $('share').onclick=()=>{
   const summary=path.snapshot(n,getState());
   if(!summary.learner){$('share-note').textContent='Вкажіть код, наприклад A07.';return}
   download(summary.learner+'-'+id+'.json',JSON.stringify(summary,null,2),'application/json');
   $('share-note').textContent='Файл підготовлено. Відповіді й адресу PR не додано.';
 };
 function answerRoute(){
   const s=getState();
   const result=path.submit(n,s.route??={},$('route-number').value);
   $('route').outerHTML=path.panel(n,s.route);
   $('route-feedback').textContent=result;
   $('route-feedback').focus();
   notify();save();
 }
 $('layout').addEventListener('keydown',ev=>{
   if(ev.target.id==='route-number'&&ev.key==='Enter'){ev.preventDefault();answerRoute()}
 });
 function portfolio(){
   const b=block('portfolioLab'),s=getState();
   const practice=s.mode==='practice'||s.path==='practice';
   const mode=practice?'Репетиція · лише чернетка':'Робота у власній копії · самоопис';
   return `<section class="cc-box"><span class="tag">K5 · Портфоліо MyResearchLab</span><h3>${mode}</h3>
   <p>${e(b.body)}</p><details><summary>Що увійде до протоколу</summary>
   <ul>${rows(b).map(([k,h])=>`<li><strong>${e(k)}</strong> · ${e(h)}</li>`).join('')}</ul>
   ${evidence().map(([title,answer])=>`<h4>${e(title)}</h4><pre>${e(answer)}</pre>`).join('')}</details>
   <p>Звірте дані та збережіть <code>MyResearchLab-${id}${practice?'-draft':''}.md</code> у власній папці <code>reports/</code>. Не додавайте персональних або службових даних. Додайте файл до гілки вашого PR. У Checks відкрийте MyResearchLab 2.1. Перед експортом за бажанням вкажіть код у «Прогрес для викладача». Завантаження не створює коміт.</p></section>`;
 }
 function report(draft,items){
   const s=getState(),practice=s.mode==='practice'||s.path==='practice';
   const code=v=>String(v??'').replace(/\r\n?|[\u2028\u2029]/g,'\n').split('\n').map(l=>'    '+l).join('\n');
   const mode=practice?'Репетиція · Чернетка':draft?'Чернетка':'До захисту · самоопис зовнішньої роботи';
   items.push(['Маршрут 2.1',JSON.stringify({code:path.code(s.learner),...s.route})]);
   const text=['# MyResearchLab · '+id+' · '+course.title,mode,'Синтетичні дані. Виконання перевіряє викладач.',
     ...[...items,...evidence()].map(([k,v])=>'## '+k+'\n\n'+code(v||'…'))].join('\n\n')+'\n';
   download('MyResearchLab-'+id+(draft||practice?'-draft':'')+'.md',text,'text/markdown');
 }
 function changed(){
   const s=getState();
   if(n===1)s.reached=s.step;else s.open=s.step;
   document.querySelectorAll('[data-step]').forEach(el=>el.disabled=+el.dataset.step>s.step);
   save();
 }
 $('layout').addEventListener('input',ev=>{
   if(['request','probe'].includes(ev.target.dataset.field)){
     const s=getState(),response=n===1?'advice':'decision';
     if(s.prepared){s[response]='';if($(response))$(response).value=''}
     s.prepared='';$('cc-preview').hidden=true;save();
   }
 });
 $('layout').addEventListener('click',async ev=>{
   if(ev.target.id==='route-submit'){answerRoute();return}
   const el=ev.target.closest('button[data-lab]');if(!el||el.disabled)return;
   const {lab:act,id:v}=el.dataset,s=getState();
   notify();
   if(act==='csv'){
     const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
     download(id+'-trials.csv','\uFEFF'+csv().map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n','text/csv');
     return;
   }
   if(act==='extra'){
     const values=[0,1,2].map(i=>$('param'+i).value.trim()).map(v=>v===''?NaN:Number(v));
     const issue=addTrial(...values);if(!issue){changed();updateSeries()}
     $('extraNote').textContent=issue||'Додано до таблиці.';return;
   }
   if(act==='build'){
     s.prepared=assemble();$('cc-preview').hidden=!s.prepared;
     if(!s.prepared){notify(promptIssue());return}
     $('assembled').value=s.prepared;$('copied').textContent='';save();$('assembled').focus();return;
   }
   if(act==='copy'){
     if(promptIssue()){notify(promptIssue());return}
     try{await navigator.clipboard.writeText(s.prepared);$('copied').textContent='Скопійовано.'}
     catch{$('assembled').select();$('copied').textContent='Натисніть Ctrl+C або ⌘C.'}
     return;
   }
   const kind=$('challenge').dataset.kind;
   if(act==='judge'){const [i,k]=v.split('-');(s.verdicts??={})[i]=k}
   if(act==='reproduce'||act==='original'){s.reproduced=true;s.patch=null}
   if(act==='patch'&&s.reproduced)s.patch=+v;
   if(act==='order'&&!s.order?.includes(+v))(s.order??=[]).push(+v);
   if(act==='undo')s.order?.pop();
   changed();
   $('challenge').outerHTML=challenge(kind);
   const focus=document.querySelector(`[data-lab="${act}"][data-id="${v}"]:not(:disabled)`)||document.querySelector('#challenge button:not(:disabled)')||$('challengeTitle');
   focus.focus({preventScroll:true});
 });
 return {adaptive,pending,support,challenge,problem,prompt,promptIssue,water,addTrial,planned,updateSeries,csvButton,portfolio,report};
};
