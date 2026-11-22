from pathlib import Path, PurePosixPath
import argparse
import hashlib
import json
import zipfile

ROOT = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--candidate', action='store_true')
args = parser.parse_args()
VERSION = json.loads((ROOT/'package.json').read_text(encoding='utf-8'))['version']
def read_json(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))
def digest(data):
    return hashlib.sha256(data).hexdigest()
def require(condition, message):
    if not condition:
        raise ValueError(message)

progress = read_json(ROOT/'docs/progress.json')
require(all(s['status']=='completed' for s in progress['stages'] if s['id']<14), 'Earlier stage incomplete.')
require(args.candidate or all(s['status']=='completed' for s in progress['stages']), 'Final tracking is incomplete.')
clean = read_json(ROOT/'artifacts/clean-install/result.json')
require(clean['passed'] and clean['version']==VERSION, 'Current-version installation has not passed.')
required_steps = {'npm-ci','browser-setup','verify','ui','regression','delivery-demo'}
passed_steps = {s['name'] for s in clean['steps'] if s['exitCode']==0}
require(required_steps <= passed_steps, 'Missing installation gate.')
proof = read_json(ROOT/'artifacts/stage14-release-validation.json')
require(proof['passed'], 'Final source release validation failed.')
source = ROOT/'artifacts'/f'SDS-09-{VERSION}.tar.gz'
require(digest(source.read_bytes())==proof['sha256'], 'Source archive changed after validation.')
pdf = ROOT/'output/pdf/SDS-09_Technical_Course_Report.pdf'
pdf_check = read_json(ROOT/'artifacts/stage14-pdf-check.json')
require(pdf_check['passed'] and pdf_check['pagesInspected']==6 and pdf_check['sha256']==digest(pdf.read_bytes()), 'PDF inspection is missing or stale.')
preservation = read_json(ROOT/'artifacts/stage14-preservation.json')
require(preservation['passed'], 'Preservation check failed.')
installed = Path(clean['workspace'])/'SDS-09'
demo = read_json(installed/'artifacts/delivery-demo/result.json')
regression = read_json(installed/'artifacts/stage13/result.json')
require(demo['passed'] and not demo['humanChecksPerformed'] and regression['passed'], 'Demo or regression evidence failed.')

files = {}
def add(name, path):
    path=Path(path)
    require(path.is_file() and not path.is_symlink(), f'Invalid input: {path}')
    require(name not in files, f'Duplicate input: {name}')
    require(not any(part in {'data','node_modules','.git','sources','.env'} for part in PurePosixPath(name).parts), f'Excluded path: {name}')
    require(not name.endswith(('.sqlite','.sqlite-wal','.sqlite-shm')), f'Database included: {name}')
    files[name]=path.read_bytes()

start = f'''# SDS-09 course delivery

Release {VERSION} | SEN0421

1. Read documentation/USER_GUIDE.md and documentation/LIMITATIONS.md.
2. Extract application/SDS-09-{VERSION}.tar.gz into a new folder. Install Node.js 24.12+ and use Start.cmd, or npm ci, npm run setup and npm start. Existing history is not included.
3. Read report/SDS-09_Technical_Course_Report.pdf for the delivered system, SDLC evidence and proposed responsibilities.
4. Inspect documentation/ACCEPTANCE.md and evidence/ for actual checks, cache use and limits.
5. Run npm run demo:delivery in the extracted application for repeatable fixture/crawl/copy evidence.

manifest.json lists all other files with byte lengths and SHA-256. The ZIP has a separate checksum. Source dependencies are locked; Node, installed packages and browser binaries are not bundled.

progress-reports/ preserves the existing R01 for stages 1-9. Its assessment and scope are unchanged. This technical handoff creates no new progress-report ID, score or measured member contribution. Actual human keyboard and screen reader sessions remain unperformed.
'''
files['START_HERE.md']=start.encode('utf-8')
add('application/'+source.name,source)
add('application/'+source.name+'.sha256',Path(str(source)+'.sha256'))
for name in ['USER_GUIDE','ARCHITECTURE','STANDARDS_MAP','TEST_EVIDENCE','LIMITATIONS','DEMO','ACCEPTANCE','DELIVERY','RELEASE','HUMAN_VERIFICATION','LOCAL_REMEDIATION','CRAWLING','AUDIT_EXPORT']:
    add(f'documentation/{name}.md',ROOT/'docs'/f'{name}.md')
