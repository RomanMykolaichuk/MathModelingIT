'use strict';
globalThis.MMIRoster = (() => {
  const home=entry=>'https://github.com/'+entry.repo;
  const same=(a,b)=>a.toLowerCase()===b.toLowerCase();
  const lookup=(list,repo)=>[...list.values()].find(r=>same(r.repo,repo));

  function parse(line){
    // Never persist message bodies, sender names or WhatsApp timestamps.
    const links=line.match(/https?:\/\/[^\s<>]+/gi)||[];
    if(links.length!==1)return null;
    const url=links[0].replace(/[,;!:)\]]+$/g,'');
    const link=MMIPath.github(url);
    if(!link)return null;
    const prefix=line.slice(0,line.indexOf(links[0])).trim();
    const code=/^[A-Z][A-Z0-9_-]*\d[A-Z0-9_-]*$/i.test(prefix)?MMIPath.code(prefix.toUpperCase()):'';
    return {...link,code};
  }
  function register(list,entry,occupied){
    const old=lookup(list,entry.repo);
    if(old){
      if(entry.code && entry.code!==old.code)return 'conflict';
      if(!entry.pr||entry.pr===old.pr)return 'duplicate';
      old.pr=entry.pr;
      return 'updated';
    }
    let code=entry.code;
    if(code && list.has(code))return 'conflict';
    if(!code){
      let i=0;
      do{code='G'+String(++i).padStart(3,'0')}while(list.has(code)||occupied.has(code));
    }
    list.set(code,{code,repo:entry.repo,pr:entry.pr});
    return 'added';
  }
  function restore(entries,current){
    if(!Array.isArray(entries)||entries.length>5000)throw Error('Некоректний реєстр.');
    const next=new Map(current);
    for(const r of entries){
      if(!r||!MMIPath.code(r.code)||typeof r.repo!=='string'||typeof r.pr!=='string')
        throw Error('Перевірте реєстр журналу.');
      const parsed=MMIPath.github(home(r)+(r.pr?'/pull/'+r.pr:''));
      if(!parsed||parsed.repo!==r.repo||parsed.pr!==r.pr)throw Error('Некоректна адреса в журналі.');
      const found=lookup(next,r.repo);
      if((found && found.code!==r.code)||(next.has(r.code)&&!found))
        throw Error('Конфлікт коду або репозиторію. Відновіть журнал у порожній вкладці.');
      if(!found)next.set(r.code,{...parsed,code:r.code});
    }
    return next;
  }

  // Requests are opt-in and target only GitHub's REST API, without browser credentials.
  async function read(repo,path,raw=false){
    const response=await fetch('https://api.github.com/repos/'+repo+path,{
      headers:{Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'},
      credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',
      signal:AbortSignal.timeout(15000)
    });
    if([403,429].includes(response.status))throw Error('Ліміт GitHub або обмеження доступу. Використайте імпорт файлів.');
    if(response.status===404)throw Error('Немає публічного доступу або шлях не знайдено. Відкрийте GitHub зі своїм доступом.');
    if(!response.ok)throw Error('GitHub повернув HTTP '+response.status+'.');
    return raw?response.text():response.json();
  }

  async function inspect(entry,table){
    const {repo,pr}=entry;
    const pattern=/^reports\/MyResearchLab-L(0[1-9]|1[01])\.md$/;
    const SHA=/^[a-f0-9]{40}$/;
    const result={rows:[],warnings:[]};
    let sha,files,expected;
    if(pr){
      const info=await read(repo,'/pulls/'+pr);
      sha=info.head?.sha;
      if(!SHA.test(sha)||!same(info.base.repo.full_name,repo))throw Error('Не вдалося звірити PR.');
      files=await read(repo,'/pulls/'+pr+'/files?per_page=100');
      if(files.length===100)result.warnings.push('Оброблено лише перші 100 змін PR.');
      files=files.filter(f=>f.status!=='removed').map(f=>({path:f.filename}));
      expected=home(entry)+'/pull/'+pr;
    }else{
      const info=await read(repo,'/commits/HEAD');
      sha=info.sha;
      if(!SHA.test(sha))throw Error('Не вдалося звірити версію.');
      files=await read(repo,'/contents/reports?ref='+sha);
      if(!Array.isArray(files))throw Error('Не знайдено папки reports.');
      files=files.filter(f=>f.type==='file');
    }
    for(const file of files){
      const match=pattern.exec(file.path);
      if(!match)continue;
      if(file.size>200000){result.warnings.push('L'+match[1]+' завеликий файл.');continue}
      const raw=await read(repo,'/contents/'+file.path+'?ref='+sha,true);
      try{
        if(raw.length>200000)throw Error('size');
        const row=MMIReview.check(raw,table,+match[1],expected);
        if(!same(repo,row.repository)&&!row.errors.includes('pr'))row.errors.push('pr');
        result.rows.push({...row,sha,learner:entry.code});
      }catch{result.warnings.push('L'+match[1]+' перевірте формат протоколу.')}
    }
    if(pr && (await read(repo,'/pulls/'+pr)).head?.sha!==sha)
      throw Error('PR змінився під час перевірки. Повторіть запит.');
    return result;
  }
  async function pulls(repo){
    const data=await read(repo,'/pulls?state=open&per_page=20');
    return data.map(p=>String(p.number)).filter(x=>/^[1-9]\d{0,9}$/.test(x));
  }
  return {home,parse,register,lookup,restore,inspect,pulls};
})();
