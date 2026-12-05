import {test} from 'node:test';import assert from 'node:assert/strict';import {docx,escapeXml} from '../public/export.mjs';
test('document is a ZIP package and XML special characters are escaped',()=>{const bytes=docx('Sample Applicant\nPROFESSIONAL SUMMARY\nC++ & <script>');assert.equal(new DataView(bytes.buffer).getUint32(0,true),0x04034b50);const text=new TextDecoder().decode(bytes);assert(text.includes('C++ &amp; &lt;script&gt;'));assert(!text.includes('TargetMode="External"'));});
test('metadata free deterministic export',()=>{assert.deepEqual(docx('Example'),docx('Example'));});
test('invalid or oversized document rejected',()=>{assert.throws(()=>docx('x','other'));assert.throws(()=>docx('x'.repeat(200001)));});
test('XML invalid controls stripped and Unicode retained',()=>assert.equal(escapeXml('A\u0000é 中文'), 'Aé 中文'));
