export const questions=[['Role and dates','What was your role, employer or project, and exact dates?'],['Technical scope','Which systems, languages and services did you personally use?'],['Action','What did you design, implement, maintain or troubleshoot?'],['Result','What outcome can you prove? Give the measurement method and test date, or say not measured.'],['Evidence','Which document, public repository or test result supports the claim?'],['Disclosure','Which details must remain private? Approve only a safe public description.']];
// Local speech recognition is opt-in and fails closed when unsupported.
export async function localRecognition(lang='en-US', ctor=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition){
 if(!ctor||typeof ctor.available!=='function')throw Error('On-device recognition unavailable. Type or paste instead.');
 const r=new ctor();if(!('processLocally' in r))throw Error('On-device recognition unavailable.');
 r.processLocally=true;r.lang=lang;r.continuous=false;r.interimResults=false;
 const status=await ctor.available({langs:[lang],processLocally:true});if(status!=='available')throw Error('On-device language pack is not available. No cloud fallback.');return r;
}
