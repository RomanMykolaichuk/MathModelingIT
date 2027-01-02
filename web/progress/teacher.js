'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const {label,check,messages}=MMIReview, table=MMIReview.cases();
  const book=new Map();
  const key=r=>r.learner+'/'+r.lesson;
  let selected='',demo=false,dirty=false;
  const rubric=[
    ['Власна гілка та PR','Пояснення правки й поради ШІ','Запуск до і після зміни','Незалежний перерахунок','Межа та аналогія'],
    ['Прогноз і припущення','Власна зміна та PR','Запуск і незалежна перевірка','Рішення щодо поради ШІ','Нова умова й перенесення']
  ];
  const total=scores=>scores.reduce((a,b)=>a+b,0);
  const passed=scores=>total(scores)>=7 && scores.slice(0,4).every(x=>x>0);
  const types={progress:'У роботі',retry:'Потрібна допомога',ready:'До захисту',pass:'Зараховано'};
  function status(r){
    if(r.scores)return passed(r.scores)?'pass':'retry';
    if(r.errors.length || r.route==='retry')return 'retry';
    return r.kind==='progress'?'progress':'ready';
  }
  function validate(raw,fallback,fromBook){
    const {schema,kind,lesson,step,route,attempts,practice}=raw;
    const learner=raw.learner||fallback;
    if(!learner)throw Error('Задайте код для файлів без коду.');
    const errors=raw.errors??[], model=raw.model??'skipped',sha=raw.sha??'';
    const scores=fromBook?raw.scores:null;
    const integer=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
    // Copy only strictly typed fields. Never insert arbitrary strings or imported HTML.
    if(schema!=='mmi/2.1'||!['progress','report','check'].includes(kind)||
      typeof learner!=='string'|| !MMIPath.code(learner) ||
      !integer(lesson,1,11)||!integer(step,1,7)||!integer(attempts,0,99999)||
      typeof route!=='string'||!Object.hasOwn(MMIPath.labels,route)||typeof practice!=='boolean'||
      !Array.isArray(errors)||errors.some(k=>typeof k!=='string'||!Object.hasOwn(messages,k))||
      (kind!=='progress'&&!Array.isArray(raw.errors))||
      (kind!=='progress'&&!errors.length&&(practice||step!==7||['start','retry'].includes(route)||!attempts))||
      !['pass','fail','skipped'].includes(model)||(model!=='skipped'&&kind!=='check')||
      ((model==='fail')!==errors.includes('model'))||
      typeof sha!=='string'||(sha!==''&&!/^[a-f0-9]{40}$/.test(sha))||
      (scores!=null&&(!Array.isArray(scores)||scores.length!==5||scores.some(s=>!integer(s,0,2))||
        kind==='progress'||practice||errors.length)))throw Error('Невірний формат або несумісна версія.');
    return {schema,kind,learner,lesson,step,route,attempts,practice,errors,model,sha,scores:scores??null};
  }
  function render(){
    const rows=[...book.values()], people=[...new Set(rows.map(r=>r.learner))].sort();
    const count=t=>rows.filter(r=>status(r)===t).length;
    $('metrics').innerHTML=[['Учасники',people.length],['До захисту',count('ready')],['Потрібна допомога',count('retry')],['Зараховано',count('pass')]]
      .map(([k,v])=>'<article>'+k+'<b>'+v+'</b></article>').join('');
    const lessonIds=Array.from({length:11},(_,i)=>i+1);
    const visible=people.filter(id=>id.includes($('search').value.trim().toUpperCase())&&
      (!$('filter').value||rows.some(r=>r.learner===id && status(r)===$('filter').value)));
    const cells=visible.map(id=>{
      const records=lessonIds.map(n=>book.get(id+'/'+n));
      return '<tr><th scope="row">'+id+'</th>'+records.map(r=>{
        if(!r)return '<td>—</td>';
        const st=status(r);
        const symbol=r.scores?(passed(r.scores)?'✓ ':'! ')+total(r.scores):
          st==='retry'?'!':st==='progress'?r.step+'/7':r.model==='pass'?'П':'М';
        return '<td><button class="'+st+'" data-key="'+key(r)+'" '+(selected===key(r)?'aria-current="true"':'')+
          ' aria-label="'+id+' '+label(r.lesson)+' · '+types[st]+'">'+symbol+'</button></td>';
      }).join('')+'<td>'+records.filter(r=>r&&status(r)==='pass').length+'/11</td></tr>';
    }).join('');
    $('matrix').innerHTML='<thead><tr><th>Код</th>'+lessonIds.map(n=>'<th>'+label(n)+'</th>').join('')+
      '<th>Заліки</th></tr></thead><tbody>'+(cells||'<tr><td colspan="13">'+
       (rows.length?'Немає збігів':'Імпортуйте роботу або відкрийте демо')+'</td></tr>')+'</tbody>';
    $('backup').disabled=$('csv').disabled=!rows.length||demo;
    $('files').disabled=demo;
    $('demo').textContent=demo?'Завершити демо':'Демо на синтетичних даних';
    if(!visible.includes(book.get(selected)?.learner))selected='';
    detail();
  }
  function detail(){
    const r=book.get(selected);
    if(!r){$('detail').replaceChildren();return}
    const source={progress:'Самозвіт',report:'Markdown',check:'Файл перевірки'}[r.kind];
    const scores=r.scores;
    const canGrade=r.kind!=='progress'&&!r.practice&&!r.errors.length;
    const title=MathModelingCatalog[r.lesson-1];
    $('detail').innerHTML='<div class="row"><span class="tag">'+r.learner+' · '+label(r.lesson)+' · '+types[status(r)]+'</span>'+
      '<a href="../'+title.workshop+'" target="_blank" rel="noopener">Відкрити заняття ↗</a></div><h2>'+title.title+'</h2>'+
      '<p>'+source+' · Етап '+r.step+'/7 · '+MMIPath.labels[r.route]+' · Спроб у діагностиці та додаткових вправах — '+r.attempts+
      (r.practice?' · Репетиція':'')+'</p><p>Python · '+({pass:'перевірки пройдено',fail:'є помилка',skipped:'не перевірено'})[r.model]+
      (r.sha?' · SHA <code>'+r.sha+'</code>':'')+'</p>'+
      r.errors.map(k=>'<p class="bad">'+messages[k]+'</p>').join('')+
      (r.route==='retry'||r.route==='guided'?'<p>Розберіть із учасником контрольний приклад. '+MMIPath.bank[r.lesson][2]+'</p>':'')+
      (canGrade?'<h3>Усний захист</h3><p>Звірте PR і попросіть показати новий запуск. 0 — немає доказів, 1 — із допомогою, 2 — самостійно. Потрібно від 7 балів і щонайменше 1 за кожну з перших чотирьох дій.</p>'+
        rubric[+(r.lesson!==1)].map((v,i)=>'<label>'+v+'<select id="score'+i+'"><option value="">—</option>'+
          [0,1,2].map(k=>'<option '+(scores?.[i]===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label>').join('')+
        '<div class="actions"><button class="primary" id="grade">Записати оцінку</button><span role="status" id="grade-note">'+(scores?total(scores)+'/10 · '+types[status(r)]:'')+'</span></div>':
        '<p class="muted">Для захисту потрібен фінальний протокол без технічних помилок.</p>')+
      '<div class="actions"><button id="remove">Вилучити запис</button></div>';
    if(canGrade)$('grade').onclick=()=>{
      const values=Array.from({length:5},(_,i)=>$('score'+i).value);
      if(values.includes('')){$('grade-note').textContent='Оцініть усі п’ять дій.';return}
      r.scores=values.map(Number);dirty=true;render();
    };
    $('remove').onclick=()=>{
      if(confirm('Вилучити цей запис разом з оцінкою?')){
        book.delete(selected);dirty=true;render();
      }
    };
  }
  $('matrix').onclick=ev=>{
    const id=ev.target.closest('button')?.dataset.key;
    if(book.has(id)){selected=id;render();$('detail').focus()}
  };
  $('search').oninput=$('filter').onchange=render;
  function reset(){
    if(book.size&&!demo&&!confirm('Очистити журнал вкладки разом з оцінками?'))return false;
    book.clear();demo=dirty=false;selected='';
    $('filter').value=$('search').value=$('fallback').value=$('notice').textContent='';
    render();return true;
  }
  $('clear').onclick=reset;
  $('demo').onclick=()=>{
    if(demo){reset();return}
    if(book.size){$('notice').textContent='Перед демо збережіть журнал і очистіть вкладку.';return}
    demo=true;
    for(let i=0;i<4;i++)for(let n=1;n<=5-i;n++){
      const complete=n<5-i;
      const r=validate({schema:'mmi/2.1',kind:complete?'check':'progress',learner:'DEMO0'+(i+1),
        lesson:n,step:complete?7:2+i,route:i===2?'guided':i===1&&!complete?'retry':'direct',
        attempts:i===2?2:1,practice:false,model:complete?'pass':'skipped',errors:[],
        scores:n<3-i?[2,2,1,2,1]:null},'',true);
      book.set(key(r),r);
    }
    selected='DEMO01/3';$('notice').textContent='Синтетичне демо. Експорт і додавання реальних даних вимкнено.';render();
  };
  $('files').onchange=async()=>{
    const files=[...$('files').files];$('files').value='';
    if(!files.length||demo)return;
    const fallback=$('fallback').value.trim().toUpperCase();
    const errors=[];let added=0,skipped=0;
    $('files').disabled=$('demo').disabled=$('clear').disabled=true;
    for(const file of files){
      try{
        if(file.size>2000000)throw Error('Ліміт одного файла — 2 МБ.');
        const text=await file.text();
        const value=/\.md$/i.test(file.name)?check(text,table):JSON.parse(text);
        const fromBook=value?.schema==='mmi/book/2.1';
        if(fromBook&&!confirm('Цей файл містить журнал з оцінками. Відновлюйте тільки власну копію. Продовжити?')){
          skipped++;continue;
        }
        const group=fromBook?value.rows:Array.isArray(value)?value:[value];
        if(!Array.isArray(group)||!group.length||group.length>5000)throw Error('Перевірте розмір групи.');
        const records=group.map(raw=>validate(raw,fallback,fromBook));
        for(const row of records){
          const k=key(row),old=book.get(k);
          if(old){
            if(JSON.stringify(row)===JSON.stringify(old) ||
               (row.kind==='progress'&&old.kind!=='progress')||
               !confirm(k+' уже є. Замінити запис разом із попередньою оцінкою?')){skipped++;continue}
          }
          book.set(k,row);selected=k;added++;
        }
      }catch(e){errors.push(file.name+' — '+(e instanceof SyntaxError?'Помилка JSON':e.message))}
    }
    if(added)dirty=true;
    $('notice').textContent='Додано '+added+' · Пропущено '+skipped+' · Помилок '+errors.length+'. '+errors.slice(0,4).join(' ');
    $('demo').disabled=$('clear').disabled=false;render();
  };
  function download(filename,data,type){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([data],{type}));a.download=filename;
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  $('backup').onclick=()=>{
    download('mmi-book.json',JSON.stringify({schema:'mmi/book/2.1',rows:[...book.values()]}),'application/json');
    dirty=false;
  };
  $('csv').onclick=()=>{
    const rows=[['Код','Заняття','Етап','Маршрут','Спроби','Репетиція','Джерело','Python','SHA','Помилки','Стан','К1','К2','К3','К4','К5','Бали']];
    for(const r of book.values())rows.push([r.learner,label(r.lesson),r.step,MMIPath.labels[r.route],r.attempts,
      r.practice?'так':'ні',r.kind,r.model,r.sha,r.errors.join(' '),types[status(r)],...(r.scores||['','','','','']),r.scores?total(r.scores):'']);
    download('mmi-group.csv','\uFEFF'+rows.map(row=>row.join(';')).join('\r\n'),'text/csv;charset=utf-8');
  };
  window.addEventListener('beforeunload',event=>{
    if(dirty&&!demo&&book.size){event.preventDefault();event.returnValue=true}
  });
  render();
})();
