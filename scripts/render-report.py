from pathlib import Path
import importlib.util
import os
import sys
import re
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject

root = Path(__file__).resolve().parent.parent
report_id = sys.argv[1] if len(sys.argv) > 1 else 'R01'
assert re.fullmatch(r'R\d{2,3}', report_id)
stem = root / f'reports/SDS-09_Progress_Report_{report_id}'
pdf = stem.with_suffix('.pdf')
reader = PdfReader(pdf)
writer = PdfWriter()
writer.clone_document_from_reader(reader)
metadata = {key: value for key, value in (reader.metadata or {}).items() if key not in ['/CreationDate', '/ModDate']}
writer.metadata = metadata
writer.root_object.pop(NameObject('/Metadata'), None)
cleaned = root / f'tmp/{report_id.lower()}-metadata-clean.pdf'
writer.write(cleaned)
cleaned.replace(pdf)

renderer_path = Path(os.environ.get('REPORT_RENDERER_PATH', 'render_docx.py')).resolve()
if os.environ.get('PDF_TOOLS_DIR'):
    os.environ['PATH'] = os.environ['PDF_TOOLS_DIR'] + os.pathsep + os.environ['PATH']
spec = importlib.util.spec_from_file_location('document_renderer', renderer_path)
renderer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(renderer)
renderer.convert_to_pdf = lambda *args, **kwargs: (str(pdf), 'Rendered with Microsoft Word; bundled LibreOffice is unavailable on Windows.')
paths = renderer.rasterize(str(stem.with_suffix('.docx')), str(root / f'tmp/{report_id.lower()}-render'), 130, False, False)
reader = PdfReader(pdf)
texts = [page.extract_text() for page in reader.pages]
for index, text in enumerate(texts):
    print(f'Page {index + 1}: {len(text)} characters; {text[:85]!r}')
assert len(paths) == 5
assert '[[FN]]' not in ''.join(texts)
assert 'Instructor reporting requirement' in texts[0]
assert not re.search(r'\b(?:19|20)\d{2}[-/]\d{2}[-/]\d{2}\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\b', ''.join(texts))
assert '/CreationDate' not in (reader.metadata or {}) and '/ModDate' not in (reader.metadata or {})
(root / f'tmp/{report_id.lower()}-pdf-text.txt').write_text('\n\n'.join(texts), encoding='utf-8')
print(f'{report_id}: {len(paths)} pages rendered; no calendar dates or PDF date metadata.')
