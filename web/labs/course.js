'use strict';
// Same seven chapters for Studio and for the web player.
globalThis.composeWorkshop = function composeWorkshop(n) {
 const d=globalThis.workshops[n], item=globalThis.MathModelingCatalog[n-1];
 const audience='Ад’юнкти · MathModelingIT 2.1', file='L'+String(n).padStart(2,'0');
 const text=(title,body)=>({type:'text',title,body});
 const unit=(code,name,title,minutes,goal,...blocks)=>({
   schema:'cc.lesson/1',lang:'uk',mode:'practice',pass:100,code,name,title,minutes,goal,audience,blocks
 });
 const [body,value,unitName,tolerance,feedback]=d.test;
 const {exercise,code,prompt,portfolio}=globalThis.researchCases(n,d,file);
 const lessons=[
   unit('D1','Ситуаційна задача',d.title,5,'Зафіксувати прогноз до обчислень.',
     {type:'predict',title:'Ваш прогноз',body:d.case,feedback:d.theory}),
   unit(code,exercise.title,'Модель і припущення',12,'Пов’язати формулу з дослідницьким питанням.',
     text(item.title,d.theory),text('Позначення',d.formula+'\n\n'+d.gloss),
     exercise),
   unit('K1','Робочий аркуш','Порівняння сценаріїв',13,'Порівняти результати двох умов.',
     text('Експеримент',d.lab),text('Контрольні дані',d.sample),
     {type:'reflect',title:'Зміна умови',body:'Що змінилося між двома сценаріями? Зіставте числа з прогнозом.',feedback:'Зазначте, яку величину змінювали і що зафіксували.'}),
   unit('T6','Запит до ШІ','ChatGPT або Claude',10,'Спланувати взаємодію та незалежну перевірку.',
     text('Оберіть один маршрут','ChatGPT → GitHub або Claude → Add from GitHub. Виберіть власну копію MyResearchLab. Якщо інтеграція недоступна, вставте в чат лише синтетичний приклад. Для запису можна використати Codex або Claude Code в окремій гілці. Не зливайте без перевірки.'),
     prompt),
   unit('B4','Покрокова інструкція','Робота з '+file,25,d.goal,
     text('Підготовка','Розпакуйте MyResearchLab-02-11.zip. У каталозі labs відкрийте '+file+'.py у VS Code або '+file+'.ipynb у Jupyter. Використайте одну копію на весь курс. Усі дані синтетичні.'),
     ...d.steps.map((s,i)=>text('Крок '+(i+1),s))),
   unit('Q1','Самоперевірка','Незалежна перевірка',15,'Перевірити іншу умову й долучити докази.',
     {type:'numeric',title:'Контрольне число',body,key:String(value),unit:unitName,tolerance:String(tolerance),feedback},
     text('Що подати',d.proof+' Відкрийте PR до основної гілки власної копії. Звірте зміни через Files changed. Збережіть фактичний журнал, відмітьте пропущені перевірки.')),
   unit('K5','Портфоліо','Захист і перенесення',10,'Сформулювати межі висновку.',
     portfolio)
 ];
 return {schema:'cc.course/1',lang:'uk',title:file+' · '+d.title,goal:d.goal,audience,
   assessment:'external',pass:100,lessons};
};
