'use strict';
// Each triplet uses different data for the diagnostic, guided retry and extension.
globalThis.MMIPath = (() => {
  const bank = [null,
    ['У резервуарі 30 л. Витрата 4 л/год. Скільки літрів залишиться через 9 год?',0,
     'Фізичний запас має нижню межу. Із 20 л за потреби 25 л залишиться 0 л. Дефіцит становить 5 л.',
     'За тих самих 30 л і 4 л/год знайдіть залишок через 6 год.',6,
     'За 9 год витрачали б 4 л/год. Яку потребу в літрах не покриють 30 л?',6],
    ['У 50 серіях спостерігали 15 подій. Який це відсоток?',30,
     'Поділіть кількість подій на обсяг серії. Наприклад, 8 із 40 дають 0,2 або 20%.',
     '12 із 80 траєкторій вичерпали запас. Скільки це відсотків?',15,
     '20 запусків дали 5 подій, ще 80 дали 7. Який сумарний відсоток?',12],
    ['Для Y = 20 + 1,8R − 1,2L знайдіть зміну Y, якщо лише L зросте на 5.',-6,
     'Незмінні члени скорочуються. За ΔL = 2 маємо ΔY = −1,2 × 2 = −2,4.',
     'Лише L зросло на 10. Чому дорівнює ΔY?',-12,
     'R зросло на 4, L на 6. Чому дорівнює ΔY?',0],
    ['Для f(t) = 120 − 6t − 0,2t² обчисліть f(10).',40,
     'Спершу піднесіть час до квадрата. За t = 5 маємо 120 − 30 − 5 = 85. Знак балансу зберігайте.',
     'Обчисліть f(20) за цією формулою.',-80,
     'Скільки коренів на [0, 10], якщо функція строго спадає і f(0) = 120?',0],
    ['Для A та B ціни 3 і 2. Яка вартість плану (10, 15)?',60,
     'Складіть добутки цін і кількостей. План (2, 3) коштує 3 × 2 + 2 × 3 = 12.',
     'Яка вартість плану (4, 6)?',24,
     'Бюджет 70, план (10, 15). Скільки цілих A можна ще купити?',3],
    ['Потік 12 за тарифом 4. Який внесок маршруту у витрати?',48,
     'Вартість клітинки дорівнює потоку, помноженому на тариф. За нульового потоку внесок нульовий.',
     'Потік 8 за тарифом 5. Який внесок?',40,
     'Потік 12 перенесли з тарифу 4 на 7. На скільки зростуть витрати?',36],
    ['На відрізку від −4 до 4 крок дорівнює 1. Скільки вузлів разом із кінцями?',9,
     'До кількості інтервалів додайте один. Наприклад, від 0 до 2 із кроком 0,5 є 5 вузлів.',
     'Скільки вузлів від 0 до 5 із кроком 1?',6,
     'Скільки точок на квадратній сітці від −4 до 4 із кроком 0,5 по обох осях?',289],
    ['Два паралельні шляхи тривають 12 і 9 днів. Який резерв коротшого шляху в днях?',3,
     'Строк визначає максимум тривалостей. За 10 і 6 днів резерв дорівнює 10 − 6 = 4.',
     'Шляхи тривають 15 і 8 днів. Який резерв коротшого?',7,
     'До шляху на 9 днів додали 5 днів, інший триває 12. На скільки днів зросте строк?',2],
    ['Вага критерію 0,25, нормована вигода 0,8. Який внесок у WSM?',0.2,
     'Помножте вагу на оцінку за однакового напряму переваги. Наприклад, 0,5 × 0,8 = 0,4.',
     'Вага 0,4, вигода 0,6. Який внесок?',0.24,
     'Нормовані витрати 0,8 мінімізуємо. Який внесок після перетворення 1 − x за ваги 0,25?',0.05],
    ['Для S′ = 12 − 0,1S знайдіть S′ при S = 20.',10,
     'Від надходження відніміть втрати. При S = 50 втрати становлять 5, а похідна дорівнює 7.',
     'Яка похідна при S = 150?',-3,
     'При якому S приріст становитиме рівно 3 одиниці за одиницю часу?',90],
    ['Із 40 траєкторій поріг перетнули 12. Для скількох час перетину нескінченний?',28,
     'Від усіх повторів відніміть досягнення. Якщо досягли 3 із 10, до умовного інтервалу не входять 7.',
     'Досягли 18 із 50. Скільки не досягли?',32,
     'Досягли 12 із 40. Який відсоток усіх повторів входить у вибірку для умовного інтервалу?',30]
  ];
  const labels = {start:'Діагностика', retry:'Потрібен повтор', guided:'З прикладом', direct:'Самостійно', advanced:'Поглиблено'};
  const number = value => /^[+-]?\d+(?:[.,]\d+)?$/.test(String(value).trim())
    ? Number(String(value).trim().replace(',','.')) : NaN;

  function status(n, r = {}) {
    const q = bank[n];
    if (!Number.isFinite(r.first)) return 'start';
    if (r.first !== q[1] || r.help) return r.retry === q[4] ? 'guided' : 'retry';
    return r.extra === q[6] ? 'advanced' : 'direct';
  }
  function submit(n, r, value) {
    const x = number(value), stage = status(n,r);
    if (!Number.isFinite(x)) return 'Введіть число без одиниць вимірювання.';
    if (stage === 'start') r.first = x;
    else if (stage === 'retry') r.retry = x;
    else if (stage === 'direct') r.extra = x;
    else return '';
    r.attempts = (r.attempts || 0) + 1;
    if (status(n,r) === 'retry') return 'Розберіть приклад і перевірте нову умову.';
    if (stage === 'direct' && status(n,r) === 'direct') return 'Звірте, що змінилося в умові. Можна повторити або продовжити.';
    return 'Правильно. Продовжуйте практику.';
  }
  function panel(n,r) {
    const q = bank[n], stage = status(n,r);
    const complete = ['guided','advanced'].includes(stage);
    const title = stage === 'retry' ? 'Крок із підтримкою' : labels[stage];
    const prompt = stage === 'start' ? q[0] : stage === 'retry' ? q[3] : q[5];
    return '<section class="cc-box" id="route" aria-label="Адаптивна вправа">'+
      '<span class="tag">Маршрут · '+title+'</span>'+
      (stage === 'start' ? '<p>Коротка проба визначить наступну вправу. Прогноз і кількість спроб не впливають на оцінку.</p>' : '')+
      (stage === 'retry'||stage === 'direct' ? '<p><b>Початкова умова</b> · '+q[0]+'</p>' : '')+
      (stage === 'retry' ? '<p class="note">'+q[2]+'</p>' : '')+
      (stage === 'direct' ? '<p>Базову пробу пройдено. Спробуйте складнішу умову за бажанням або продовжуйте нижче.</p>' : '')+
      (complete ? '<p>✓ Пробу пройдено. Перейдіть до основної вправи.</p>' :
       '<label for="route-number">'+prompt+'</label><div class="actions"><input id="route-number" inputmode="decimal" maxlength="30" autocomplete="off"><button type="button" id="route-submit">Перевірити пробу</button></div>')+
      '<div id="route-feedback" tabindex="-1" role="status"></div></section>';
  }
  const code = v => typeof v==='string' && /^[A-Z][A-Z0-9_-]{1,19}$/.test(v || '') ? v : '';
  function snapshot(n,s) {
    const stage = status(n,s.route);
    return {schema:'mmi/2.1',kind:'progress',learner:code(s.learner),lesson:n,step:s.step+1,
      route:stage,attempts:s.route?.attempts||0,practice:s.mode==='practice'||s.path==='practice'};
  }
  // A student's personal repository need not use the name of the course template.
  function github(value){
    if(typeof value!=='string'||value.length>220)return null;
    const m=/^https:\/\/github\.com\/([a-z0-9][a-z0-9-]{0,38})\/([a-z0-9_.-]{1,104})(?:\/pull\/([1-9]\d{0,9}))?\/?$/i.exec(value.trim());
    if(!m || /github_pat_|gh[pousr]_/i.test(value))return null;
    const name=m[2].replace(/\.git$/i,'');
    if(!name||name.length>100||/^\.+$/.test(name)||m[1].endsWith('-'))return null;
    const repo=m[1]+'/'+name;
    if(/^(dr)?romanmykolaichuk\/(myresearchlab|mathmodelingit)$/i.test(repo))return null;
    return {repo,pr:m[3]||''};
  }
  return {bank,labels,number,code,status,submit,panel,snapshot,github};
})();
