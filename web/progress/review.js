'use strict';
// Read only the exact Markdown dialect exported by the player. Never render participant text.
globalThis.MMIReview = (() => {
  const label = n => 'L'+String(n).padStart(2,'0');
  const messages = {
    draft:'Потрібен фінальний протокол із кроку 7. Чернетка або репетиція не підходить.',
    format:'Звірте заголовок, номер заняття та структуру розділів Markdown.',
    pr:'Звірте адресу поточного PR у власному MyResearchLab.',
    evidence:'Додайте прогноз, журнал запуску, рішення щодо ШІ, обґрунтування і висновок.',
    numeric:'Повторіть числову перевірку. Для L01 звірте також запуск OK 6/6.',
    trials:'Звірте таблицю проб із практикумом. Потрібні різні умови та їхні результати.',
    route:'Завершіть діагностику в 2.1 і повторіть експорт.',
    missing:'Додайте до гілки файл reports/MyResearchLab-LNN.md.',
    model:'Звірте контрольні приклади Python і файл моделі в гілці PR.'
  };
  function cases() {
    const table={};
    for(let n=2;n<=11;n++){
      const csv=seen=>globalThis.workshopCSV(n,seen).map(row=>row.join(','));
      table[n]={answer:globalThis.workshops[n].test[1], header:csv([])[0],
        groups:globalThis.experiments[n].opts.map((_,i)=>csv([i]).slice(1))};
    }
    return table;
  }
  function trials(n,raw,ref){
    const [header,...rows]=raw.split('\n');
    if(new Set(rows).size!==rows.length)return false;
    if(n===1){
      if(header!=='S_l,r_l_per_h,t_h,R_l' || rows.length>23)return false;
      return ['120,8,20,0','120,5,20,20','120,0,20,120'].every(r=>rows.includes(r)) &&
        rows.every(line=>{
          const parts=line.split(',');
          const [a,b,c,d]=parts.map(Number);
          return parts.length===4 && parts.every(p=>/^\d{1,6}$/.test(p)&&Number(p)<=100000)
            && d===Math.max(0,a-b*c);
        });
    }
    if(header!==ref.header)return false;
    // Engines may differ in the final digits of Math.exp and square roots.
    const equal=(a,b)=>a===b || (a!=='' && b!=='' && /^[+-]?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(a)
      && Math.abs(Number(a)-Number(b))<=1e-10);
    const remaining=[...ref.groups];
    let i=0;
    while(i<rows.length){
      const index=remaining.findIndex(group=>group.every((expected,j)=>{
        if(!rows[i+j])return false;
        const a=rows[i+j].split(','), b=expected.split(',');
        return a.length===b.length && a.every((v,k)=>equal(v,b[k]));
      }));
      if(index<0)return false;
      i+=remaining.splice(index,1)[0].length;
    }
    return ref.groups.length-remaining.length>=2;
  }
  function check(text,table,expected,pr){
    const path=globalThis.MMIPath;
    const [intro,...parts]=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trimEnd().split(/^## /m);
    const lesson=Number(/^# MyResearchLab · L(0[1-9]|1[01]) · /u.exec(intro)?.[1]);
    if(!lesson || (expected && lesson!==expected))throw Error(messages.format);
    const fields=new Map(), errors=new Set();
    for(const part of parts){
      const [name,space,...lines]=part.trimEnd().split('\n');
      if(space!==''||fields.has(name)||lines.some(line=>!line.startsWith('    ')&&line!==''))errors.add('format');
      fields.set(name,lines.map(l=>l.slice(4)).join('\n').trim());
    }
    const get=k=>fields.get(k)||'';
    const practice=intro.includes('Репетиція');
    const draft=practice||intro.split('\n')[2]!=='До захисту · самоопис зовнішньої роботи';
    if(draft)errors.add('draft');
    const url=get('PR').replace(/\/$/,'').toLowerCase();
    if(!/^https:\/\/github\.com\/[a-z\d-]{1,39}\/myresearchlab(?:-[\w-]+)?\/pull\/[1-9]\d*$/.test(url)
      || /^https:\/\/github\.com\/(dr)?romanmykolaichuk\/myresearchlab\//.test(url)
      || (pr && url!==pr.toLowerCase()))errors.add('pr');
    const required=lesson===1?
      ['Моє рішення щодо ШІ','Журнал після зміни','Межі','Перенесення']:
      ['Прогноз','Порівняння','Рішення щодо ШІ','Запуск','Перевірка','Висновок','Перенесення'];
    required.push('Зібраний запит','Мій текст завдання','Моя перевірка запиту');
    const blocks=['W5 · Перевірка відповіді ШІ','T7 · Налагодження','T8 · Дослідницький процес'];
    const expectedBlock={2:0,3:2,4:1,5:1,6:2,7:0,8:2,9:0,10:1,11:0};
    required.push(...(lesson===1?blocks:[blocks[expectedBlock[lesson]]]));
    if(required.some(k=>get(k).length<(k==='Прогноз'?5:8)||/^([.…_-]|TODO)+$/i.test(get(k))))errors.add('evidence');
    if(lesson===1){
      if(!get('Мій прогноз, л') || !Number.isFinite(Number(get('Мій прогноз, л'))) ||
        path.number(get('Час спорожнення при 5 л/год, год'))!==24 ||
        path.number(get('Вихідна програма, л'))!==-40 ||
        path.number(get('Контроль 120 − 6 × 12, л'))!==48 ||
        !/\bOK\s*6\/6\b/i.test(get('Журнал після зміни')))errors.add('numeric');
    }else if(path.number(get('Контрольне число'))!==table[lesson].answer)errors.add('numeric');
    if(!trials(lesson,get('Синтетичні проби CSV'),table[lesson]))errors.add('trials');
    let r={};
    try{r=JSON.parse(get('Маршрут 2.1'))||{}}catch{}
    const route=path.status(lesson,r);
    const attempts=Number.isSafeInteger(r.attempts)&&r.attempts>0?r.attempts:0;
    if(!['guided','direct','advanced'].includes(route)||attempts<(route==='direct'?1:2))errors.add('route');
    return {schema:'mmi/2.1',kind:'report',learner:path.code(r.code),lesson,step:7,route,attempts,
      practice,errors:[...errors]};
  }
  return {check,label,cases,messages};
})();
