// Original, offline editorial suggestions. Not a detector or provenance tool.
// Conservative English-only transformations; user must approve exact changes.
const rules = Object.freeze([
 ['purpose', /\bin order to\b/g, 'to'],
 ['frequency', /\bon a daily basis\b/g, 'daily'],
 ['frequency-week', /\bon a weekly basis\b/g, 'weekly'],
 ['condition', /\bin the event that\b/g, 'if'],
 ['conciseness', /\bwith the exception of\b/g, 'except for'],
]);
const safeLine = line => /^[\x20-\x7e\u2022\t]+$/u.test(line) && !/(?:https?:|www\.|@|["`'<>]|\b(?:disclos|provenance|attribution|copyright|license|confidential|watermark|certificat|credential|qualification|degree|diploma|award|AI.assisted)\w*\b)/i.test(line);
function validate(text, options){
 if(typeof text!=='string'||text.length>200000)throw Error('Invalid editorial input');
 if(!options||typeof options!=='object'||!Array.isArray(options.protectedTerms??[])||(options.protectedTerms??[]).length>1000||!(options.protectedTerms??[]).every(t=>typeof t==='string'&&t.length<=1000))throw Error('Invalid editorial options');
}
const occurrences=(s,t)=>{let n=0,i=0;while((i=s.indexOf(t,i))!==-1){n++;i++;}return n;};
export function suggestEdits(text, options={}){
 validate(text,options);
 const locale=options.locale??'en';
 if(typeof locale!=='string'||locale.length>60)throw Error('Invalid locale');
 const terms=(options.protectedTerms??[]).filter(Boolean);
 if(!/^en(?:-[a-z0-9]+)*$/i.test(locale))return {suggestions:[],status:'native-review-required',textUnchanged:true};
 const suggestions=[];let offset=0, scanned=0;
 for(const line of text.split(/(?<=\n)/)){
  const body=line.replace(/\r?\n$/,'');
  if(safeLine(body))for(const [rule,re,replacement] of rules){
   for(const m of body.matchAll(re)){
    if(++scanned>200)return {suggestions,status:'review-required',textUnchanged:true};
    const start=offset+m.index,end=start+m[0].length;
    // Only occurrences touching the replaced span can change. Compare a bounded window.
    if(terms.some(t=>{const a=Math.max(0,start-t.length+1),b=Math.min(text.length,end+t.length-1);const before=text.slice(a,b),after=text.slice(a,start)+replacement+text.slice(end,b);return occurrences(before,t)!==occurrences(after,t);}))continue;
    suggestions.push({id:`${rule}:${start}`,rule,start,end,before:m[0],after:replacement});
    if(suggestions.length>=100)return {suggestions,status:'review-required',textUnchanged:true};
   }
  }
  offset+=line.length;
 }
 return {suggestions,status:suggestions.length?'review-required':'no-suggestions',textUnchanged:true};
}
export function applyApprovedEdits(text, ids, options={}){
 if(!Array.isArray(ids)||!ids.length||ids.length>100||new Set(ids).size!==ids.length)throw Error('Explicit unique approval IDs required');
 const allowed=suggestEdits(text,options).suggestions;
 const edits=ids.map(id=>allowed.find(e=>e.id===id));
 if(edits.some(e=>!e))throw Error('Unknown or stale suggestion');
 let out=text, boundary=text.length;
 for(const e of edits.sort((a,b)=>b.start-a.start)){
  if(e.end>boundary||text.slice(e.start,e.end)!==e.before)throw Error('Overlapping or stale edit');
  out=out.slice(0,e.start)+e.after+out.slice(e.end);boundary=e.start;
 }
 if((options.protectedTerms??[]).filter(Boolean).some(t=>occurrences(text,t)!==occurrences(out,t)))throw Error('Protected text changed');
 return {text:out,applied:edits.length,reviewInvalidated:true,requiresFreshAssessment:true};
}
