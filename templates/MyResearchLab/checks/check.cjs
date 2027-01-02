'use strict';
// CLI: node checks/check.cjs L01 [--models]. The default never executes submissions.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync,spawnSync}=require('node:child_process');
const {check,label,messages,table}=require('./rules.cjs');
const lesson=/^L(0[1-9]|1[01])$/;

function targets(root,base) {
  const diff=filter=>execFileSync('git',['diff','--name-only','-z','--diff-filter='+filter,base+'...HEAD'],
    {cwd:root,encoding:'utf8'}).split('\0');
  const ids=new Set();
  for(const name of diff('ACDMRT')){
    const match=/^reports\/MyResearchLab-(L\d\d).*\.md$/i.exec(name);
    if(match){
      if(!lesson.test(match[1]) || name!=='reports/MyResearchLab-'+match[1]+'.md')
        throw Error('Очікується reports/MyResearchLab-L01.md … L11.md. Чернетки зберігайте локально.');
      ids.add(match[1]);
    }
  }
  // Initial upload of the extension adds all ten files. Only edits count as submissions.
  for(const name of diff('DMT')){
    if(name==='models/resource.py')ids.add('L01');
    if(name==='labs/costs.csv')ids.add('L06');
    if(name==='labs/observations.csv')ids.add('L11');
    const match=/^labs\/(L0[2-9]|L1[01])\.(py|ipynb)$/.exec(name);
    if(match)ids.add(match[1]);
  }
  return [...ids].sort();
}

function evaluate(root,id,{pr,sha,models=false}={}){
  if(!lesson.test(id))throw Error('Вкажіть L01–L11.');
  const n=+id.slice(1);
  const file=path.join(root,'reports','MyResearchLab-'+id+'.md');
  let result={schema:'mmi/2.1',kind:'report',lesson:n,step:1,route:'start',attempts:0,
    practice:false,learner:'',errors:['missing']};
  if(fs.existsSync(file)){
    try{
      if(fs.realpathSync(file)!==file || !fs.statSync(file).isFile() || fs.statSync(file).size>200000)
        throw Error('format');
      result=check(fs.readFileSync(file,'utf8'),table,n,pr);
    }catch{result.errors=['format']}
  }
  delete result.repository; // Keep the portable result pseudonymous.
  result.kind='check';
  result.sha=sha||'';
  result.model='skipped';
  if(models){
    const proc=spawnSync('python',['-I','-B',path.join(__dirname,'models.py'),root,String(n)],
      {timeout:60000,killSignal:'SIGKILL',stdio:'ignore',env:{PATH:process.env.PATH,OPENBLAS_NUM_THREADS:'1'}});
    result.model=proc.status===0?'pass':'fail';
    if(result.model==='fail')result.errors.push('model');
  }
  return result;
}

function main(args){
  const ci=args.includes('--pr');
  const root=fs.realpathSync(ci?'submission':'.');
  let pr,sha;
  let ids=args.filter(x=>!x.startsWith('--'));
  if(ci){
    const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')).pull_request;
    pr=event.html_url;
    sha=event.head.sha;
    if(!pr || !/^[a-f0-9]{40}$/.test(sha) || !/^[a-f0-9]{40}$/.test(event.base.sha) ||
       execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()!==sha)
      throw Error('Не збігається SHA роботи.');
    ids=targets(root,event.base.sha);
    if(!ids.length){console.log('Немає змінених протоколів або моделей. Роботи не оцінено.');return}
  }
  if(!ids.length || ids.some(id=>!lesson.test(id)))throw Error('Вкажіть номер, наприклад L01.');
  const results=ids.map(id=>evaluate(root,id,{pr,sha,models:args.includes('--models')}));
  for(const row of results){
    const log=[label(row.lesson)+' · Python '+row.model,...row.errors.map(k=>messages[k])];
    if(!row.errors.length)log.push('Протокол пройшов технічну перевірку. Потрібен захист.');
    else process.exitCode=1;
    console.log(log.join('\n'));
  }
  fs.writeFileSync('mmi-check.json',JSON.stringify(results,null,2),{flag:'wx'});
}
module.exports={targets,evaluate};
if(require.main===module)main(process.argv.slice(2));
