"""Offline document intake and PDF page rasterization. No network or shell calls."""
import argparse
import io
import json
import re
import sys
import warnings
import zipfile
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath

MAX_FILE = 20 * 1024 * 1024
MAX_TEXT = 200_000  # UTF-8 bytes, matching the existing browser intake cap.
MAX_PAGES = 30
MAX_PIXELS = 16_000_000
MAX_TOTAL_PIXELS = 100_000_000
MAX_ZIP = 60 * 1024 * 1024
MAX_ENTRIES = 1024


def read_input(path):
    with Path(path).open('rb') as f:
        data = f.read(MAX_FILE + 1)
    if not data or len(data) > MAX_FILE:
        raise ValueError('Empty input or file exceeds 20 MiB')
    return data


def bounded_text(text):
    # Preserve legitimate script formatting and directional characters for review.
    if len(text.encode('utf-8')) > MAX_TEXT:
        raise ValueError('Extracted text exceeds 200 KB; split the document locally')
    if not text.strip():
        raise ValueError('No selectable text found; manual transcription or reviewed local OCR required')
    return text


class PlainHTML(HTMLParser):
    SKIP = {'script','style','iframe','object','embed','template','head','svg','math','noscript'}
    BLOCK = {'p','div','section','article','header','footer','li','br','h1','h2','h3','h4','h5','h6','tr','td','th'}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.hidden = []
    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            if tag != 'embed': self.hidden.append(tag)
        elif not self.hidden and tag in self.BLOCK:
            self.parts.append('\n')
    def handle_startendtag(self, tag, attrs):
        if tag in self.BLOCK and not self.hidden: self.parts.append('\n')
    def handle_endtag(self, tag):
        if self.hidden:
            if self.hidden[-1] == tag: self.hidden.pop()
        elif tag in self.BLOCK: self.parts.append('\n')
    def handle_data(self, data):
        if not self.hidden: self.parts.append(data)


def extract_html(data):
    if len(data) > 2_000_000: raise ValueError('HTML exceeds 2 MB')
    source = data.decode('utf-8-sig', errors='strict')
    if not re.search(r'<(?:!doctype\s+html|html\b|body\b|p\b|div\b|h[1-6]\b|section\b)', source, re.I):
        raise ValueError('No supported HTML document structure detected')
    parser = PlainHTML(); parser.feed(source); parser.close()
    return bounded_text('\n'.join(line.strip() for line in ''.join(parser.parts).splitlines() if line.strip()))


def extract_docx(data):
    from defusedxml import ElementTree as ET
    if not data.startswith(b'PK\x03\x04'): raise ValueError('Invalid DOCX signature')
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        entries = z.infolist()
        if len(entries) > MAX_ENTRIES or sum(e.file_size for e in entries) > MAX_ZIP:
            raise ValueError('DOCX archive exceeds processing limits')
        names = set()
        for e in entries:
            p = PurePosixPath(e.filename)
            if p.is_absolute() or '..' in p.parts or '\\' in e.filename or e.filename in names or e.flag_bits & 1:
                raise ValueError('Unsafe, duplicate or encrypted archive entry')
            names.add(e.filename)
            if e.file_size > 10_000_000 or (e.file_size > 1_000_000 and e.file_size > 300 * max(1,e.compress_size)):
                raise ValueError('Archive expansion exceeds limits')
            if 'vbaproject' in e.filename.lower() or e.filename.lower().startswith('word/embeddings/'):
                raise ValueError('Macro or embedded object not accepted')
        if not {'[Content_Types].xml','word/document.xml'} <= names:
            raise ValueError('Required DOCX parts missing')
        ns = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
        root = ET.fromstring(z.read('word/document.xml'), forbid_dtd=True, forbid_entities=True, forbid_external=True)
        if root.tag != ns+'document': raise ValueError('Unexpected DOCX document root')
        lines=[]
        for p in root.iter(ns+'p'):
            line=''.join(n.text or '' if n.tag==ns+'t' else '\t' if n.tag==ns+'tab' else '\n' if n.tag==ns+'br' else '' for n in p.iter())
            lines.append(line)
        return bounded_text('\n'.join(lines))


def extract_pdf(data):
    from pypdf import PdfReader
    if not data.startswith(b'%PDF-'): raise ValueError('Invalid PDF signature')
    reader=PdfReader(io.BytesIO(data),strict=True)
    if reader.is_encrypted: raise ValueError('Encrypted PDF not accepted')
    if len(reader.pages)>MAX_PAGES: raise ValueError('PDF exceeds 30 pages')
    parts=[]; count=0
    for page in reader.pages:
        content=page.get_contents()
        if content is not None and len(content.get_data())>10_000_000: raise ValueError('PDF page content exceeds limit')
        text=page.extract_text() or ''
        count+=len(text.encode('utf-8'))
        if count>MAX_TEXT: raise ValueError('Extracted text exceeds limit')
        parts.append(text)
    return bounded_text('\n'.join(parts))


