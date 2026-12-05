// Advisory workflow helper. All evidence is reviewed by a human; no model or network calls.
export function interviewQuestions(matrix,limit=8){
 if(!Array.isArray(matrix)||!Number.isInteger(limit)||limit<1||limit>30)throw Error('Invalid interview input');
 return [...matrix].filter(x=>typeof x.term==='string'&&typeof x.credit==='number'&&x.credit<1).sort((a,b)=>(a.kind==='mandatory'?0:1)-(b.kind==='mandatory'?0:1)||a.credit-b.credit).slice(0,limit).map(x=>({requirementId:x.id,term:x.term,prompt:`Have you used ${x.term} directly, in a related task, or in training? Describe the situation, your individual action, tools and any result you can substantiate. If not, say not yet. Do not disclose restricted information.`,evidence:['source or project','personal contribution','date or duration','result if measured','permission to disclose']}));
}
export function nextStep({score,gateStatus,reasons=[],iteration=0,maxIterations=4,threshold=90,newEvidence=false,humanApproved=false}={}){
 if(!Number.isInteger(iteration)||iteration<0||!Number.isInteger(maxIterations)||maxIterations<1||maxIterations>10||!Number.isFinite(threshold)||threshold<0||threshold>100)throw Error('Invalid review settings');
 if(reasons.length||gateStatus!=='PASS'||!Number.isFinite(score)||score<0||score>100)return {state:'review-only',reason:'Unresolved verification or eligibility; provide honest draft and gap advice.'};
 if(score>=threshold)return {state:humanApproved?'approved':'awaiting-human',reason:'Internal threshold met; no submission authority implied.'};
 if(iteration>=maxIterations||!newEvidence)return {state:'review-only',reason:'Stop at evidence ceiling; provide recommendations, not inflated scores.'};
 return {state:'revise',reason:'New approved evidence available; regenerate and independently reassess.'};
}
