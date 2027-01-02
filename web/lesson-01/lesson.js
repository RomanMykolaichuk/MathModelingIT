'use strict';
const $ = id => document.getElementById(id);
const labels = ['Прогноз','Модель','GitHub','Робота з ШІ','Правка коду','Перевірка і PR','Захист'];
const storeKey = 'mmi-t1l1-v2.0-1';
const zip = window.labZip || 'MyResearchLab.zip';
const blank = () => ({research:1,step:0, reached:0, path:'real', rate:8, ai:'ChatGPT', mode:'manual'});
let state = blank(), course,lab;
const esc = s => String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function external(url,text) {
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`;
}
const archiveLink = `<a class="btn primary" download="MyResearchLab.zip" href="${zip}">Шаблон MyResearchLab ↓</a>`;
const blocks = i => course.lessons[i].blocks;
function msg(s=''){ $('notice').textContent=s; }
function memory(){
  try {
    if($('persist').checked) {
      localStorage.setItem(storeKey,JSON.stringify(state));
      $('storeNote').textContent='Збережено лише у цьому браузері. На спільному ПК очистіть після заняття.';
    } else {
      localStorage.removeItem(storeKey);
      $('storeNote').textContent='Без збереження після оновлення сторінки.';
    }
  } catch {
    $('persist').checked=false;
    $('storeNote').textContent='Сховище недоступне. Тримайте вкладку відкритою й експортуйте звіт.';
  }
}
function answer(id,title,kind='text',hint=''){
  const attr=`id="${id}" data-field="${id}" placeholder="${esc(hint)}"`;
  return `<label for="${id}">${esc(title)}</label>`+(kind==='area'?
    `<textarea ${attr} maxlength="1200">${esc(state[id])}</textarea>`:
    `<input ${attr} type="${kind}" maxlength="180" value="${esc(state[id])}">`);
}
function details(title,body){
  return `<details><summary>${title}</summary>${body}</details>`;
}
function quiz(i){
  const b=blocks(i).find(x=>x.type==='single');
  return `<div class="quiz"><strong>${esc(b.title)}</strong><p>${esc(b.body)}</p>${b.options.split('\n').map((s,j)=>
    `<button data-option="${j+1}" aria-pressed="${state['q'+i]===String(j+1)}">${esc(s)}</button>`).join('')}<div id="feedback" aria-live="polite"></div></div>`;
}
function correct(i){
  return state['q'+i]===blocks(i).find(x=>x.type==='single').key;
}
function feedback(){
  const i=state.step;
  if(!state['q'+i])return;
  const ok=correct(i);
  const retry={
    2:'Відкрийте вкладку Code. Чи видно окрему папку models поряд з README.md?',
    3:'Не передавайте пароль. Перевірте історію файлів і виберіть дію, доступну власнику копії.',
    4:'Підставте спочатку 40, потім −40 замість різниці. Маєте отримати 40 та 0 відповідно.'
  };
  $('feedback').className=ok?'tip':'bad';
  $('feedback').textContent=ok?'Так. '+blocks(i).find(x=>x.type==='single').feedback:retry[i];
}
const drawing=`<svg class="tank" viewBox="0 0 320 285" role="img" aria-label="Схема резервуара з початковим запасом 120 л та витратою 8 л за годину">
 <defs><pattern id="net" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#2a435b"/></pattern>
 <linearGradient id="water" x2="0" y2="1"><stop stop-color="#8ec8ff"/><stop offset="1" stop-color="#4094e6"/></linearGradient></defs>
 <rect width="320" height="285" fill="url(#net)"/>
 <g fill="#d6f8f2" font-family="monospace" font-size="12"><text x="22" y="30">S₀  /  РЕЗЕРВУАР</text><text x="236" y="30">t = 0</text></g>
 <path d="M202 203H270V226" stroke="#b5e1db" stroke-width="12" fill="none"/>
 <path d="M65 75V207C65 239 205 239 205 207V75" fill="#14283e" stroke="#9fcdf7" stroke-width="2"/>
 <path d="M71 103V204C71 230 199 230 199 204V103" fill="url(#water)"/>
 <ellipse cx="135" cy="103" rx="64" ry="17" fill="#bcdfff"/>
 <ellipse cx="135" cy="75" rx="70" ry="19" fill="none" stroke="#9fcdf7" stroke-width="2"/>
 <path d="M47 104H60M51 129H60M47 154H60M51 179H60M47 204H60" stroke="#dbfff7" stroke-width="2"/>
 <text x="135" y="169" text-anchor="middle" font-size="29" fill="#08121f" font-weight="700">120 л</text>
 <path d="M270 232q-13 17 0 18q13-1 0-18" fill="#70b7ff"/>
 <text x="226" y="188" fill="#f2c94c" font-size="17" font-weight="600">8 л/год</text>
 <text x="24" y="264" fill="#d5f5ef" font-size="13">Без поповнення</text></svg>`;
function intro(){
  return `<div class="split"><div><p class="lead">${esc(blocks(0)[0].body)}</p>
    ${state.prediction!=null?`<p class="note">Ваш перший прогноз · ${esc(state.prediction)} л</p>`:
    answer('guess','Мій прогноз, л','number','Введіть число')}</div>${drawing}</div>
    <div class="note"><b>Що ви покажете наприкінці</b><p>Власну правку Python у GitHub, два запуски й пояснення, коли моделі можна довіряти. Сьогодні ви перевіряєте один рядок, запропонований ШІ.</p></div>
    <p class="muted">Для першої роботи з GitHub · Синтетичні дані · Комп’ютер, GitHub і один чат на вибір. Запуск у Colab або локально. Прогноз не оцінюється.</p>
    ${details('Що потрібно для захисту?',rubric)}`;
}
const rubric=`<p>За кожну дію — до двох балів. 2 — самостійно з поясненням, 1 — з допомогою, 0 — немає підтвердження.</p>
<ol><li>Показати власну гілку та PR.</li><li>Пояснити виправлення і рішення щодо поради ШІ.</li><li>Показати реальний запуск до та після зміни.</li><li>Перерахувати новий випадок і звірити з Python.</li><li>Назвати межу моделі та власну аналогію.</li></ol><p>Потрібно 7/10 та щонайменше один бал за кожну з перших чотирьох дій. Оцінює викладач.</p>`;
function model(){
  const [a,b,,c]=blocks(1);
  lab.addTrial(120,state.rate,20);
  return `<div class="note"><b>Ваш прогноз · ${esc(state.prediction)} л</b><p>${esc(blocks(0)[0].feedback)}</p></div>
   <p>${esc(a.body)}</p><p>${esc(b.body)}</p>
   <div class="example"><div class="row"><b>Витрата, л/год</b><div class="actions">${[8,5,0].map(v=>`<button data-rate="${v}">${v}</button>`).join('')}</div></div>
   <div id="chart"></div><div id="readout" aria-live="polite"></div></div>
   ${lab.water()}
   ${answer('time',c.body,'number')}`;
}
function chart(){
  const v=state.rate, engine=window.MathModelingLab, stock=t=>engine.resourceValue(t,120,v);
  const time=engine.depletionTime(120,v);
  let svg='<svg viewBox="0 0 520 206" role="img" aria-label="Залишок у літрах за 30 годин"><g font-size="14" fill="#edf4fb">';
  for(const h of [0,40,80,120])svg+=`<path d="M46 ${166-h}h450" stroke="#425f79"/><text x="6" y="${171-h}">${h}</text>`;
  for(const t of [0,5,10,15,20,25,30])svg+=`<text x="${46+15*t}" y="188" text-anchor="middle">${t}</text>`;
  $('chart').innerHTML=svg+`<text x="6" y="22">л</text><text x="467" y="22">год</text></g>
   <path d="M346 34V166" stroke="#ffbd6a" stroke-dasharray="4 4"/>
   <polyline points="${Array.from({length:31},(_,i)=>[46+i*15,166-stock(i)].join(',')).join(' ')}" fill="none" stroke="#70b7ff" stroke-width="4"/>
   <circle cx="346" cy="${166-stock(20)}" r="6" fill="#f2c94c"/></svg>`;
  $('readout').textContent=`За 20 год залишиться ${stock(20)} л. ${v?'Спорожнення через '+time+' год.':'Без витрати запас сталий. Ділити на нуль не можна.'}`;
  document.querySelectorAll('[data-rate]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.rate===v)));
}
function github(){
  const [a,b]=blocks(2);
  return `<p>${esc(a.body)}</p>
  <div class="actions">${archiveLink} ${external('https://github.com/new','Новий репозиторій')}</div>
  <div class="note"><strong>Ще немає доступу до GitHub?</strong><p>Для репетиції завантажте ZIP. Працюйте з локальним файлом, передавайте його текст у чат. Збережеться лише чернетка без оцінки. Після отримання доступу поверніться на цей крок.</p>
  <div class="actions">${choice('path','real','Власний GitHub')}${choice('path','practice','Репетиція без GitHub')}</div></div>
  <p>Уже маєте особистий навчальний репозиторій? Збережіть його назву. Додайте відсутні файли шаблону через окремий PR. Не перезаписуйте наявні роботи.</p>
  <p>Надішліть викладачеві у WhatsApp одне посилання на репозиторій. Для приватної копії надайте йому доступ через GitHub. Не передавайте паролі чи токени.</p>
  <h3>Які файли перетягнути?</h3><p>У Windows натисніть правою кнопкою на ZIP → «Видобути все». Відкрийте папку, де разом видно README.md, models, tests. Виділіть її вміст (Ctrl+A) і перетягніть у GitHub.</p>
  <p>Звірте наявність <code>checks/</code> і <code>.github/workflows/submission.yml</code>. Якщо приховану папку пропущено, скористайтеся інструкцією в README. Без Actions доступна перевірка Markdown у панелі викладача.</p>
  <p>${esc(b.body)}</p>
  ${details('У мене вже є README або папка всередині папки','<p>За наявності README відкрийте Add file → Upload files. Якщо помилково вклали весь проєкт у підпапку або назва зайнята, створіть порожню приватну копію MyResearchLab-01 й перенесіть лише вміст. Старі файли видаляти не потрібно.</p>')}
  ${state.path==='practice'?'<p>У репетиції відкрийте README.md локально у текстовому редакторі. Знайдіть перший абзац. На GitHub нічого завантажувати не потрібно.</p>':answer('repo','Адреса з вкладки Code вашої копії','text','https://github.com/ваш-логін/MyResearchLab')}
  ${answer('marker','Маркер версії з першого абзацу README.md','text','Скопіюйте код із README')}
  <p class="muted">Перевіряємо формат і маркер локально. Сайт не підключається до вашого GitHub.</p>${quiz(2)}`;
}
function repo(){
  const link=MMIPath.github('https://github.com/'+(state.repo||'').trim().replace(/^https:\/\/github\.com\//i,''));
  return link && !link.pr ? link.repo : '';
}
function choice(key,id,name){
  return `<button data-choice="${key}" data-value="${id}" aria-pressed="${state[key]===id}">${name}</button>`;
}
function promptBox(id,title,body){
  return `<label for="${id}">${title}</label><textarea class="prompt" id="${id}" readonly rows="5">${esc(body)}</textarea>
  <button data-copy="${id}">Копіювати запит</button> <span class="tip" role="status" id="${id}-info"></span>`;
}
function assistant(){
  const gpt=state.ai==='ChatGPT', name=gpt?'Codex':'Claude Code';
  const intro=gpt?'У ChatGPT відкрийте Settings → Plugins → GitHub. Виберіть GitHub та Connect, якщо потрібна авторизація. Підключіть лише свою навчальну копію. У чаті виберіть GitHub, якщо потрібно.':'У новому чаті Claude натисніть + → Add from GitHub. Виберіть README.md і models/resource.py своєї копії. Після змін додайте свіжі файли або натисніть Sync у проєкті.';
  const link=gpt?'https://chatgpt.com/':'https://claude.ai/new';
  const check=`Прочитай README.md і models/resource.py з ${repo()||'тексту, який я додаю вручну'}. ${gpt?'Назви маркер версії та точний рядок return у remaining.':'Покажи маркер з README й процитуй рядок return у remaining за наданими файлами.'} Якщо їх не видно, скажи про це. Не редагуй файли.`;
  return `<div class="actions">${choice('ai','ChatGPT','ChatGPT')}${choice('ai','Claude','Claude')}${external(link,'Відкрити '+state.ai)}</div>
   <h3>Як працюватимете?</h3><div class="actions">${choice('mode','manual','Я редагую самостійно')}${state.path==='practice'?'':choice('mode','agent','Маю '+name)}</div>
   <div class="note">${intro} <b>Немає інтеграції?</b> Вставте в чат текст навчальних README.md і models/resource.py. Оберіть ручну правку. Не надсилайте ключі, персональні чи службові дані.</div>
   ${promptBox('access','1. Звірте маркер і код із GitHub',check)}
   <p>Переконайтеся, що ШІ бачить початкову версію файлу. Якщо доступу немає, укажіть, що додаєте обидва тексти вручну.</p>
   ${lab.prompt()}
   ${lab.challenge('verifyAI')}
   ${answer('advice','Яку пораду ви приймаєте або відхиляєте й чому?','area','Поясніть своїми словами. Не вставляйте весь чат.')}
   `;
}
function edit(){
  const gpt=state.ai==='ChatGPT', agent=gpt?'Codex':'Claude Code';
  const remote=`<h3>Доручення для ${external(gpt?'https://chatgpt.com/codex':'https://claude.ai/code',agent)}</h3>
    <p>Виберіть свою копію у ${agent}. Якщо в робочому просторі дозволено лише читання, перейдіть до ручної правки.</p>
    ${promptBox('fix','Після перевірки поради',`Репозиторій ${repo()}. Прочитай ${gpt?'AGENTS.md':'CLAUDE.md та AGENTS.md'}. Погоджую правку тільки рядка return у remaining у models/resource.py. Виправ фізичний запас в окремій гілці від основної. Збережи тести. Запусти python models/resource.py та python -m unittest discover -s tests -p checks.py -v. Покажи фактичний журнал і пропуски. Створи PR, якщо можеш, і дай посилання. Не зливай. Без запису дай правку текстом.`)}
    <p>Відкрийте гілку з результатом у GitHub. Якщо доступна кнопка Create PR, скористайтесь нею. Якщо є тільки текст, внесіть правку самостійно.</p>`;
  const manual=`<p>${esc(blocks(4)[2].body)}</p>
    <p>Виділіть тільки рядок <code>return s0 - rate * hours</code>. Залиште чотири пробіли перед return. На екрані підтвердження перевірте назву гілки. Запис у lesson-01 зберігає основну версію без змін.</p>`;
  return `<div class="actions">${state.path==='practice'?'Локальна копія':external('https://github.com/'+repo(),'Моя копія')} ${external('https://colab.research.google.com/','Colab')}</div>
   <h3>Спершу запустіть чернетку</h3><p>${esc(blocks(4)[0].body)}</p>
   ${details('Як запустити Python без термінала?',runHelp)}
   ${answer('before','Яке число стоїть після «маємо» в рядку STOP?','number')}
   ${lab.challenge('debugLab')}
   <h3>Збережіть зміну</h3>
   <div class="actions">${choice('mode','manual','Вручну')}${state.path==='practice'?'':choice('mode','agent',agent)}</div>
   ${state.path==='practice'?'<p>Внесіть правку в копію файла або нову комірку. Збережіть чотири пробіли перед return. Поверніться до GitHub після репетиції.</p>':state.mode==='agent'?remote+details('Ручний шлях, якщо агент не зробив запис',manual):manual}
   ${details('Що робити, якщо я випадково змінив main?','<p>Не видаляйте репозиторій і не переписуйте історію. Створіть нову приватну копію MyResearchLab-01 із ZIP. Поверніться до кроку GitHub та оновіть адресу. Цього разу спершу перейдіть у lesson-01.</p>')}`;
}
const runHelp=`<ol>
 <li>У GitHub перевірте потрібну гілку у вкладці Code. Відкрийте models → resource.py. Угорі праворуч виберіть Copy raw file. Не копіюйте номери рядків.</li>
 <li>Якщо дозволена хмарна робота, увійдіть у Google Colab. Виберіть File → New notebook. Вставте весь код у порожню комірку коду. Натисніть Shift+Enter. Дочекайтеся виводу під коміркою. Працюйте лише з перевіреним навчальним кодом.</li>
 <li>Альтернатива з установленими Python 3 та розширенням Python у VS Code — у GitHub виберіть Download raw file. Відкрийте збережений .py у VS Code, оберіть інтерпретатор Python 3, натисніть ▷ Run Python File. Перший запуск навмисно завершується з кодом 1 після STOP.</li>
 </ol><p>Якщо запуск недоступний, перевірте приклад у парі й запишіть, хто запускав код. Не видавайте розрахунок у браузері за запуск Python.</p>`;
function verify(){
  return `<div class="actions">${state.path==='practice'?'Процедура для подальшої роботи':external('https://github.com/'+repo()+'/pulls','Pull requests')} ${external('https://colab.research.google.com/','Colab')}</div>
   <h3>Тепер запустіть свою версію</h3><p>${esc(blocks(5)[0].body)}</p>
   ${details('Як запустити оновлений файл?',runHelp)}
   ${answer('log','Середовище й фактичний останній рядок запуску','text','Вкажіть середовище й скопіюйте рядок журналу')}
   ${answer('test',blocks(5)[1].body,'number')}
   ${lab.challenge('workflowLab')}
   <h3>Що саме змінилося?</h3><p>${esc(blocks(5)[2].body)}</p>
   ${details('Не бачу різниці або знову отримую STOP','<p>Перевірте, чи вибрано власну копію та різні гілки. У Code перемкніться з основної на робочу гілку й перевірте, чи там новий return. Після Commit changes повторно скопіюйте весь оновлений файл. У Colab запустіть нову комірку. Якщо агент уже відкрив PR, використайте його номер і гілку.</p>')}
   ${state.path==='practice'?'<p>У репетиції пропустіть створення PR. Для захисту оберіть «Власний GitHub» на третьому кроці та пройдіть практичну частину.</p>':answer('pr','Посилання на відкритий PR у своїй копії','text','https://github.com/'+repo()+'/pull/1')}
   <p class="muted">Це перевірка формату посилання. Зміни у GitHub і журнал перевірить викладач під час демонстрації.</p>`;
}
function defense(){
  return `<div class="note"><b>Синтетичні дані · ${esc(state.ai)}</b><p>Початковий прогноз ${esc(state.prediction)} л. У чернетці ${esc(state.before)} л, після правки 0 л. Додатковий розрахунок ${esc(state.test)} л.</p></div>
   <p>${esc(blocks(6)[0].body)}</p>
   ${answer('limit','Що обмежує модель і як врахувати поповнення?','area')}
   ${answer('transfer','Ваша аналогія, параметр, спосіб перевірки','area')}
   ${details('Критерії захисту · 10 балів',rubric)}
   ${lab.portfolio()}
   <p>Завантажте звіт і відкрийте його в текстовому редакторі. Покажіть викладачеві журнал та Files changed у своїй гілці. Приватне посилання не дає права перегляду. Не відкривайте публічний доступ.</p>
   <p class="muted">${esc(blocks(6)[0].feedback)}</p>
   ${window.lessonData && !window.courseBundle ? '' : '<a class="btn" href="../labs/index.html?lesson=2">До заняття 2 →</a>'}`;
}
const pages=[intro,model,github,assistant,edit,verify,defense];
function render(){
  const i=state.step, page=course.lessons[i];
  msg();
  $('steps').innerHTML=labels.map((name,j)=>`<button data-step="${j}" ${j>state.reached?'disabled':''} ${i===j?'aria-current="step"':''}><span>${String(j+1).padStart(2,'0')}</span>${name}</button>`).join('');
  $('progress').textContent=`Етап ${i+1} із 7`;
  $('fill').style.width=(i+1)*100/7+'%';
  $('lesson').innerHTML=`<div class="row"><span class="tag">${labels[i]} · 0${i+1}</span><span class="pill">${page.minutes} хв</span></div>
    <h1 tabindex="-1" id="title">${esc(page.title)}</h1>${lab.adaptive()}${pages[i]()}`;
  if(state.path==='practice'&&i>=2){
    $('lesson').insertAdjacentHTML('afterbegin','<p class="bad">Репетиція без GitHub · лише чернетка. Інструкції щодо GitHub можна прочитати та виконати пізніше.</p>');
  }
  if(i===1)chart();
  if(i===2)feedback();
  $('controls').hidden=false;
  $('prev').hidden=!i;
  $('next').textContent=i===6?(state.path==='practice'?'Зберегти чернетку ↓':'Протокол Markdown ↓'):i===0?'Перевірити прогноз →':'Далі →';
  memory();
}
function check(){
  const has=(key,n)=>String(state[key]||'').trim().length>=n;
  const number=(key,n)=>has(key,1) && Number(state[key])===n;
  switch(state.step){
    case 0:
      if(state.prediction==null){
        if(!has('guess',1)||!Number.isFinite(Number(state.guess)))return 'Введіть числовий прогноз, навіть якщо вагаєтеся. Нуль також можливий.';
        state.prediction=state.guess;
      }
      break;
    case 1:
      if(!lab.planned())return 'Перевірте на графіку всі три витрати — 8, 5 та 0 л/год.';
      if(!number('time',24))return 'Шукаємо час у годинах. Поділіть початковий запас на витрату 5 л/год. Перевірте точку перетину з віссю часу.';
      break;
    case 2:
      if(state.path!=='practice'&&!repo())return 'Скопіюйте адресу своєї копії з вкладки Code. Назва власної лабораторії може бути довільною. Не вставляйте адресу викладача, файла чи токен.';
      if(state.marker?.trim()!=='MRL-L1-120')return 'Відкрийте README.md саме зі стартової копії. Скопіюйте код після слів «Маркер версії», без крапки.';
      if(!correct(2))return 'Перевірте, чи видно розпаковані папки, і дайте відповідь на запитання.';
      break;
    case 3:
      if(!has('advice',15))return 'Запишіть коротке пояснення власного рішення щодо поради ШІ (від 15 символів).';
      if(lab.promptIssue())return lab.promptIssue();
      return lab.problem('verifyAI');
    case 4:
      if(!number('before',-40))return 'Потрібна фактична різниця до виправлення. Запустіть початковий файл з основної гілки й перевірте знак числа після «маємо».';
      return lab.problem('debugLab');
    case 5:{
      if(lab.problem('workflowLab'))return lab.problem('workflowLab');
      if(!/\bOK\s*6\/6\b/i.test(state.log||'')||!has('log',8))return 'Зазначте середовище й рядок OK 6/6 із нового запуску. Якщо бачите STOP, перевірте гілку та файл.';
      if(!number('test',48))return 'Зі 120 л відніміть витрату за 12 годин при 6 л/год. Перевірте результат викликом функції.';
      if(state.path==='practice')break;
      const prefix='https://github.com/'+repo().toLowerCase()+'/pull/';
      const link=state.pr?.trim().toLowerCase()||'';
      if(!link.startsWith(prefix)||!/^[1-9]\d*\/?$/.test(link.slice(prefix.length)))return 'Відкрийте вкладку Conversation у PR саме вашої копії. Адреса має закінчуватися на /pull/номер.';
      break;
    }
    case 6:
      if(!has('limit',15)||!has('transfer',15))return 'Розкрийте обидві відповіді (від 15 символів кожна). Аргументацію перевірить викладач.';
  }
}
function report(draft){
  const rows=[['Сервіс',state.ai],['Правка',state.mode==='agent'?'Через агента':'Вручну'],['Мій прогноз, л',state.prediction],
   ['Час спорожнення при 5 л/год, год',state.time],['Моє рішення щодо ШІ',state.advice],
   ['Вихідна програма, л',state.before],['Журнал після зміни',state.log],['Контроль 120 − 6 × 12, л',state.test],
   ['PR',state.path==='practice'?'Репетиція':state.pr],['Мій текст завдання',state.request],['Моя перевірка запиту',state.probe],['Межі',state.limit],['Перенесення',state.transfer]];
  lab.report(draft,rows);
  msg(draft?'Збережіть чернетку окремо. Вона не є підтвердженням виконання.':'Звіт підготовлено до захисту. Перевірте завантаження. Оцінку виставляє викладач.');
}
function go(i){
  state.step=i;render();$('title').focus({preventScroll:true});window.scrollTo(0,0);
}
function boot(data){
  course=data;
  lab=globalThis.researchUI(1,course,()=>state,memory,msg);
  try{
    const saved=JSON.parse(localStorage.getItem(storeKey));
    if(saved&&Number.isInteger(saved.step)&&Number.isInteger(saved.reached)&&saved.step>=0&&saved.step<=saved.reached&&saved.reached<7&&[0,5,8].includes(saved.rate)){
      state=saved;$('persist').checked=true;
      if(!state.research || (state.reached>1 && !state.route)){
        state.research=1;state.step=state.reached=Math.min(state.step,1);state.upgraded=true;
      }
    }
  }catch{}
  if(window.lessonData && !window.courseBundle){
    $('home').href='https://github.com/RomanMykolaichuk/MathModelingIT';
    $('home').target='_blank';$('home').rel='noopener';
    $('source').href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(data,null,2));
  }
  $('rescue').href=zip;
  $('persist').onchange=memory;
  $('guide').onclick=()=>$('help').showModal();
  $('reset').onclick=()=>{if(confirm('Стерти локальні відповіді цього заняття? Файли GitHub залишаться.')){
    state=blank();$('persist').checked=false;go(0);
  }};
  $('prev').onclick=()=>{if(state.step)go(state.step-1)};
  $('next').onclick=()=>{
    if(lab.pending()){msg('Завершіть адаптивну пробу на початку етапу.');return}
    const issue=check();
    if(state.step===5 && state.test?.trim() && Number(state.test)!==48)lab.support();
    if(issue){msg(issue);return}
    if(state.step===6){report(state.path==='practice');return}
    state.reached=Math.max(state.reached,state.step+1);
    go(state.step+1);
  };
  $('layout').addEventListener('input',e=>{
    const key=e.target.dataset.field;
    if(!key)return;
    if((key==='repo'||key==='pr') && /[@?#]|github_pat_|gh[pousr]_/i.test(e.target.value)){
      e.target.value='';msg('Потрібна чиста адреса без параметрів та облікових даних.');
    }
    if(state[key]!==e.target.value){
      state[key]=e.target.value;
      if(key==='repo')Object.assign(state,{advice:'',log:'',pr:'',before:'',test:''});
      state.reached=state.step;
      document.querySelectorAll('[data-step]').forEach(b=>b.disabled=+b.dataset.step>state.step);
    }
    msg();memory();
  });
  $('layout').addEventListener('click',async e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    const d=b.dataset;
    if(d.step!=null&&+d.step<=state.reached)go(+d.step);
    if(d.rate){state.rate=+d.rate;lab.addTrial(120,state.rate,20);chart();lab.updateSeries();memory()}
    if(d.option){
      state['q'+state.step]=d.option;
      state.reached=state.step;
      document.querySelectorAll('[data-step]').forEach(el=>el.disabled=+el.dataset.step>state.step);
      document.querySelectorAll('[data-option]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
      feedback();msg();memory();
    }
    if(d.choice&&state[d.choice]!==d.value){
      state[d.choice]=d.value;state.prepared='';
      if(d.choice==='ai'||d.choice==='mode')Object.assign(state,{advice:'',log:'',before:'',pr:''});
      if(d.choice==='path')Object.assign(state,{repo:'',mode:'manual',pr:'',marker:'',log:'',before:'',advice:'',q2:'',q3:'',q4:''});
      state.reached=state.step;render();
      document.querySelector('[data-value="'+d.value+'"]').focus();
    }
    if(d.copy){
      const field=$(d.copy),info=$(d.copy+'-info');
      try{await navigator.clipboard.writeText(field.value);info.textContent='Скопійовано. Вставте запит у чат.'}
      catch{field.focus();field.select();info.textContent='Виділено. Натисніть Ctrl+C або ⌘C.'}
    }
    if(d.draft)report(true);
  });
  render();
  if(state.upgraded){msg('Ваші записи збережено. Пройдіть діагностику на етапі 2 і звірте попередні відповіді.');delete state.upgraded;memory()}
}
(window.lessonData?Promise.resolve(window.lessonData):fetch('course.json').then(r=>r.json())).then(boot).catch(()=>{
  $('lesson').textContent='Не вдалося завантажити заняття. Відкрийте версію із сайту або автономний файл MathModelingIT-L1.html. Для локального сайту використайте HTTP-сервер.';
});
