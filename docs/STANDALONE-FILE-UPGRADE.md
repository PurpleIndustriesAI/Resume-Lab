# Standalone workspace and offline file processing

## Scope

The standalone browser editor remains local with the existing content security policy, loopback bind, exact route allowlist, and no external uploads. The missing humanizer module route is fixed. The workspace adds responsive navigation, light and dark interface themes, and an inline plain text draft preview. Existing generation, evidence review and export gates remain authoritative. Pending local file reads are invalidated on session clearing or a newer file selection. The preview is not a final visual template render or an ATS approval.

## Run

Use Node.js 22 or later. On a clean authorized checkout run:

```sh
npm test
npm run audit:pii
npm run rust:verify
python scripts/browser-test.py
npm start
```

Open http://127.0.0.1:8787 on the host running the application. Test the actual desktop and mobile editor, both themes, keyboard navigation, draft and approved exports, and clearing while a file read is pending. Verify no external requests. Inspect rendered documents and text extraction independently. Do not bypass administrator restrictions. No GitHub Actions.

## Offline file companion

The optional tools under tools/file-intake are standalone Python CLI tools, not a deployed browser endpoint. Use Python 3.10+ with reviewed dependencies already installed on a private local host. Tested versions: pypdf 5.9.0, Pillow 12.3.0, defusedxml 0.7.1 and pypdfium2 5.8.0; ReportLab 4.4.9 for synthetic tests. These describe the test environment, not a dependency lock or current security certification. Review licenses, vulnerability advisories and pinned hashes before release. Do not automatically install dependencies.

```sh
cd tools/file-intake
python file_tools.py intake original.pdf evidence.txt
python file_tools.py intake original.docx evidence.txt
python file_tools.py intake original.html evidence.txt
python file_tools.py intake certificate.jpg normalized.png
python file_tools.py rasterize reviewed.pdf png-pages --format png --dpi 150
python file_tools.py rasterize reviewed.pdf jpg-pages --format jpg --dpi 150
python -m unittest -v test_file_tools.py
```

Load extracted TXT in Resume Lab evidence intake and compare with the original. Image input is normalized without source metadata; no OCR or factual inference is performed. PDF and DOCX extract selectable text/body only, not embedded objects, image text or all document metadata. For visual export, inspect existing HTML and print to PDF in a trusted local browser, confirm selectable text, then convert reviewed PDF pages to images. Raster copies are not ATS submissions. Use new output paths: existing files are not overwritten. Incomplete rasterization directories are not valid exports.

## Security boundary

Limits: 20 MiB input, 200 KB extracted text, 30 PDF pages, per image and aggregate raster pixel limits, bounded archive entries/expansion, content signature validation, external XML entity denial, DOCX macro and embedded object refusal, metadata stripping and exclusive output creation. No network or shell calls, and no execution of HTML scripts or PDF actions. These are application checks, not a parser sandbox. Malicious input can still exploit dependencies or exhaust resources during parsing. Until dependency review and restricted worker isolation are implemented, use only trusted documents on a private host. Do not place actual evidence in the repository.

## Remaining integration gates

Provide structured career and job forms, full visual preview, direct local file picker for PDF/DOCX/HTML/PNG/JPEG, multiple attachments, drop and paste, bounded cancellation, safe previews, optional reviewed local OCR and complete page export. A parser bridge requires least privilege, strict origin/session authorization, network denial, CPU/memory/time/storage/output limits and cleanup. Keep no-network mode default. Do not send private files to remote models without authorization. In Command Core separately audit the attachment transport, provider capability checks, scoped storage, replay and switching, cancellation and retry. No changes to the official ChatGPT application are possible from this repository.

## Verification and publication

17 offline synthetic tests passed on December 6, including PDF/DOCX/HTML extraction, PNG/JPEG decoding, metadata removal, raster output, malformed input, limits, unsafe archive and XML entity rejection, and exclusive output. Workspace source syntax and synthetic route checks passed in authoring environment. Browser navigation was blocked by administrator policy, direct Git clone by DNS. The branch includes the adapted application and browser tests but has not passed full repository E2E, real applicant processing, or deployment review. See VERIFICATION.md. Preserve the default branch; merge only after authorized verification. Rebuild the package manifest from all tracked files before releasing.
