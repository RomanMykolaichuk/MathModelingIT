'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const number=Number(new URLSearchParams(location.search).get('lesson') || 2);
 if(!Number.isInteger(number)||number<2||number>11){
   $('lesson').textContent='Для цього номера немає практикуму. Відкрийте «Усі заняття».';
   $('controls').hidden=true;return;
 }
 const n=number, id='L'+String(n).padStart(2,'0'), item=MathModelingCatalog[n-1];
 const course=composeWorkshop(n), unit=workshops[n], experiment=experiments[n];
 const block=(i,j=0)=>course.lessons[i].blocks[j];
 const names=['Прогноз','Модель','Експеримент','Робота з ШІ','Практика','Перевірка','Захист'];
 const key='mmi-v2-'+id+'-1';
 function fresh(){return {step:0,open:0,ai:'ChatGPT',mode:'manual',scenario:experiment.initial,seen:[]}}
 let s=fresh();
 const e=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const ext=(href,value)=>`<a target="_blank" rel="noopener noreferrer" href="${e(href)}">${e(value)} ↗</a>`;
 const note=body=>`<div class="note">${body}</div>`;
 const detail=(title,body)=>`<details><summary>${title}</summary>${body}</details>`;
 function input(k,title,hint='',short=false){
   const attr=`id="${k}" data-field="${k}" placeholder="${e(hint)}"`;
   return `<label for="${k}">${e(title)}</label>`+(short?
    `<input ${attr} value="${e(s[k])}" maxlength="230">`:`<textarea ${attr} maxlength="2000">${e(s[k])}</textarea>`);
 }
 const zip='<a class="btn primary" href="MyResearchLab-02-11.zip" download>Доповнення L02–L11 ↓</a>';
 const choose=(k,value,name)=>`<button data-choice="${k}" data-value="${e(value)}" aria-pressed="${s[k]===value}">${e(name)}</button>`;
 const pack=ext('https://github.com/RomanMykolaichuk/MathModelingIT/tree/main/lessons/'+item.id,'Повний Python-пакет');
 const rubric=detail('Критерії захисту · 10 балів',`<ol><li>Прогноз і пояснення припущень.</li><li>Зміна параметра або коду у власній гілці, перегляд PR.</li><li>Реальний запуск і незалежна перевірка.</li><li>Власне рішення щодо поради ШІ.</li><li>Відповідь на нову умову й перенесення у своє дослідження.</li></ol>
 <p>Викладач ставить 2 за самостійну дію з поясненням, 1 — із допомогою, 0 — без доказів. Для зарахування потрібно 7/10 і щонайменше 1 за кожну з перших чотирьох дій. Початковий прогноз може бути хибним.</p>`);
 function save(){
   try{
     if($('persist').checked){
       localStorage.setItem(key,JSON.stringify(s));
       $('storeNote').textContent='Збережено локально на цьому пристрої.';
     }else{
       localStorage.removeItem(key);
       $('storeNote').textContent='Після оновлення записи зникнуть. Завантажте чернетку.';
     }
   }catch{
     $('storeNote').textContent='Сховище недоступне. Завантажте чернетку перед виходом.';
     $('persist').checked=false;
   }
 }
 function first(){
   return `<p class="lead">${e(block(0).body)}</p>
   ${s.first?note('Ваш прогноз · '+e(s.first)):input('guess','Моя гіпотеза і причина','Поясніть припущення до обчислень.')}
   ${note('<b>Ваш результат</b><p>'+e(unit.proof)+'</p>')}
   <p class="muted">90 хв · ${e(unit.tech)} · Практика для ад’юнктів. Потрібні власний MyResearchLab із заняття 1 та комп’ютер із Python або Jupyter. Доступна репетиція без GitHub.</p>
   ${rubric}`;
 }
 function concept(){
   const q=block(1,2);
   return `<p>${e(block(1).body)}</p><pre>${e(unit.formula)}</pre><p>${e(unit.gloss)}</p>
    <div class="actions">${ext('../'+item.theoryUrl,'Мінікнига')} ${ext('https://github.com/RomanMykolaichuk/MathModelingIT/blob/main/lessons/'+item.id+'/README.md','Конспект')}</div>
    <div class="quiz"><b>${e(q.body)}</b>${q.options.split('\n').map((opt,i)=>choose('answer',String(i+1),opt)).join('')}
    <div role="status" class="${s.answer===q.key?'tip':'bad'}" ${s.answer?'':'hidden'}>${s.answer===q.key?'Так. ':'Перегляньте рішення. '}${e(q.feedback)}</div></div>`;
 }
 function trial(){
   if(!s.seen.includes(s.scenario))s.seen.push(s.scenario);
   return `<p>${e(unit.lab)}</p><section class="example"><b>${e(experiment.title)}</b><div class="actions">${experiment.opts.map((option,i)=>choose('scenario',i,option)).join('')}</div>
   <div id="labResult" aria-live="polite">${experiment.calc(s.scenario)}</div>
   <div class="micro">Переглянуто сценаріїв · ${s.seen.length} із ${experiment.opts.length}</div></section>
   <p class="muted">${[2,5,6,7,11].includes(n)?'Еталонні результати отримано завчасно з Python на синтетичних даних.':'Модель обчислюється в браузері на синтетичних даних.'} Окремо відтворіть експеримент у Python.</p>
   ${note('Ваш прогноз · '+e(s.first))}${input('compare',block(2,2).body,'Запишіть дві умови, значення та відмінність.')}`;
 }
 const agentContext=`Працюй лише у гілці ${id.toLowerCase()}-trial власної навчальної копії. Спершу запропонуй план без запису. Дочекайся мого погодження. Не зливай PR.`;
 const missing=v=>n>=3&&n<=6&&(unit.ai.match(/\[[^\]]+\]/g)||[]).some(tag=>v.includes(tag));
 function assistant(){
   const gpt=s.ai==='ChatGPT', agent=gpt?'Codex':'Claude Code';
   const write=s.mode==='agent', rehearsal=s.mode==='practice';
   const connect=gpt?'Відкрийте Settings → Plugins → GitHub. Оберіть лише особисту навчальну копію.':'У новому чаті + → Add from GitHub виберіть свою копію і потрібний файл. Після зміни версії повторно додайте актуальний файл.';
   const target=write?(gpt?'https://chatgpt.com/codex':'https://claude.ai/code'):(gpt?'https://chatgpt.com/':'https://claude.ai/new');
   const task=n<=6?unit.ai:'';
   const context=write?agentContext:'Дай пораду текстом. Файли змінюю самостійно.';
   const next=write?`Після перевірки плану погодьте тільки потрібну зміну в ${agent}. Попросіть журнал, назву гілки й PR. Перевірте факт запису в GitHub. У разі відсутності прав виберіть ручну правку.`:'Застосуйте обрану пораду вручну. Зафіксуйте, з чим не погодилися.';
   return `<div class="actions">${choose('ai','ChatGPT','ChatGPT')}${choose('ai','Claude','Claude')}</div>
    <div class="actions">${choose('mode','manual','Вручну')}${choose('mode','agent',agent)}${choose('mode','practice','Репетиція')}</div>
    ${note((write?'У '+agent+' виберіть свій MyResearchLab. ':connect+' ')+
      'Якщо у копії ще немає папки labs, розпакуйте доповнення та прочитайте README. Для звичайного чату достатньо вставити текст синтетичного файла. Не надсилайте секретів або службових матеріалів.')}
    <div class="actions">${zip} ${ext(target,'Відкрити '+(write?agent:s.ai))}</div>
    ${install}
    <h3>${e(block(3,1).title)}</h3>${n>=7?note(e(context)):""}
    ${n>=7?'<p>'+e(unit.ai)+'</p>':''}
    <label for="request">Ваш запит до ${write?agent:s.ai}</label>
    <textarea id="request" data-field="request" rows="7" maxlength="2000" placeholder="Сформулюйте мету, обмеження й критерій перевірки.">${e(s.request??(task?task+' '+context:''))}</textarea>
    <div class="actions"><button id="copy">Копіювати запит</button><span id="copyInfo" class="tip" role="status"></span></div>
    <p class="muted">${rehearsal?'Без доступу до чату підготуйте запит і проведіть взаємоперевірку. Чернетка не зараховується.':next}</p>
    ${input('decision','За що ви відповідаєте особисто?','Назвіть одну пораду ШІ або колеги, яку прийняли чи відхилили, і причину.')}`;
 }
 const install=detail('Як додати файли до MyResearchLab?',`<ol><li>Розпакуйте ZIP. Для всієї дисципліни вистачить однієї копії. Перевірте README.md у розпакованій папці.</li>
 <li>У своєму GitHub створіть гілку labs-setup, через Add file → Upload files перетягніть лише папку labs. Не замінюйте наявні файли. Перевірте шлях labs/${id}.py.</li>
 <li>Збережіть коміт, створіть PR, після перевірки об’єднайте у своїй навчальній копії. Далі переходьте до окремої гілки заняття.</li></ol>`);
 function hint(){
   if(n===2)return detail('Потрібна підказка для першого графіка?',`<p>У новій комірці під контрольним прикладом виконайте код. Потім змініть seed, підпишіть графік і поясніть різницю між часткою та відсотками.</p>
<pre>import matplotlib.pyplot as plt
h = [19, 21]
p = [risk(1.5, steps=t, seed=2026) for t in h]
plt.bar([str(t) for t in h], p)
plt.ylim(0, 1)
plt.xlabel("Горизонт, кроків")
plt.ylabel("Частка вичерпань")
plt.show()</pre><p>Якщо risk не визначено, запустіть першу комірку ще раз. У Colab виберіть File → Download → Download .ipynb.</p>`);
   if(n===3)return detail('Як повернутися до потрібної версії?', '<p>У GitHub перейдіть до Commits, потім до потрібного запису → Browse files. Виберіть Code → Download ZIP. Розпакуйте в нову папку і запустіть L03.py з неї. Зіставте config і results. Назва гілки з часом може вказувати на іншу версію.</p>');
   if(n===4)return detail('Як перевірити пропозицію перед злиттям?', '<p>Відкрийте Files changed. Червоним показано вилучені рядки, зеленим — додані. Якщо зміни торкнулися інших файлів, попросіть виправити PR. Для запуску виберіть робочу гілку над переліком файлів, далі Code → Download ZIP.</p>');
   return '';
 }
 function work(){
   return `<p>${e(block(4).body)}</p><div class="actions">${zip} ${pack}</div>${install}
   ${detail('Перший запуск у VS Code або Colab',`<p>У VS Code відкрийте File → Open Folder для розпакованої папки. Ctrl+Shift+P → Python: Create Environment → Venv → Python 3.12 → labs/requirements.txt. У Terminal → Run Task виберіть ${id}. Для L09 додатково встановіть Streamlit за README.</p>
   <p>У ${ext('https://colab.research.google.com/','Colab')} відкрийте File → Upload notebook → labs/${id}.ipynb. Виконайте комірки Shift+Enter. Для окремих інструментів потрібне відповідне середовище. Дотримуйтеся правил закладу.</p>`)}
   <h3>Завдання у власній копії</h3><ol>${unit.steps.map(step=>'<li>'+e(step)+'</li>').join('')}</ol>${hint()}
   ${note('Якщо агент уже відкрив PR, перевірте саме його гілку. Для ручного маршруту завантажте правки в окрему гілку '+id.toLowerCase()+'-trial. Локальні файли автоматично на GitHub не потрапляють.')}
   ${input('log','Протокол вашого запуску','Середовище, змінений параметр і фактичний вивід. Позначте пропущені перевірки.')}`;
 }
 function verify(){
   const rehearsal=s.mode==='practice';
   return `<div class="example">${input('numeric',block(5).body+' ('+block(5).unit+')','Число',true)}
    <button id="check">Звірити число</button><div id="feedback" role="status"></div></div>
    ${note(e(unit.proof))}
    ${rehearsal?'<p>Репетиція. Після отримання доступу змініть режим на кроці 4 і завершіть перевірку у власній копії.</p>':
     `<h3>Запит на перевірку</h3><p>Pull requests → New pull request. Base — основна гілка особистої копії, compare — ваша гілка змін. Звірте різницю, створіть PR або відкрийте наявний. Перевірте Files changed.</p>
     ${input('pr','Посилання на ваш PR','https://github.com/ваш-логін/MyResearchLab/pull/2',true)}
     <p class="muted">Сайт перевіряє форму адреси локально. Наявність PR і самостійний запуск перевірить викладач. Для чернетки без PR виберіть «Репетиція» на кроці 4.</p>`}
    ${input('audit','Як ви незалежно перевірили результат?','Опишіть спосіб, отримане значення і розбіжності.')}`;
 }
 function finish(){
   const after=n<11?`<a class="btn" href="index.html?lesson=${n+1}">До заняття ${n+1} →</a>`:
     ext('https://github.com/RomanMykolaichuk/MathModelingIT/tree/main/capstone','Підсумковий проєкт');
   return `${note(e(unit.sample))}${input('defense',unit.defend,'Ваші припущення, межі й висновок.')}
    <p>${e(item.transfer)}</p>${input("transfer","Як застосуєте цей метод у своєму дослідженні?","Назвіть аналогію та спосіб її перевірки.")}${rubric}
    ${n===11?'<p>Для підсумкового проєкту обґрунтуйте дві інтервенції за бюджету 70, порівняйте їх з базовою моделлю та звірте оптимум на сітці. Скористайтеся окремою рубрикою capstone.</p>':''}
    <p>Завантажте звіт перед переходом. Покажіть свій PR та новий запуск викладачеві. Приватна адреса не відкриває стороннім доступ.</p><div class="actions">${after}</div>`;
 }
 const pages=[first,concept,trial,assistant,work,verify,finish];
 function message(t=''){ $('notice').textContent=t }
 function nav(){
   $('steps').innerHTML=names.map((name,j)=>`<button data-step="${j}" aria-label="${j+1}. ${name}" ${j>s.open?'disabled':''} ${j===s.step?'aria-current="step"':''}><span>0${j+1}</span>${name}</button>`).join('');
 }
 function render(){
   const i=s.step, page=course.lessons[i];
   nav();message();
   $('fill').style.width=(i+1)*100/7+'%';
   $('progress').textContent=`Етап ${i+1} із 7`;
   $('lesson').innerHTML=`<div class="row"><span class="tag">${id} · ${names[i]}</span><span class="pill">${page.minutes} хв</span></div>
      <h1 id="title" tabindex="-1">${e(page.title)}</h1>
      ${s.mode==='practice'&&i>=3?'<p class="bad">Репетиція · тільки чернетка</p>':''}${pages[i]()}`;
   $('prev').hidden=i===0;
   $('next').textContent=i===0?'Зафіксувати прогноз →':i===6?(s.mode==='practice'?'Чернетка ↓':'Звіт для захисту ↓'):'Далі →';
   if(i===3)s.request=$('request').value;
   save();
 }
 function checkNumber(){
   const field=block(5), raw=(s.numeric||'').trim().replace(',','.');
   const ok=/^[+-]?\d+(\.\d+)?$/.test(raw) && Math.abs(Number(raw)-Number(field.key))<=Number(field.tolerance);
   $('feedback').textContent=(ok?'Правильно. ':'Спробуйте ще. ')+field.feedback;
   $('feedback').className=ok?'tip':'bad';
   return ok;
 }
 function validate(){
   const enough=(k,min=12)=>(s[k]||'').trim().length>=min;
   switch(s.step){
    case 0:
     if(!enough('guess',5))return 'Коротко поясніть прогноз до першої спроби.';
     s.first=s.guess; break;
    case 1:if(s.answer!==block(1,2).key)return 'Ще раз перевірте вибір за поясненням.';break;
    case 2:
     if(s.seen.length<2)return 'Оберіть іншу умову над результатом і порівняйте обидві.';
     if(!enough('compare'))return 'Занотуйте порівняння двох умов.';break;
    case 3:
     if(!enough('request',25)||missing(s.request))return 'Доповніть запит конкретною умовою. Замініть поля у квадратних дужках.';
     if(!enough('decision'))return 'Поясніть рішення щодо поради.';break;
    case 4:if(!enough('log'))return 'Потрібен запис фактичного запуску або пояснення труднощів для чернетки.';break;
    case 5:
     if(!checkNumber())return 'Звірте контрольне число за підказкою.';
     if(s.mode!=='practice'&&(!/^https:\/\/github\.com\/[a-z\d-]+\/MyResearchLab(?:-[\w-]+)?\/pull\/[1-9]\d*\/?$/i.test(s.pr?.trim()||'')||
       /^https:\/\/github\.com\/(DrRomanMykolaichuk|RomanMykolaichuk)\/MyResearchLab\//i.test(s.pr.trim())))return 'Вкажіть власний PR у MyResearchLab або MyResearchLab-01. За відсутності PR є режим репетиції.';
     if(!enough('audit'))return 'Додайте результат незалежної перевірки.';break;
    case 6:if(!enough('defense',20))return 'Запишіть свій висновок і межі його застосовності.';
     if(!enough('transfer'))return 'Опишіть перенесення до власного дослідження.';
   }
 }
 function download(draft){
   const entries=[['Прогноз',s.first||s.guess],['Умови',s.seen.map(i=>experiment.opts[i]).join(' / ')],['Порівняння',s.compare],
    ['Сервіс та режим',s.ai+' · '+s.mode],['Запит',s.request],['Рішення щодо ШІ',s.decision],['Запуск',s.log],
    ['Контрольне число',s.numeric],['PR',s.mode==='practice'?'Репетиція':s.pr],['Перевірка',s.audit],['Висновок',s.defense],['Перенесення',s.transfer]];
   const a=document.createElement('a');
   a.download=id+(draft?'-draft.txt':'-defense.txt');
   const body=[course.title,draft?'Чернетка':'До захисту','Синтетичні дані. Самозвіт, потребує перевірки викладачем.',
    ...entries.map(([k,v])=>k+' — '+(v||'…'))].join('\n\n');
   a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   message('Перевірте завантаження '+a.download+'. Звіт збережіть до портфоліо.');
 }
 function go(i){
   s.step=i;render();$('title').focus({preventScroll:true});window.scrollTo(0,0);
 }
 try{
   const v=JSON.parse(localStorage.getItem(key));
   if(v&&Number.isInteger(v.step)&&Number.isInteger(v.open)&&v.step>=0&&v.step<=v.open&&v.open<7&&
      Array.isArray(v.seen)&&Number.isInteger(v.scenario)&&v.scenario>=0&&v.scenario<experiment.opts.length){
     s=v;$('persist').checked=true;
   }
 }catch{}
 document.title=course.title+' · MathModelingIT 2.0';
 $('name').textContent=unit.title;$('code').textContent=item.code+' · 90 хв';$('official').textContent=item.title;
 $('source').download='MathModelingIT-'+id+'.json';
 $('source').setAttribute('href','data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(course,null,2)));
 $('guide').onclick=()=>$('help').showModal();
 $('persist').onchange=save;
 $('reset').onclick=()=>{if(confirm('Стерти лише записи цього заняття на пристрої?')){s=fresh();$('persist').checked=false;go(0)}};
 $('draft').onclick=()=>download(true);
 $('prev').onclick=()=>{if(s.step)go(s.step-1)};
 $('next').onclick=()=>{
   const error=validate();
   if(error){message(error);return}
   if(s.step===6){download(s.mode==='practice');return}
   s.open=Math.max(s.open,s.step+1);go(s.step+1);
 };
 $('layout').addEventListener('input',ev=>{
   const k=ev.target.dataset.field;if(!k)return;
   if(k==='pr'&&/[@?#]|github_pat_|gh[pousr]_/i.test(ev.target.value))ev.target.value='';
   s[k]=ev.target.value;s.open=s.step;nav();message();save();
   if(k==='numeric')$('feedback').textContent='';
 });
 $('layout').addEventListener('click',async ev=>{
   const b=ev.target.closest('button');if(!b||b.disabled)return;
   const {choice,value,step}=b.dataset;
   if(step!=null&&+step<=s.open)return go(+step);
   if(choice){
     const v=choice==='scenario'?Number(value):value;
     if(s[choice]===v)return;
     if(['ai','mode'].includes(choice)){
       const previous=s.request;
       if(previous?.includes('Працюй лише у гілці')||previous?.includes('Дай пораду текстом.')){
         const base=previous.split(' Працюй лише у гілці')[0].split(' Дай пораду текстом.')[0];
         if(base!==previous)s.request=base+' '+(v==='agent'||(choice==='ai'&&s.mode==='agent')?agentContext:'Дай пораду текстом. Файли змінюю самостійно.');
       }
     }
     s[choice]=v;s.open=s.step;render();
     document.querySelector(`[data-choice="${choice}"][data-value="${value}"]`).focus();
   }
   if(b.id==='check')checkNumber();
   if(b.id==='copy'){
     const area=$('request');
     if(!area.value.trim()||missing(area.value)){message('Спочатку сформулюйте власний запит і замініть поля у дужках.');return}
     try{await navigator.clipboard.writeText(area.value);$('copyInfo').textContent='Скопійовано для вставлення у чат.'}
     catch{area.select();$('copyInfo').textContent='Натисніть Ctrl+C або ⌘C.'}
   }
 });
 render();
})();
