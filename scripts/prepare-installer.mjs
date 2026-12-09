import {cp,mkdir,readFile,writeFile,readdir,stat} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const root=fileURLToPath(new URL('../',import.meta.url));
const portable=process.env.AEGIS_PORTABLE_ROOT||'C:/Users/ibrah/Desktop/SDS-09_Final';
const payload=resolve(process.env.AEGIS_INSTALLER_PAYLOAD||join(root,'tmp/installer-payload'));
const compiler=process.env.INNO_COMPILER||join(root,'tmp/installer-tools/inno/ISCC.exe');
const output=resolve(process.env.AEGIS_INSTALLER_OUTPUT||'C:/Users/ibrah/Desktop/AEGIS_Installer');
await mkdir(payload,{recursive:true});await mkdir(output,{recursive:true});
if(!existsSync(join(portable,'runtime/node.exe'))||!existsSync(compiler))throw new Error('Bundled runtime or Inno compiler is unavailable. See installer/README.md.');
await cp(join(portable,'runtime'),join(payload,'runtime'),{recursive:true});
await cp(join(portable,'browsers'),join(payload,'browsers'),{recursive:true});
await mkdir(join(payload,'app'),{recursive:true});
await cp(join(portable,'app/node_modules'),join(payload,'app/node_modules'),{recursive:true});
for(const name of['src','public','fixtures','tests','docs','installer'])await cp(join(root,name),join(payload,'app',name),{recursive:true});
for(const name of['package.json','package-lock.json','tsconfig.json','README.md'])await cp(join(root,name),join(payload,'app',name));
const scriptFiles=['check-runtime.mjs','build-handbook.mjs','verify-ui.ts','verify-regression.ts','verify-ergonomics.ts','verify-feedback.ts','verify-onboarding.ts','demo.ts','demo-delivery.ts','progress.mjs','evaluate-team.ts','verify-public-url.ts','capture-interface.ts','package-release.mjs','verify-install.mjs','prepare-installer.mjs','verify-installer.mjs','package-instructor-delivery.mjs'];
await mkdir(join(payload,'app/scripts'),{recursive:true});
for(const name of scriptFiles){if(existsSync(join(root,'scripts',name)))await cp(join(root,'scripts',name),join(payload,'app/scripts',name));}
await mkdir(join(payload,'tools'),{recursive:true});
for(const name of['common.mjs','launcher.mjs','stop.mjs','run-checks.mjs'])await cp(join(root,'portable',name),join(payload,'tools',name));
await cp(join(root,'portable/RUN-TESTS.cmd'),join(payload,'RUN-TESTS.cmd'));
await cp(join(root,'installer/aegis.ico'),join(payload,'aegis.ico'));
const csc=join(process.env.WINDIR||'C:/Windows','Microsoft.NET/Framework64/v4.0.30319/csc.exe');
const compiled=spawnSync(csc,['/nologo','/target:winexe','/platform:x64','/optimize+',`/win32icon:${join(payload,'aegis.ico')}`,`/out:${join(payload,'AEGIS.exe')}`,join(root,'installer/Launcher.cs')],{stdio:'inherit',windowsHide:true});
if(compiled.status!==0)throw new Error('Native launcher compilation failed.');
await writeFile(join(payload,'installed.json'),JSON.stringify({product:'AEGIS',version:'1.1.0',mode:'per-user-installed',userData:'%LOCALAPPDATA%/AEGIS'},null,2)+'\n');
await cp(join(root,'docs/TERMS.txt'),join(payload,'TERMS.txt'));await cp(join(root,'docs/PRIVACY.txt'),join(payload,'PRIVACY.txt'));
await writeFile(join(payload,'INSTALLATION.txt'),'AEGIS 1.1.0 - Windows x64 academic delivery\n\nIncludes the application, Node.js, matching Chromium, examples, guide, tour and third-party notices. No separate runtime download is required.\n\nInstalled program files: your Local AppData Programs/AEGIS folder (or the location you select).\nSaved audits and diagnostics: %LOCALAPPDATA%/AEGIS. Uninstall keeps this user-data folder.\n\nUse AEGIS from the Desktop/Start menu. Closing all installed AEGIS windows stops its local service. Start-menu shortcuts also open Help, the tour or Stop AEGIS.\n\nBuilt-in examples work offline; public website scans require Internet. Automated findings do not certify WCAG compliance. The final course report is delivered separately.\n');
const notices=join(payload,'THIRD_PARTY_NOTICES');await mkdir(notices,{recursive:true});
const nodeLicense=join(root,'installer/notices/Node-LICENSE.txt');if(!existsSync(nodeLicense))throw new Error('Node license must be prepared before building.');
await cp(nodeLicense,join(notices,'Node-LICENSE.txt'));
await cp(join(root,'public/fonts'),join(notices,'fonts'),{recursive:true});
if(existsSync(join(dirname(compiler),'License.txt')))await cp(join(dirname(compiler),'License.txt'),join(notices,'Inno-Setup-License.txt'));
const browser=await chromium.launch({executablePath:join(portable,'browsers/chromium-1248/chrome-win64/chrome.exe')});
try{
 const icon=await browser.newPage({viewport:{width:256,height:256}});await icon.goto(new URL('../public/brand/aegis-mark.svg',import.meta.url).href);
 await icon.screenshot({path:join(payload,'aegis-icon.png'),omitBackground:true});
 const credits=await browser.newPage();await credits.goto('chrome://credits');
 await writeFile(join(notices,'Chromium-Credits.html'),await credits.content());
 const creditText=await credits.locator('body').textContent();if(!creditText||creditText.length<10000)throw new Error('Browser notices were not captured.');
 await writeFile(join(notices,'Chromium-Credits.txt'),creditText);
 await credits.goto('chrome://terms');await writeFile(join(notices,'Chromium-Terms.txt'),await credits.locator('body').textContent()||'See chrome://terms in the included browser.');
}finally{await browser.close();}
const packages=[];
async function inventoryPackages(folder){for(const entry of await readdir(folder,{withFileTypes:true})){if(!entry.isDirectory())continue;const p=join(folder,entry.name);if(entry.name.startsWith('@')){await inventoryPackages(p);continue;}if(existsSync(join(p,'package.json'))){const pkg=JSON.parse(await readFile(join(p,'package.json'),'utf8'));packages.push({name:pkg.name,version:pkg.version,license:pkg.license||'See included package notices',path:p.slice(payload.length+1).replaceAll('\\','/')});}if(existsSync(join(p,'node_modules')))await inventoryPackages(join(p,'node_modules'));}}
await inventoryPackages(join(payload,'app/node_modules'));await inventoryPackages(join(payload,'runtime/node_modules'));
await writeFile(join(notices,'Dependencies.json'),JSON.stringify(packages,null,2)+'\n');
await writeFile(join(notices,'README.txt'),'Third-party components retain their own licenses and notices. Dependency folders include original package license files and unmodified JavaScript sources. axe-core source and MPL 2.0 text are in app/node_modules/axe-core. Node notices are in Node-LICENSE.txt. Chromium notices are preserved in Chromium-Credits.html/.txt and Chromium-Terms.txt and remain available through chrome://credits in the included browser. Font OFL notices accompany the font files. AEGIS academic terms do not restrict rights granted by upstream licenses.\n');
const forbidden=['data','logs','reports','sources','.git','app/data','app/logs','app/reports','app/artifacts','app/tmp','app/sources','app/.env'];
for(const name of forbidden)if(existsSync(join(payload,name)))throw new Error('Private or report path in installer payload: '+name);
async function checkPayload(folder){for(const e of await readdir(folder,{withFileTypes:true})){const path=join(folder,e.name);if(e.isSymbolicLink())throw new Error('Payload symlink: '+path);if(e.isDirectory()){if(e.name==='browser-profile')throw new Error('Browser profile in payload: '+path);await checkPayload(path);}else if(/\.sqlite(?:-(?:wal|shm))?$|\.docx$|\.pdf$/i.test(e.name))throw new Error('Database or course document in payload: '+path);}}
await checkPayload(payload);
console.log(JSON.stringify({payload,output,compiler,packages:packages.length,icon:join(payload,'aegis-icon.png'),privateDataAndReportsExcluded:true}));