def safe_image(data, ext):
    from PIL import Image, ImageOps
    Image.MAX_IMAGE_PIXELS=MAX_PIXELS
    expected='PNG' if ext=='.png' else 'JPEG'
    with warnings.catch_warnings():
        warnings.simplefilter('error', Image.DecompressionBombWarning)
        with Image.open(io.BytesIO(data),formats=[expected]) as src:
            if src.format!=expected or getattr(src,'n_frames',1)!=1 or src.width*src.height>MAX_PIXELS:
                raise ValueError('Unexpected format, animated image or excessive dimensions')
            src.verify()
        with Image.open(io.BytesIO(data),formats=[expected]) as src:
            src.load(); oriented=ImageOps.exif_transpose(src)
            # Copy pixels only. Never carry source EXIF, text chunks or ICC data.
            rgb=Image.new('RGB',oriented.size,'white')
            rgba=oriented.convert('RGBA');rgb.paste(rgba,mask=rgba.getchannel('A'))
            return rgb


def write_new(path, data):
    with Path(path).open('xb') as f: f.write(data)


def intake(source, output):
    data=read_input(source); ext=Path(source).suffix.lower()
    if ext in {'.png','.jpg','.jpeg'}:
        if Path(output).suffix.lower()!='.png': raise ValueError('Image intake output must be PNG')
        buf=io.BytesIO(); safe_image(data,ext).save(buf,format='PNG'); write_new(output,buf.getvalue())
        return {'status':'image-review-required','note':'Pixels normalized; no OCR or factual inference performed.'}
    if Path(output).suffix.lower()!='.txt': raise ValueError('Document intake output must be TXT')
    if ext=='.pdf': text=extract_pdf(data)
    elif ext=='.docx': text=extract_docx(data)
    elif ext in {'.html','.htm'}: text=extract_html(data)
    elif ext in {'.txt','.md','.csv','.json'}: text=bounded_text(data.decode('utf-8-sig'))
    else: raise ValueError('Unsupported input extension')
    write_new(output,text.encode('utf-8'))
    return {'status':'text-review-required','note':'Check extracted text against the original before approving evidence.'}


def rasterize(source, output, fmt, dpi):
    from pypdf import PdfReader
    import pypdfium2 as pdfium
    data=read_input(source)
    if Path(source).suffix.lower()!='.pdf' or not data.startswith(b'%PDF-'): raise ValueError('PDF required')
    if dpi not in (96,150,200,300): raise ValueError('Unsupported resolution')
    reader=PdfReader(io.BytesIO(data),strict=True)
    if reader.is_encrypted or not 1<=len(reader.pages)<=MAX_PAGES: raise ValueError('Encrypted PDF or page count outside limits')
    # Refuse all oversized pages before creating output.
    scale=dpi/72
    with pdfium.PdfDocument(data) as pdf:
        total_pixels=0
        for page in pdf:
            try:
                w,h=page.get_size()
                pixels=(w*scale+1)*(h*scale+1)
                if w<=0 or h<=0 or pixels>MAX_PIXELS: raise ValueError('PDF page exceeds pixel limit')
                total_pixels+=pixels
                if total_pixels>MAX_TOTAL_PIXELS: raise ValueError('PDF exceeds total raster pixel limit')
            finally: page.close()
        out=Path(output);out.mkdir(mode=0o700,parents=False,exist_ok=False)
        for i in range(len(pdf)):
            page=pdf[i]
            try:
                bitmap=page.render(scale=scale)
                try:
                    im=bitmap.to_pil().convert('RGB');buf=io.BytesIO(); im.save(buf,format='PNG' if fmt=='png' else 'JPEG',**({} if fmt=='png' else {'quality':94,'subsampling':0}))
                    write_new(out/f'page-{i+1:02d}.{fmt}',buf.getvalue())
                finally: bitmap.close()
            finally: page.close()
    return {'status':'rendered-review-required','pages':len(reader.pages),'format':fmt,'note':'Raster images are visual copies, not ATS submissions.'}


def main():
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='cmd',required=True)
    a=sub.add_parser('intake');a.add_argument('source');a.add_argument('output')
    b=sub.add_parser('rasterize');b.add_argument('source');b.add_argument('output');b.add_argument('--format',choices=['png','jpg'],default='png');b.add_argument('--dpi',type=int,choices=[96,150,200,300],default=150)
    args=p.parse_args()
    try:
        result=intake(args.source,args.output) if args.cmd=='intake' else rasterize(args.source,args.output,args.format,args.dpi)
        print(json.dumps(result))
    except Exception as e:
        # Avoid printing sensitive input, paths or arbitrary parser error strings.
        print(json.dumps({'status':'failed','error':type(e).__name__,'note':'Input refused or processing failed. Inspect format, limits and output path locally.'}),file=sys.stderr);return 1
    return 0
if __name__=='__main__': sys.exit(main())
