from pathlib import Path
import json
import re
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Flowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject, TextStringObject

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'output' / 'pdf'
OUT.mkdir(parents=True, exist_ok=True)
TEAM = json.loads((ROOT / 'docs/team.json').read_text(encoding='utf-8'))
VERSION = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
pdfmetrics.registerFont(TTFont('Body', 'C:/Windows/Fonts/segoeui.ttf'))
pdfmetrics.registerFont(TTFont('Strong', 'C:/Windows/Fonts/segoeuib.ttf'))
INK, GREEN, MUTED, LINE = [HexColor(value) for value in ['#172b38', '#005e52', '#465c69', '#c7d1d1']]
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='TextBody', fontName='Body', fontSize=10, leading=14.5, textColor=INK, spaceAfter=10))
styles.add(ParagraphStyle(name='TitleBlock', fontName='Strong', fontSize=26, leading=31, textColor=INK, spaceAfter=15))
styles.add(ParagraphStyle(name='SectionBlock', fontName='Strong', fontSize=14, leading=19, textColor=GREEN, spaceBefore=12, spaceAfter=9))
styles.add(ParagraphStyle(name='CellBody', fontName='Body', fontSize=9, leading=12.5, textColor=INK))
styles.add(ParagraphStyle(name='SmallBody', fontName='Body', fontSize=8, leading=11, textColor=MUTED, spaceAfter=8))

