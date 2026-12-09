import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const root=resolve('.'),qa=join(root,'tmp/installer-qa-final'),install=join(qa,'Program Files AEGIS'),user=join(qa,'Retained User Data');
const setup=process.env.AEGIS_SETUP_EXE||'C:/Users/ibrah/Desktop/AEGIS_Installer/AEGIS-Setup.exe';
const output=join(root,'artifacts/installer');await mkdir(output,{recursive:true});await mkdir(qa,{recursive:true});
if(!resolve(install).startsWith(resolve(qa)+sep)||!resolve(user).startsWith(resolve(qa)+sep))throw new Error('QA paths are outside the intended scratch directory.');
const env={...process.env,AEGIS_USER_DATA_DIR:user,PORT:'0'};
const record={passed:false,installation:install,userData:user,steps:[],humanChecksPerformed:false,scope:'Windows x64 same-machine clean path, reinstall, restart and uninstall; no fresh operating system or signature reputation claim.'};
let running;
async function command(file,args,name,timeout=180000){
 const child=spawn(file,args,{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);
 const timer=setTimeout(()=>child.kill(),timeout);const code=await new Promise((res,rej)=>{child.once('error',rej);child.once('close',res);});clearTimeout(timer);
 await writeFile(join(output,name+'.txt'),log);assert.equal(code,0,`${name}: ${log}`);record.steps.push({name,exitCode:code});
}
const installArgs=['/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/SP-',`/DIR=${install}`,'/GROUP=AEGIS Installer QA','/MERGETASKS=!desktopicon',`/LOG=${join(output,'setup.log')}`];
async function start(){
 const child=spawn(join(install,'runtime/node.exe'),['--import','tsx',join(install,'tools/launcher.mjs'),'--no-open'],{cwd:join(install,'app'),env,windowsHide:true,stdio:['ignore','pipe','pipe']});
 let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);running=child;
 const url=await new Promise((res,rej)=>{const timer=setTimeout(()=>rej(new Error('Startup timeout: '+log)),25000);const poll=setInterval(()=>{const match=log.match(/SDS-09: (http:\/\/127\.0\.0\.1:\d+)/);if(match){clearInterval(poll);clearTimeout(timer);res(match[1]);}else if(child.exitCode!==null){clearInterval(poll);clearTimeout(timer);rej(new Error(log));}},100);});
 await writeFile(join(output,'startup.txt'),log);return url;
}
async function api(base,path,body,method=body?'POST':'GET'){
 const response=await fetch(base+path,{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});const data=await response.json();assert.ok(response.ok,JSON.stringify(data));return data;
}
async function stop(){if(running&&running.exitCode===null){const done=new Promise(res=>running.once('close',res));await command(join(install,'AEGIS.exe'),['/stop'],'native-stop',15000);await Promise.race([done,new Promise((_,rej)=>setTimeout(()=>rej(new Error('Service did not stop')),10000))]);}running=undefined;}
try{
 await command(setup,installArgs,'install');assert.ok(existsSync(join(install,'AEGIS.exe')));assert.ok(existsSync(join(install,'TERMS.txt')));assert.ok(existsSync(join(install,'THIRD_PARTY_NOTICES/Dependencies.json')));
 const base=await start();assert.equal((await api(base,'/api/health')).status,'ok');
 const help=await api(base,'/help-content.json');assert.ok(help.team.title.includes('1.1.0'));assert.ok(JSON.stringify(help.team).includes('İbrahim Mutlu'));assert.ok(JSON.stringify(help.terms).includes('Academic Evaluation'));
 const bad=await api(base,'/api/scans/demo',{example:'issues'}),good=await api(base,'/api/scans/demo',{example:'accessible'}),remediation=await api(base,'/api/scans/demo',{example:'remediation'});
 assert.equal(bad.summary.violationRules,5);assert.equal(good.summary.violationRules,0);assert.equal(remediation.summary.violationRules,6);
 const candidate=remediation.remediation.items.find(item=>item.decision==='deterministic-candidate');assert.ok(candidate);
 const copy=await api(base,`/api/scans/${remediation.id}/copies`,{recommendationIds:[candidate.id]});assert.equal(copy.beforeReport.summary.violationRules,6);assert.equal(copy.afterReport.summary.violationRules,5);
 const undone=await api(base,`/api/copies/${copy.id}/undo`,{revision:copy.revision});const rescanned=await api(base,`/api/copies/${copy.id}/rescan`,{revision:undone.revision});assert.equal(rescanned.currentReport.summary.violationRules,6);
 record.steps.push({name:'installed-fixtures-and-local-copy',counts:[5,0,6,5,6]});
 const browser=await chromium.launch({executablePath:join(install,'browsers/chromium-1248/chrome-win64/chrome.exe')});
 try{const page=await browser.newPage({viewport:{width:1440,height:1050}});await page.goto(base);await page.locator('#welcome-card [data-start-tour]').click();await page.locator('#tour-title').filter({hasText:'Start with a built-in example'}).waitFor();await page.screenshot({path:join(output,'installed-tour.png'),animations:'disabled'});await page.keyboard.press('Escape');assert.ok(await page.locator('#welcome-card').isVisible());}finally{await browser.close();}
 await command(join(install,'runtime/node.exe'),['--import','tsx',join(install,'tools/launcher.mjs'),'--no-open'],'single-instance',10000);
 await stop();const restarted=await start();assert.equal((await api(restarted,`/api/scans/${bad.id}`)).id,bad.id);
 record.steps.push({name:'restart-preserves-original-audit',passed:true});
 await command(setup,installArgs,'reinstall');running=undefined;
 const upgraded=await start();assert.equal((await api(upgraded,`/api/scans/${bad.id}`)).id,bad.id);record.steps.push({name:'reinstall-preserves-original-audit',passed:true});
 await stop();
 assert.ok(existsSync(join(install,'unins000.exe')));
 await command(join(install,'unins000.exe'),['/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART',`/LOG=${join(output,'uninstall.log')}`],'uninstall');
 assert.ok(existsSync(join(user,'data/scans.sqlite')));assert.equal(existsSync(join(install,'AEGIS.exe')),false);
 record.steps.push({name:'uninstall-preserves-user-data',passed:true});
 record.setupBytes=(await stat(setup)).size;record.setupSha256=createHash('sha256').update(await readFile(setup)).digest('hex');record.passed=true;
 await writeFile(join(output,'result.json'),JSON.stringify(record,null,2)+'\n');console.log(JSON.stringify(record,null,2));
}catch(error){record.error=error.message;await writeFile(join(output,'result.json'),JSON.stringify(record,null,2)+'\n');throw error;}
finally{if(running&&running.exitCode===null)await stop();}
