import test from 'node:test';import assert from 'node:assert/strict';import {interviewQuestions,nextStep} from '../public/iteration.mjs';
test('mandatory questions first',()=>assert.equal(interviewQuestions([{id:'p',term:'X',kind:'preferred',credit:0},{id:'m',term:'Y',kind:'mandatory',credit:.5}])[0].requirementId,'m'));
test('gate overrides score',()=>assert.equal(nextStep({score:100,gateStatus:'FAIL'}).state,'review-only'));
test('no evidence stops rewrite',()=>assert.equal(nextStep({score:80,gateStatus:'PASS'}).state,'review-only'));
test('new evidence supports revision',()=>assert.equal(nextStep({score:80,gateStatus:'PASS',newEvidence:true}).state,'revise'));
test('iteration cap',()=>assert.equal(nextStep({score:80,gateStatus:'PASS',iteration:4,newEvidence:true}).state,'review-only'));
test('approval required',()=>assert.equal(nextStep({score:95,gateStatus:'PASS'}).state,'awaiting-human'));
test('approved is not submitted',()=>assert.equal(nextStep({score:95,gateStatus:'PASS',humanApproved:true}).state,'approved'));

import {phrase} from '../public/engine.mjs';
test('existing evaluator detects continuous Chinese and Thai lexical signals',()=>{assert.equal(phrase('负责智能体编排和工具调用','智能体编排'),true);assert.equal(phrase('พัฒนาระบบอัตโนมัติ','ระบบอัตโนมัติ'),true);});