PAGES = [
('Project and delivery', [
 ('p', 'SDS-09 is a local accessibility audit and remediation platform for SEN0421. It supports public static page audits, preserved findings, human review records, local correction, limited crawling and saved evidence export.'),
 ('h', 'Delivered scope'),
 ('p', 'Release ' + VERSION + ' combines a WCAG 2.1 A/AA rule engine with contrast samples, accessible-name/ARIA explanations, image context and bounded keyboard observations. Findings preserve selectors, HTML and incomplete checks. SQLite history survives restart. Only a reviewed existing language-tag format is automatically corrected in an isolated offline copy.'),
 ('h', 'SDLC evidence'),
 ('p', 'The delivery connects requirements, design, implementation, verification and handoff to identifiable files and executable checks.<super>1</super> The project brief defines the topic; SCOPE.md and ROADMAP.md define bounded requirements because the brief lists no detailed outputs. The acceptance matrix links all 14 stages to implementation and evidence.'),
 ('h', 'Team and proposed responsibility allocation'),
 ('table', [['Member', 'Student ID', 'Proposed responsibility']] + [[m['name'], m['studentId'], m['role']] for m in TEAM['members']], [111, 91, 305]),
 ('p', 'Team leader: İbrahim Mutlu, 2200005270. This allocation is for team confirmation. It does not attribute observed authorship, completed member work or measured performance. The existing R01 remains the separate progress record for stages 1-9; this technical report creates no new peer assessment.')]),
('Architecture and trust boundaries', [
 ('diagram',),
 ('p', 'The English interface talks to a localhost Express API. One scan, crawl or local-copy job runs at a time. Every public request and redirect uses validated DNS and a pinned destination socket; the browser receives intercepted responses instead of an unchecked network continuation.'),
 ('table', [['Boundary', 'Implementation and purpose'],
 ['Static loader', 'Author scripts, frames, workers, signed-in states and unsafe resources are excluded. Blocked resources retain partial-result evidence.'],
 ['Audit modules', 'axe results remain distinct from bounded contrast, semantics, image, keyboard and remediation observations.'],
 ['Offline copy', 'Only supplied HTML loads; external requests and active content are restricted. Baseline, applied and current evidence stay separate.'],
 ['Saved export', 'One read transaction snapshots original audit, saved human records and up to 20 recent copies. Escaped static HTML loads no scripts or external assets.']], [110, 397]),
 ('h', 'Storage and limits'),
 ('p', 'SQLite schema 4 adds scans, human reviews, local copies and crawls through additive transactions. Original audit JSON is immutable. Conditional revisions reject stale review/copy writes; newer unsupported schemas are refused. Startup marks unfinished crawl queues Interrupted.'),
 ('p', 'Per page: 40 requests, 2 MiB response, 10 MiB total, four redirects per resource and a 30-second deadline. A crawl allows 1-10 attempts, depth 0-2, 200 links per page, 1,000 candidates, 200 requests, 50 MiB and 120 seconds. A local job allows 2 MiB HTML/version, 128 KiB patch and 30 seconds. Exports reject output above 16 MiB.'),
 ('small', 'Module responsibilities and the complete data flow are documented in ARCHITECTURE.md. Use one application instance per database; external deployment is outside this design.')]),
('Standards traceability', [
 ('p', 'The implemented target is WCAG 2.1 Level AA, including Level A. Engine tags select WCAG 2.0/2.1 A/AA rules. Supporting observations and a human checklist extend the evidence without converting incomplete or unperformed checks into passes.'),
 ('table', [['Criteria', 'Implemented evidence', 'Human interpretation'],
 ['1.1.1', 'Image findings and declared context.', 'Equivalent meaning and purpose.'],
 ['1.3.1 / 3.3.2 / 4.1.2', 'Label, name, role and state explanations.', 'Actual relationships and announcements.'],
 ['1.4.3', 'Exact ratios, text-size boundaries and uncertain samples.', 'Composition and exceptions.'],
 ['1.4.10', '320/390/768/1440 px application checks.', 'Zoom, users and untested states.'],
 ['2.1.1 / 2.1.2', 'Bounded traversal and possible-trap evidence.', 'Control activation and usable exits.'],
 ['2.4.3 / 2.4.7', 'Sequence, focus styles, bounds and overlap signals.', 'Logical order and perceived focus.'],
 ['3.1.1', 'Language finding and narrow format correction.', 'Actual language of the content.'],
 ['4.1.3', 'Status/alert semantics and review instructions.', 'Real assistive technology announcements.']], [92, 228, 187]),
 ('h', 'Edition boundaries'),
 ('p', 'ISO/IEC 40500 editions adopting WCAG 2.0 and WCAG 2.2 differ from the chosen WCAG 2.1 target. The application does not claim complete WCAG 2.2 coverage, ISO certification, legal compliance or certified adherence to an SDLC process standard.'),
 ('h', 'Primary references'),
 ('small', '[1] W3C. WCAG 2.1. https://www.w3.org/TR/WCAG21/'),
 ('small', '[2] ISO. ISO/IEC 40500 edition adopting WCAG 2.0. https://www.iso.org/standard/58625.html'),
 ('link', '[3] W3C. Confirmation of the ISO edition adopting WCAG 2.2 (primary source).', 'https://www.w3.org/news/2025/web-content-accessibility-guidelines-wcag-2-2-approved-as-iso-iec-international-standard/')]),
('Verification and reproducible outcomes', [
 ('p', 'The automated verification suite contains 56 tests, with TypeScript checking. Delivered logs identify the executed release and results. A fresh application installation constructs new node_modules from the lockfile and runs service tests, interface scenarios, keyboard regression and the controlled delivery demonstration.'),
 ('table', [['Area', 'Evidence retained'],
 ['Network and failures', 'Public/private/mixed DNS, pinned sockets, redirects/resources, budgets, deadlines, cancellation and competing-job rejection.'],
 ['Persistence', 'Byte-preserved audit JSON, additive migrations, failed rollback, newer-schema rejection and restart records.'],
 ['Human records', 'Seven untested defaults; explicit observations for completed states; revision conflicts and draft recovery.'],
 ['Copies and export', 'Offline active-content/resource blocking; selected edit, exact undo/rescan; hostile evidence as text; current saved export and size limits.'],
 ['Application controls', 'Six fixtures and integrated workflows; automated keyboard journeys at 1440/320 px and additional 390/768 px layouts.'],
 ['Startup', 'Invalid/occupied ports, unusable/newer storage, absent Chromium, no false saved failures and history after restart.']], [111, 396]),
 ('h', 'Controlled demonstration'),
 ('p', 'npm.cmd run demo:delivery uses an in-memory store and controlled pinned transport. Known issues produce five rule violations; the corrected fixture produces zero. The offline language-format example produces six before, five applied and six after undo/rescan. The crawl saves two pages, records one HTTP 503 failure, deduplicates a link and excludes an outside-origin link.'),
 ('p', 'The demonstration asserts that human checklists remain untested. Counts concern these fixtures and engine settings. They do not measure arbitrary live websites. JSON, static HTML, local HTML/patch, crawl data and a result summary are included as repeatable evidence.')]),
('Operation and demonstration workflow', [
 ('h', 'Installation and history'),
 ('p', 'Extract the source archive into a new folder. Use Node.js 24.12+, npm.cmd ci, npm.cmd run setup and npm.cmd start, or Start.cmd. Open the printed local address. Keep one instance per database. Stop the application and back up the entire data folder, including WAL/SHM files, before migration or transfer.'),
 ('h', 'Review workflow'),
 ('p', 'Choose a fixture or supported public URL and start an audit. Read rendering scope and partial flags, then inspect violations, incomplete findings and filters. Expand contrast, image and keyboard evidence. Use Saved audits to reopen original records; legacy missing fields are identified without rewriting their evidence.'),
 ('p', 'In Human verification checklist, save actual observations. Leave unperformed checks Not tested. Pass/Fail requires reviewer, environment, notes, evidence and performed confirmation. Unsaved drafts do not survive reload. References are text, not uploaded or independently verified.'),
 ('h', 'Selected correction and export'),
 ('p', 'For Remediation preview examples, inspect and select the reviewed language-format correction, create a local copy, compare baseline/applied/current counts and download the patch. Undo and rescan to restore current evidence. External websites and original source files are not edited.'),
 ('p', 'Save human observations before JSON/HTML export. The saved snapshot includes all original findings and current saved review/copy data; interface filters and unsaved notes are excluded. Browser printing is available from the static report. PDF tagging and assistive technology behavior are not certified.'),
 ('h', 'Classroom sequence'),
 ('p', 'Show known issues versus the corrected fixture; inspect contrast/semantics/keyboard uncertainty; perform the language-format copy and undo; save an untested note; reload history and export. Use the controlled demonstration for repeatable crawl failures and deduplication. DEMO.md and USER_GUIDE.md provide exact controls and expected outcomes.')]),
('Acceptance, limits and handoff', [
 ('table', [['SDLC stage', 'Reviewable deliverables'],
 ['Requirements', 'Project brief reference, scope, roadmap and bounded acceptance matrix.'],
 ['Design', 'Module/data-flow architecture, request trust boundaries and versioned storage.'],
 ['Implementation', 'Application source, six fixtures, human review workflow and local remediation.'],
 ['Verification', '56 tests, UI/keyboard evidence, fresh application installation and controlled demo.'],
 ['Delivery', 'Guides, standards mapping, limitations, report, source archive and file hashes.']], [112, 395]),
 ('h', 'Unresolved validation'),
 ('p', 'Real human keyboard usability and NVDA/VoiceOver sessions remain unperformed. Static loading excludes dynamic/authenticated states; bounded samples are not full-site coverage. Contextual image meaning, complex contrast and actual announcements require review. Only the supported existing language-tag format is corrected automatically.'),
 ('p', 'Successful installation uses explicitly recorded npm/browser download caches. An earlier empty-cache npm install downloaded all locked packages, but a separate browser download was interrupted after slow progress. A successful cold-browser download, fresh operating system and non-Windows verification are not claimed. Node SQLite remains experimental.'),
 ('h', 'Handoff and responsibilities'),
 ('p', 'The ZIP contains the source archive, user/design/standards documents, actual test evidence, demonstration outputs and this technical report. Each file has a size and SHA-256 manifest entry; the archive has a separate checksum. Acceptance is the project evidence review, not an instructor grade or certification.'),
 ('p', 'Team responsibilities remain proposed until confirmed by the members. Existing R01 keeps its original stage 1-9 coverage and illustrative assessment. This report describes the delivered system without a new progress-report sequence entry or invented contribution claims. Future work should prioritize real assistive technology sessions and independently observed team evidence.')])
]