for ext in ['pdf','md']:
    add(f'report/SDS-09_Technical_Course_Report.{ext}',ROOT/'output/pdf'/f'SDS-09_Technical_Course_Report.{ext}')
for ext in ['pdf','docx','md']:
    add(f'progress-reports/SDS-09_Progress_Report_R01.{ext}',ROOT/'reports'/f'SDS-09_Progress_Report_R01.{ext}')
for name in ['result.json','verify.log','ui.log','regression.log','delivery-demo.log','npm-ci.log','browser-setup.log']:
    add('evidence/installation/'+name,ROOT/'artifacts/clean-install'/name)
for folder,label in [('clean-install-cold-attempt','cold-browser-attempt'),('clean-install-first-cache-attempt','earlier-test-timeout')]:
    add(f'evidence/earlier-installation/{label}.json',ROOT/'artifacts'/folder/'result.json')
for path in sorted((installed/'artifacts/delivery-demo').iterdir()):
    if path.is_file():add('evidence/demonstration/'+path.name,path)
for name in ['result.json','skip-320.png','local-copy-focus-320.png','error-320.png','responsive-768.png']:
    add('evidence/regression/'+name,installed/'artifacts/stage13'/name)
for name,artifact in [('source-validation','stage14-release-validation'),('pdf-review','stage14-pdf-check'),('preservation','stage14-preservation')]:
    add(f'evidence/{name}.json',ROOT/'artifacts'/f'{artifact}.json')
add('evidence/source-verify.log',ROOT/'artifacts/stage14-verify.log')
manifest={'project':'SDS-09','version':VERSION,'candidate':args.candidate,
          'scope':'Local course handoff; explicit automated evidence and human-validation limits.',
          'files':[{'path':name,'bytes':len(data),'sha256':digest(data)} for name,data in sorted(files.items())]}
files['manifest.json']=(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode('utf-8')
destination=ROOT/('artifacts' if args.candidate else 'delivery')
destination.mkdir(exist_ok=True)
target=destination/('SDS-09_Course_Delivery_Candidate.zip' if args.candidate else 'SDS-09_Course_Delivery.zip')
with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as bundle:
    for name,data in sorted(files.items()):
        info=zipfile.ZipInfo(name,date_time=(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED
        bundle.writestr(info,data)
with zipfile.ZipFile(target) as bundle:
    require(bundle.testzip() is None,'ZIP CRC check failed.')
    require(set(bundle.namelist())==set(files),'ZIP entry set differs.')
    for name,data in files.items():
        require(not PurePosixPath(name).is_absolute() and '..' not in PurePosixPath(name).parts and '\\' not in name,'Unsafe ZIP path.')
        require(bundle.read(name)==data,'ZIP content mismatch: '+name)
    stored=json.loads(bundle.read('manifest.json'))
    for entry in stored['files']:
        data=bundle.read(entry['path']);require(len(data)==entry['bytes'] and digest(data)==entry['sha256'],'Manifest mismatch.')
sha=digest(target.read_bytes())
Path(str(target)+'.sha256').write_text(f'{sha}  {target.name}\n',encoding='ascii')
result={'passed':True,'candidate':args.candidate,'version':VERSION,'archive':str(target),'sha256':sha,
        'files':len(files),'crcVerified':True,'manifestVerified':True,'humanChecksPerformed':False}
(ROOT/'artifacts'/('stage14-candidate-validation.json' if args.candidate else 'stage14-delivery-validation.json')).write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result,indent=2))
