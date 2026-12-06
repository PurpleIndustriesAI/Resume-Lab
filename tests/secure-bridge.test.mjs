import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatch} from '../integration/core-cli.mjs';
import {dispatchExpedient} from '../integration/expedient-bridge.mjs';
const req=(operation,payload={})=>({version:1,requestId:'review_1',operation,payload});
for(const [name,fn] of [['core',dispatch],['expedient',dispatchExpedient]]){
 test(name+' describes supported operations with request identity',()=>{const r=fn(req('describe'));assert.equal(r.requestId,'review_1');assert.equal(r.sideEffects,false);assert.equal(r.status,'OK');});
 test(name+' rejects invalid request identity and version',()=>{for(const r of [{...req('describe'),requestId:'bad id'},{...req('describe'),version:2},{operation:'describe',version:1}])assert.throws(()=>fn(r));});
 test(name+' rejects array and null payload',()=>{for(const payload of [[],null])assert.throws(()=>fn(req('describe',payload)));});
 test(name+' bounds UTF8 bytes rather than character count',()=>{assert.throws(()=>fn(req('describe',{text:'界'.repeat(340000)})));});
 test(name+' denies unsupported actions',()=>{assert.throws(()=>fn(req('submit')));});
}