class Diagram(Flowable):
    def __init__(self):
        super().__init__()
        self.width, self.height = 507, 111
    def draw(self):
        c = self.canv
        for x, label in [(0, 'Local interface'), (174, 'Express API'), (348, 'Audit / copies')]:
            c.setFillColor(HexColor('#edf3ef')); c.setStrokeColor(LINE)
            c.roundRect(x, 59, 159, 39, 4, fill=1, stroke=1)
            c.setFillColor(INK); c.setFont('Strong', 10); c.drawCentredString(x+79.5, 74, label)
        for x in [159,333]:
            c.setStrokeColor(GREEN); c.line(x+2,78,x+13,78); c.line(x+9,81,x+13,78);c.line(x+9,75,x+13,78)
        c.setFillColor(GREEN);c.roundRect(174,3,159,35,4,fill=1,stroke=0)
        c.setFillColor(white);c.setFont('Strong',10);c.drawCentredString(253.5,17,'SQLite + saved export')
        c.setStrokeColor(GREEN);c.line(253.5,59,253.5,38)

def para(text, style='TextBody'):
    safe = escape(text).replace('&lt;super&gt;', '<super>').replace('&lt;/super&gt;', '</super>')
    return Paragraph(safe, styles[style])

def page_frame(c, doc):
    c.setStrokeColor(LINE);c.line(44,794,551,794)
    c.setFillColor(GREEN);c.setFont('Strong',9);c.drawString(44,807,'SDS-09 / SEN0421')
    c.setFillColor(MUTED);c.setFont('Body',8);c.drawRightString(551,807,'Technical course report | Release '+VERSION)
    c.line(44,40,551,40);c.drawString(44,25,'Automated evidence with explicit human-review limits')
    c.drawRightString(551,25,f'{doc.page} / {len(PAGES)}')
    if doc.page == 1:
        note=para('1. Instructor requirement: assessment reflects SDLC stage achievement, adherence to standards and the distribution of work within the team.', 'SmallBody')
        _,h=note.wrap(507,40);note.drawOn(c,44,51)

