"""Fictional fixtures only. Run: python -m unittest -v test_file_tools.py"""
import io, tempfile, unittest, zipfile
from pathlib import Path
from PIL import Image, PngImagePlugin
from reportlab.pdfgen import canvas
import file_tools as f

NS='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
def docx(xml=None, extra=None):
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml','<Types/>')
        z.writestr('word/document.xml',xml or f'<w:document xmlns:w="{NS}"><w:body><w:p><w:r><w:t>Example Engineer</w:t></w:r></w:p></w:body></w:document>')
        if extra: z.writestr(*extra)
    return buf.getvalue()

def pdf(text=True, pages=1):
    b=io.BytesIO(); c=canvas.Canvas(b,pagesize=(400,500))
    for i in range(pages):
        if text: c.drawString(35,430,'Example Engineer')
        c.showPage()
    c.save();return b.getvalue()

class Tests(unittest.TestCase):
    def setUp(self): self.d=tempfile.TemporaryDirectory();self.root=Path(self.d.name)
    def tearDown(self): self.d.cleanup()
    def source(self,n,data): p=self.root/n;p.write_bytes(data);return p
    def test_html_inert(self):
        data=b'<html><head><script>SECRET</script></head><body><h1>Example Engineer</h1><iframe src="https://invalid.example">IGNORE</iframe><p>AWS</p></body></html>'
        self.assertEqual(f.extract_html(data),'Example Engineer\nAWS')
    def test_html_invalid(self):
        with self.assertRaises(ValueError): f.extract_html(b'not HTML')
    def test_docx(self): self.assertEqual(f.extract_docx(docx()),'Example Engineer')
    def test_docx_traversal(self):
        with self.assertRaises(ValueError): f.extract_docx(docx(extra=('../bad','a')))
    def test_docx_embedded(self):
        with self.assertRaises(ValueError): f.extract_docx(docx(extra=('word/embeddings/object.bin','a')))
    def test_docx_entity(self):
        with self.assertRaises(Exception): f.extract_docx(docx(xml='<!DOCTYPE x [<!ENTITY a SYSTEM "file:///etc/passwd">]><x>&a;</x>'))
    def test_pdf(self): self.assertIn('Example Engineer',f.extract_pdf(pdf()))
    def test_pdf_scan(self):
        with self.assertRaises(ValueError): f.extract_pdf(pdf(False))
    def test_pdf_bad(self):
        with self.assertRaises(ValueError): f.extract_pdf(b'not pdf')
    def test_pdf_limit(self):
        with self.assertRaises(ValueError): f.extract_pdf(pdf(pages=31))
    def test_png_metadata(self):
        buf=io.BytesIO();meta=PngImagePlugin.PngInfo();meta.add_text('Comment','private');Image.new('RGB',(16,12)).save(buf,format='PNG',pnginfo=meta)
        path=self.source('a.png',buf.getvalue());out=self.root/'normalized.png'; f.intake(path,out)
        with Image.open(out) as im: self.assertEqual(im.size,(16,12));self.assertNotIn('Comment',im.info)
    def test_jpeg(self):
        b=io.BytesIO();Image.new('RGB',(16,12)).save(b,format='JPEG');self.assertEqual(f.safe_image(b.getvalue(),'.jpg').size,(16,12))
    def test_mismatch(self):
        b=io.BytesIO();Image.new('RGB',(16,12)).save(b,format='PNG')
        with self.assertRaises(Exception): f.safe_image(b.getvalue(),'.jpg')
    def test_no_overwrite(self):
        path=self.source('a.html',b'<p>Example</p>');out=self.source('out.txt',b'preserve')
        with self.assertRaises(FileExistsError):f.intake(path,out)
        self.assertEqual(out.read_bytes(),b'preserve')
    def test_output_formats(self):
        path=self.source('a.pdf',pdf(pages=2))
        for fmt,expected in [('png','PNG'),('jpg','JPEG')]:
            out=self.root/fmt;result=f.rasterize(path,out,fmt,150);self.assertEqual(result['pages'],2)
            for image in sorted(out.iterdir()):
                with Image.open(image) as im: self.assertEqual(im.format,expected);self.assertGreater(im.width,0)
    def test_text_limit(self):
        with self.assertRaises(ValueError):f.bounded_text('a'*(f.MAX_TEXT+1))
    def test_input_extension(self):
        p=self.source('fake.exe',b'hello')
        with self.assertRaises(ValueError):f.intake(p,self.root/'out.txt')
if __name__=='__main__':unittest.main()
