// Proposed additive module for Resume Lab. No personal data, network calls, or model calls.
export const POLICY_VERSION = '0.3.0-review';
const markets = {
 CN:{languages:['zh-CN','en'],documents:['简历','求职信'],sections:['个人优势','项目经历','专业技能','工作经历','教育背景','专业资质','语言能力'],date:'YYYY.MM',paper:'A4',cover:'Direct role motivation, representative projects, individual contributions, code portfolio',vendors:['Beisen','Greenhouse (Simplified Chinese)'],sources:['https://chinajob.mohrss.gov.cn/h5/c/2021-11-23/331916.shtml','https://www.beisen.com/product/recruitment/']},
 JP:{languages:['ja-JP','en'],documents:['履歴書','職務経歴書','送付状'],sections:['職務要約','職務経歴','活かせる経験・スキル','資格','自己PR'],date:'YYYY年MM月',paper:'A4; employer form overrides',cover:'Polite formal Japanese, specific 志望動機, concise evidence and contribution; accompanying note separate when requested',vendors:['HRMOS','Greenhouse'],sources:['https://www.hellowork.mhlw.go.jp/member/career_doc01.html','https://hrmos.co/ats/about/']},
 HK:{languages:['en-HK','zh-HK'],documents:['CV','Cover letter','履歷','求職信'],sections:['Professional Summary','Work Experience','Selected Projects','Skills','Education','Qualifications','Languages'],date:'MMM YYYY',paper:'A4',cover:'English or Traditional Chinese to match posting; concise motivation; Cantonese/Mandarin levels only if established',vendors:['Jobsdb (portal)','Bullhorn (Traditional Chinese support)','Greenhouse (English; Traditional Chinese not listed)'],sources:['https://www1.jobs.gov.hk/0/en/information/ourservices/FindJobs/','https://hk.jobsdb.com/career-advice/article/words-you-should-remove-from-your-resume','https://kb.bullhorn.com/ats/Content/BHATS/Topics/parsingUpdates.htm']},
 KR:{languages:['ko-KR','en'],documents:['이력서','경력기술서','자기소개서'],sections:['경력 요약','경력사항','프로젝트 경험','기술 역량','학력','자격증','어학'],date:'YYYY.MM',paper:'A4',cover:'Answer each 자기소개서 prompt; use specific actions and outcomes, 지원동기 and 입사 후 포부; respect blind recruitment',vendors:['Greeting','Greenhouse'],sources:['https://m.work24.go.kr/wk/r/d/1110/resumeSelfIntroGuide1.do','https://www.work24.go.kr/wk/r/d/1111/resumeSelfIntroGuide4.do','https://www.greetinghr.com/']},
 FR:{languages:['fr-FR','en'],documents:['CV','Lettre de motivation'],sections:['Profil','Expérience professionnelle','Projets','Compétences','Formation','Certifications','Langues'],date:'MM/YYYY',paper:'A4',cover:'Formal salutation; connect employer need, relevant evidence and intended contribution; concise formal close',vendors:['France Travail CV search','Greenhouse','Bullhorn'],sources:['https://www.francetravail.fr/candidat/vos-recherches/preparer-votre-candidature/cv-lettre-de-motivation-e-mail/logiciels-de-recrutement-ats-ada.html','https://www.francetravail.fr/candidat/vos-recherches/preparer-votre-candidature/cv-lettre-de-motivation-e-mail/10-astuces-pour-ecrire-votre-let.html']},
 DE:{languages:['de-DE','en'],documents:['Lebenslauf','Anschreiben','Zeugnisse (when requested)'],sections:['Kurzprofil','Berufserfahrung','Projekte','Kenntnisse','Ausbildung','Zertifikate','Sprachen'],date:'MM/YYYY',paper:'A4',cover:'Formal Sie register; named recipient when known, role/reference in Betreff, evidence, availability and closing',vendors:['Greenhouse','Bullhorn','employer online portal'],sources:['https://www.arbeitsagentur.de/bildung/bewerbung/lebenslauf','https://www.arbeitsagentur.de/bildung/bewerbung/anschreiben','https://www.arbeitsagentur.de/arbeiten-in-deutschland/jobs-finden']},
 VN:{languages:['vi-VN','en'],documents:['CV','Thư xin việc'],sections:['Tóm tắt nghề nghiệp','Kinh nghiệm làm việc','Dự án','Kỹ năng','Học vấn','Chứng chỉ','Ngoại ngữ'],date:'MM/YYYY',paper:'A4',cover:'Respectful Kính gửi; relevant skills, specific contributions and availability; retain Vietnamese diacritics',vendors:['Base E-Hiring','Greenhouse','TopCV (portal)'],sources:['https://www.topcv.vn/bang-kiem-tra-loi-cv','https://www.topcv.vn/quy-trinh-tim-kiem-viec-lam-thanh-cong-tren-topcv','https://base.vn/app/e-hiring']},
 TH:{languages:['th-TH','en'],documents:['ประวัติย่อ','จดหมายสมัครงาน'],sections:['สรุปประวัติ','ประสบการณ์ทำงาน','โครงการ','ทักษะ','การศึกษา','ใบรับรอง','ภาษา'],date:'MM/YYYY Gregorian by default; Buddhist year only if requested and labeled',paper:'A4',cover:'Polite Thai register; clear role, relevant skills, evidence and availability; do not assume gendered particles',vendors:['Manatal (vendor claims multilingual input/parsing)','Jobsdb (portal)'],sources:['https://th.jobsdb.com/th/career-advice/article/how-to-create-professional-resume','https://support.manatal.com/docs/language-support']},
 US:{languages:['en-US'],documents:['Resume','Cover letter'],sections:['Professional Summary','Professional Experience','Selected Projects','Technical Skills','Education','Certifications','Languages'],date:'MMM YYYY',paper:'US Letter',cover:'Direct opening, specific evidence and role contribution; concise call to discuss',vendors:['Greenhouse','Lever'],sources:['https://help.lever.co/s/article/Understanding-Resume-Parsing']}
};
const supportedGH=new Set(['ar','cs','da','de','el','en','es','fi','fr','he','hr','hu','it','ja','ko','nl','no','pl','pt','ro','ru','sk','sr','sv','tr-unused','uk','vi']);
supportedGH.delete('tr-unused');
const clean=(v)=>String(v??'').normalize('NFC');
export function resolveLocale(market,language){
 const m=String(market??'').toUpperCase();
 if(!/^[A-Z]{2}$/.test(m))throw Error('Market must be a two letter country or territory code.');
 const l=new Intl.Locale(language);const full=l.toString(); const lang=l.language;const script=l.maximize().script;
 const direction=['Arab','Hebr','Thaa','Nkoo','Adlm','Rohg','Syrc','Samr','Mand'].includes(script)?'rtl':'ltr';
 const profile=markets[m];
 const languageCovered=!!profile?.languages.some(x=>{const p=new Intl.Locale(x).maximize();const q=l.maximize();return p.language===q.language&&p.script===q.script;});
 const greenhouseListed=lang==='zh'?script==='Hans':supportedGH.has(lang);
 return {market:m,language:full,script,direction,profile:profile??null,marketResearchRequired:!profile,languageReviewRequired:!languageCovered,greenhouseFullParsingListed:greenhouseListed,privacy:{photo:'off by default',birthDate:'off by default',maritalStatus:'exclude',nationalId:'exclude',family:'exclude',ethnicity:'exclude',streetAddress:'off by default',workAuthorization:'truthful and role relevant'},releaseRequiresHumanReview:true};
}
// A lexical signal, not evidence of experience. No accent folding or script conversion.
export function exactSignal(text,term,locale='en'){
 const t=clean(text).toLocaleLowerCase(locale),q=clean(term).toLocaleLowerCase(locale).trim();if(!q)return false;
 const segmenter=new Intl.Segmenter(locale,{granularity:'word'});
 const scriptContinuous=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
 // For languages with no obligatory whitespace, preserve literal substring signal and require contextual review.
 if(scriptContinuous.test(q))return t.includes(q);
 // Match exact lexical phrase with Unicode-aware surrounding boundaries (also preserves C++, C#, etc.).
 const esc=q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 return new RegExp('(?:^|[^\\p{L}\\p{N}\\p{M}])'+esc+'(?=$|[^\\p{L}\\p{N}\\p{M}])','u').test(t);
}
export function validateRelease(review){
 const required=['marketSourceReviewed','languageReviewed','factParityReviewed','extractionReviewed','confidentialityReviewed','humanApproved'];
 const missing=required.filter(key=>review?.[key]!==true);
 return {ready:missing.length===0,missing};
}
export const availableMarkets=Object.keys(markets);
