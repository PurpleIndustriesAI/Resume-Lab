// Local presentation only. Existing generation and review gates remain authoritative.
const byId=id=>document.getElementById(id);
const draft=byId('resume'), main=document.querySelector('main'), header=document.querySelector('header');
if(draft&&main&&header){
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
 const sections=[['sourceText','Evidence'],['job','Target role'],['profile','Profile'],['resume','Draft'],['evaluate','Review'],['score','Results'],['designId','Design']];
 const nav=el('nav','workspace-nav');nav.setAttribute('aria-label','Resume workflow');
 for(const [id,label] of sections){const field=byId(id), section=field?.closest('section');if(!section)continue;section.id=`workspace-${id}`;const link=el('a','',label);link.href=`#${section.id}`;nav.append(link);}
 main.prepend(nav);
 const theme=el('button','workspace-theme','Light interface');theme.type='button';theme.setAttribute('aria-pressed','false');header.append(theme);
 theme.addEventListener('click',()=>{const light=document.documentElement.dataset.workspaceTheme!=='light';document.documentElement.dataset.workspaceTheme=light?'light':'dark';theme.textContent=light?'Dark interface':'Light interface';theme.setAttribute('aria-pressed',String(light));});
 const preview=el('aside','workspace-preview');preview.setAttribute('aria-label','Live text preview');
 preview.append(el('h3','','Live text preview'),el('p','muted','Draft only. This is not an export or an ATS approval.'));
 const paper=el('pre','workspace-paper');preview.append(paper);
 const editor=el('div','workspace-editor');draft.before(editor);editor.append(draft,preview);
 const sync=()=>{paper.textContent=draft.value||'Generate or enter a resume to preview its text here.';};
 draft.addEventListener('input',sync);
 for(const id of ['generate','sample','clear','humanizeApply'])byId(id)?.addEventListener('click',()=>queueMicrotask(sync));
 sync();
}
