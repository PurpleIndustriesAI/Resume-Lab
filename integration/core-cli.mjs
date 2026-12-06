// stdin/stdout only; no network, subprocesses, persistence or shell interpretation.
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {suggestEdits} from '../public/humanizer.mjs';
import {generate,evaluate} from '../public/engine.mjs';
import {propose,mapTerms} from '../public/intake.mjs';
export function dispatch(req){
 if(req?.version!==1||typeof req.requestId!=='string'||!(/^[a-zA-Z0-9_\-]{1,80}$/).test(req.requestId))throw Error('Invalid envelope');
 if(!req || Array.isArray(req) || Buffer.byteLength(JSON.stringify(req),'utf8')>1000000)throw Error('Invalid envelope size');
 const {operation,payload:p={}}=req;let result;
 if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Invalid payload');
 switch(operation){case 'describe':result={name:'violet-relay-resume-lab',version:'0.4.1',operations:['describe','propose','map','generate','evaluate','humanize-preview'],network:false};break;case 'humanize-preview':result=suggestEdits(p.text,p.options);break;case 'propose':result=propose(p.text,p.kind);break;case 'map':result=mapTerms(p.job,p.profile);break;case 'generate':result=generate(p.job,p.profile);break;case 'evaluate':result=evaluate(p.job,p.profile,p.resume,p.review);break;default:throw Error('Unsupported operation');}
 return {version:1,requestId:req.requestId,status:'OK',result,sideEffects:false};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){let s='',bytes=0;try{process.stdin.setEncoding('utf8');for await(const c of process.stdin){bytes+=Buffer.byteLength(c,'utf8');if(bytes>1000000)throw Error('Request too large');s+=c;}process.stdout.write(JSON.stringify(dispatch(JSON.parse(s)))+'\n');}catch{process.stdout.write(JSON.stringify({version:1,status:'ERROR',error:'Invalid or unsupported request',sideEffects:false})+'\n');process.exitCode=1;}}
