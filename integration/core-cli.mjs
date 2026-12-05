// stdin/stdout only; no network, subprocesses, persistence or shell interpretation.
import {suggestEdits} from '../public/humanizer.mjs';
import {generate,evaluate} from '../public/engine.mjs';
import {propose,mapTerms} from '../public/intake.mjs';
export function dispatch(req){
 if(req?.version!==1||typeof req.requestId!=='string'||!(/^[a-zA-Z0-9_\-]{1,80}$/).test(req.requestId))throw Error('Invalid envelope');
 const {operation,payload:p={}}=req;let result;
 switch(operation){case 'humanize-preview':result=suggestEdits(p.text,p.options);break;case 'propose':result=propose(p.text,p.kind);break;case 'map':result=mapTerms(p.job,p.profile);break;case 'generate':result=generate(p.job,p.profile);break;case 'evaluate':result=evaluate(p.job,p.profile,p.resume,p.review);break;default:throw Error('Unsupported operation');}
 return {version:1,requestId:req.requestId,status:'OK',result,sideEffects:false};
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){let s='';try{for await(const c of process.stdin){s+=c;if(s.length>1000000)throw Error('Request too large');}process.stdout.write(JSON.stringify(dispatch(JSON.parse(s)))+'\n');}catch{process.stdout.write(JSON.stringify({version:1,status:'ERROR',error:'Invalid or unsupported request',sideEffects:false})+'\n');process.exitCode=1;}}
