import test from 'node:test';import assert from 'node:assert/strict';import {designs,selectDesign,contrast} from '../public/design-catalog.mjs';
test('60 unique designs',()=>{assert.equal(designs.length,60);assert.equal(new Set(designs.map(d=>d.id)).size,60)});
for(const d of designs)test(d.id+' text contrast',()=>{assert.ok(contrast(d.bg,d.fg)>=4.5);assert.ok(d.target&&d.rationale)});
test('ATS channel forces plain design',()=>assert.equal(selectDesign('violet-arc','ats').id,'ats-classic'));
test('unknown selection rejected',()=>assert.throws(()=>selectDesign('bad')));
