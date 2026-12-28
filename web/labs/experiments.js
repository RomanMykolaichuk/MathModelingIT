'use strict';
// Only built-in calculations and precomputed synthetic results. No student code runs here.
globalThis.experiments = (() => {
 const ref = globalThis.labReference, engine = globalThis.MathModelingLab;
 const num = (x,n=2) => Number(x.toFixed(n)).toLocaleString('uk-UA',{maximumFractionDigits:n});
 const table = (header,rows) => `<div class="scroll"><table><thead><tr>${header.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 const bars = (pairs, max, digits=2) => pairs.map(([k,v])=>`<div class="meter"><span>${k}</span><div><i style="width:${100*v/max}%"></i></div><b>${num(v,digits)}</b></div>`).join('');
 const stat = (v,s) => `<div class="metric">${v}</div><p>${s}</p>`;
 const select=(title,opts,calc,initial=0)=>({title,opts,calc,initial});
 function plot(points,xmax,ymax,mark=null,dots=[]){
   const x=t=>48+448*t/xmax,y=v=>187-v*159/ymax;
   let s='<svg class="plot" role="img" aria-label="Динаміка стану за часом" viewBox="0 0 520 226"><g font-size="13" fill="#c1d2e3">';
   for(const p of [0,.25,.5,.75,1])s+=`<path stroke="#385670" d="M48 ${y(p*ymax)}H496"/><text x="5" y="${y(p*ymax)+4}">${num(p*ymax,1)}</text><text text-anchor="middle" x="${x(p*xmax)}" y="207">${num(p*xmax)}</text>`;
   s+='<text x="10" y="15">S(t)</text><text x="505" y="207">t</text></g>';
   if(mark!==null)s+=`<path stroke="#f2c94c" stroke-dasharray="5 4" d="M48 ${y(mark)}H496"/>`;
   return s+`<polyline fill="none" stroke="#70b7ff" stroke-width="3" points="${points.map(([t,v])=>x(t)+','+y(v)).join(' ')}"/>`+dots.map((v,i)=>`<circle cx="${x(i*2)}" cy="${y(v)}" r="4" fill="#7ee0a3"/>`).join('')+'</svg>';
 }
 const flow=([r,l])=>20+1.8*r-1.2*l;
 const resources=[[40,50],[50,50],[50,65],[30,50]];
 const intervals=[[0,10],[10,15],[0,30],[13,14]];
 const budgets=[100,105,150,200,250,300,350];
 const weights=[.05,.1,.11,.25,.45];
 return {
  2:select('Горизонт у кроках',[19,20,21,22],i=>{
    const p=ref[2][i];
    return stat(num(100*p[2])+' %','Вичерпано при σ = 1,5. Нижче — частка у відсотках для кожного розкиду.')+
      bars(p.map((v,j)=>['σ = '+['0','0,5','1,5','3'][j],v*100]),100)+
      '<p class="muted">Python · 3000 траєкторій на сценарій · seed 2026. Зіставте перший і третій рядки.</p>';
  },2),
  3:select('Ресурс R та навантаження L',resources.map(([r,l])=>`R ${r} · L ${l}`),i=>{
    const [r,l]=resources[i];
    return stat('Y = '+num(flow([r,l])),`20 + ${num(1.8*r)} − ${num(1.2*l)} · без шуму`)+
      table(['Параметр','База','Ваш сценарій'],[['R',40,r],['L',50,l],['ΔY',0,num(flow([r,l])-32)]]);
  }),
  4:select('Інтервал пошуку',intervals.map(x=>'['+x.join(', ')+']'),i=>{
    let [a,b]=intervals[i]; const f=t=>120-6*t-.2*t*t;
    let result=table(['Кінець','t','f(t)'],[['Лівий',a,num(f(a))],['Правий',b,num(f(b))]]);
    if(f(a)*f(b)>0)return result+stat('Немає кореня','Функція строго спадає і обидва значення додатні. Розширте інтервал.');
    for(let n=0;n<38;n++){const m=(a+b)/2;if(f(m)>0)a=m;else b=m}
    return result+stat('t ≈ '+num(b,6),'Поділ навпіл за 38 кроків. Нев’язка '+Math.abs(f(b)).toExponential(2)+'. Порівняйте з методом Брента у Python.');
  }),
  5:select('Доступний бюджет',budgets,i=>{
    const result=ref[5][budgets[i]];
    if(!result)return stat('Немає плану','Спробуйте вручну покрити мінімуми. Нульовий план порушує їх.');
    const [x,val]=result;
    return stat(num(val,3)+' балів',`Виділено ${num(x.reduce((a,b)=>a+b))} зі 100 од. Витрачено ${num(x.reduce((s,v,j)=>s+v*[3,2,4,1][j],0))} із ${budgets[i]}.`)+bars(x.map((v,j)=>['ABCD'[j],v]),40)+'<p class="muted">Один із допустимих оптимумів SciPy / HiGHS. Порівнюйте також значення цілі.</p>';
  },2),
  6:select('Закрита ланка',['Немає','S2 → D3','S1 → D1'],i=>{
    const [x,c]=ref[6][i], fees=[[4,6,8,7],[5,4,3,6],[9,7,4,5]];
    const sum=a=>a.reduce((u,v)=>u+v,0);
    return stat(num(c)+' од.',`Зміна вартості +${c-515}. Таблиця показує потоки. У дужках — тарифи.`)+
      table(['Звідки','D1','D2','D3','D4','Σ'],[...x.map((row,j)=>['S'+(j+1),...row.map((v,k)=>`${v} (${fees[j][k]})`),sum(row)]),['Σ',...[0,1,2,3].map(j=>sum(x.map(row=>row[j]))),125]])+
      '<p class="muted">План обчислено в HiGHS. Перевірте один рядок за CSV і власноруч перераховуйте вартість.</p>';
  }),
  7:select('Кількість стартів',[1,2,3,6],i=>{
    const data=ref[7].slice(0,[1,2,3,6][i]);
    return stat(num(Math.max(...data.map(x=>x[1])),6),'Найкраще знайдене значення. Незалежна сітка 161 × 161 дає 1,114448.')+
      table(['Старт x','Старт y','G після оптимізації'],data.map(([p,v])=>[...p,num(v,6)]));
  }),
  8:select('Зміна тривалості',['База','C + 3','D + 3','D + 4','D + 5','B + 8'],i=>{
    const [task,d]=[['C',0],['C',3],['D',3],['D',4],['D',5],['B',8]][i];
    const total=engine.cpm(engine.applyDelay(engine.BASE_TASKS,task,d)).duration;
    const paths=['ACEG','ADFG','BEG'].map((p,j)=>[p,[17,13,11][j]+(p.includes(task)?d:0)]);
    return stat(total+' дн.','Критичні шляхи · '+paths.filter(p=>p[1]===total).map(p=>p[0]).join(' і '))+bars(paths,22);
  }),
  9:select('Вага надійності',weights.map(v=>num(v)),i=>{
    const w=engine.focusedWeights(weights[i]), a=engine.wsm(w), b=engine.topsis(w);
    const top=s=>Object.keys(s).filter(k=>Math.max(...Object.values(s))-s[k]<=1e-10).join(' і ');
    return stat('WSM · '+top(a),'TOPSIS · '+top(b)+'  /  Допуск для нічиєї 10⁻¹⁰')+
      table(['Варіант','WSM','TOPSIS'],Object.keys(a).map(k=>[k,num(a[k],5),num(b[k],5)]))+
      '<p class="muted">Ваги за порядком «вартість, час, надійність, місткість, ризик» · '+['cost','time','reliability','capacity','risk'].map(k=>num(w[k],4)).join(' · ')+'</p>';
  },3),
  10:select('Інтенсивність втрат k',['0','0,05','0,1','0,12'],i=>{
    const k=[0,.05,.1,.12][i],model=t=>k?12/k+(20-12/k)*Math.exp(-k*t):20+12*t;
    return stat('S(10) = '+num(model(10),4),k?'Рівновага '+num(12/k)+' од.':'За відсутності втрат стан зростає лінійно.')+
      plot(Array.from({length:51},(_,t)=>[t/5,model(t/5)]),10,160);
  },2),
  11:select('Поріг стану',[60,80,100,125],i=>{
    const r=ref[11],level=[60,80,100,125][i], result=r.thresholds[level],mean=r.q/r.k;
    const trajectory=Array.from({length:81},(_,t)=>[t/4,mean+(20-mean)*Math.exp(-r.k*t/4)]);
    return stat(result.time===null?'Недосяжний для оціненої кривої':'t ≈ '+num(result.time,3),
      `Поріг ${level}. Досягли ${result.reached} з ${r.n} повторних підгонок. Умовний 95% інтервал часу ${result.conditional95?result.conditional95.map(n=>num(n)).join(' – '):'невизначений'}.`)+
      plot(trajectory,20,140,level,[18.5724,38.56,49.5546,67.6312,76.216,82.6864,89.3191,95.8872,99.3286,103.0635,107.7626])+
      '<p class="muted">Синя крива — модель, зелені точки — синтетичні дані, жовта лінія — поріг. Bootstrap залишків, seed 2026. Прогнози за t > 20 є екстраполяцією.</p>';
  },1)
 };
})();

// Only lesson-authored labels and numeric data can appear in CSV, never free text.
globalThis.workshopCSV=(n,seen)=>{
 const ref=globalThis.labReference,engine=globalThis.MathModelingLab;
 const headers={
  2:'steps,sigma,seed,N,exhaustion_rate',3:'resource,load,deterministic_Y',
  4:'a,b,f_a,f_b,root',5:'budget,feasible,A,B,C,D,benefit',6:'blocked,cost,delta',
  7:'starts,start_x,start_y,value',8:'task,delay_days,total_days',9:'weight,alternative,WSM,TOPSIS',
  10:'k,time,state',11:'threshold,seed,N,reached,not_reached,estimate_time,conditional_q025,conditional_q975'
 };
 const out=[headers[n].split(',')];
 for(const i of seen){
   if(!Number.isInteger(i)||i<0||i>=globalThis.experiments[n].opts.length)continue;
   switch(n){
    case 2:ref[2][i].forEach((p,j)=>out.push([19+i,[0,.5,1.5,3][j],2026,3000,p]));break;
    case 3:{const [a,b]=[[40,50],[50,50],[50,65],[30,50]][i];out.push([a,b,20+1.8*a-1.2*b]);break}
    case 4:{const [a,b]=[[0,10],[10,15],[0,30],[13,14]][i],f=x=>120-6*x-.2*x*x;
     out.push([a,b,f(a),f(b),f(a)*f(b)>0?'':(-6+Math.sqrt(132))/.4]);break}
    case 5:{const budget=globalThis.experiments[n].opts[i],r=ref[5][budget];out.push(r?[budget,1,...r[0],r[1]]:[budget,0,'','','','','']);break}
    case 6:{const cost=ref[6][i][1];out.push([['none','S2-D3','S1-D1'][i],cost,cost-ref[6][0][1]]);break}
    case 7:{const count=[1,2,3,6][i];for(const [p,v] of ref[7].slice(0,count))out.push([count,...p,v]);break}
    case 8:{const [task,delay]=[['C',0],['C',3],['D',3],['D',4],['D',5],['B',8]][i];
     out.push([task,delay,engine.cpm(engine.applyDelay(engine.BASE_TASKS,task,delay)).duration]);break}
    case 9:{const w=[.05,.1,.11,.25,.45][i],weights=engine.focusedWeights(w),a=engine.wsm(weights),b=engine.topsis(weights);
     for(const name of Object.keys(a))out.push([w,name,a[name],b[name]]);break}
    case 10:{const k=[0,.05,.1,.12][i];for(let t=0;t<=10;t++)out.push([k,t,k?12/k+(20-12/k)*Math.exp(-k*t):20+12*t]);break}
    case 11:{const r=ref[11],t=[60,80,100,125][i],v=r.thresholds[t];
     out.push([t,r.seed,r.n,v.reached,r.n-v.reached,v.time??'',...(v.conditional95||['',''])]);break}
   }
 }
 return out;
};