story=[]
md=['# SDS-09 Technical Course Report', '', 'Course SEN0421 | Release '+VERSION, '']
for index,(title,blocks) in enumerate(PAGES):
    story.append(para(title,'TitleBlock'));md.extend(['## '+title,''])
    for block in blocks:
        kind=block[0]
        if kind in ['p','h','small']:
            story.append(para(block[1], {'p':'TextBody','h':'SectionBlock','small':'SmallBody'}[kind]))
            md.extend([('### ' if kind=='h' else '')+block[1].replace('<super>1</super>','[^1]'),''])
        elif kind=='diagram': story.extend([Diagram(),Spacer(1,7)])
        elif kind=='link':
            story.append(Paragraph('<link href="'+escape(block[2])+'">'+escape(block[1])+'</link>',styles['SmallBody']))
            md.extend(['['+block[1]+']('+block[2]+')',''])
        else:
            rows,widths=block[1],block[2]
            table=Table([[para(cell,'CellBody') for cell in row] for row in rows],colWidths=widths,repeatRows=1,hAlign='LEFT')
            table.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),HexColor('#e5eee9')),('GRID',(0,0),(-1,-1),0.5,LINE),('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8)]))
            story.extend([table,Spacer(1,10)])
            md.extend(['| '+' | '.join(rows[0])+' |','| '+' | '.join(['---']*len(rows[0]))+' |']+['| '+' | '.join(row)+' |' for row in rows[1:]]+[''])
    if index<len(PAGES)-1:story.append(PageBreak())
scratch=ROOT/'tmp'/'pdfs';scratch.mkdir(parents=True,exist_ok=True)
draft=scratch/'course-report-draft.pdf'
doc=SimpleDocTemplate(str(draft),pagesize=A4,leftMargin=44,rightMargin=44,topMargin=61,bottomMargin=88)
doc.build(story,onFirstPage=page_frame,onLaterPages=page_frame)
reader=PdfReader(draft);assert len(reader.pages)==len(PAGES),f'Unexpected page count: {len(reader.pages)}'
writer=PdfWriter();writer.append_pages_from_reader(reader)
writer.add_metadata({'/Title':'SDS-09 Technical Course Report','/Author':'SDS-09 Team','/Subject':'SEN0421 implementation and delivery evidence'})
writer._root_object[NameObject('/Lang')]=TextStringObject('en')
pdf=OUT/'SDS-09_Technical_Course_Report.pdf'
with pdf.open('wb') as stream:writer.write(stream)
md.extend(['[^1]: Instructor requirement: assessment reflects SDLC stage achievement, adherence to standards and the distribution of work within the team.',''])
(OUT/'SDS-09_Technical_Course_Report.md').write_text('\n'.join(md)+'\n',encoding='utf-8')
result=PdfReader(pdf)
assert '/CreationDate' not in result.metadata and '/ModDate' not in result.metadata
text='\n'.join(page.extract_text() for page in result.pages)
assert all(member['name'] in text and member['studentId'] in text for member in TEAM['members'])
assert not re.search(r'\b20\d{2}[-/]\d|October|Daily at|Europe/Istanbul',text)
print(json.dumps({'pdf':str(pdf),'pages':len(result.pages),'metadataDates':False,'language':'en'}))
