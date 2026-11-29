import express from 'express';import fs from 'fs';import path from 'path';import crypto from 'crypto';
import { ROLES } from './kb.js';import * as E from './engine.js';
if(fs.existsSync('.env'))for(const l of fs.readFileSync('.env','utf8').split('\n')){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2];}

// ---- Storage: JSON file (swap for MongoDB/Postgres by replacing load/persist) ----
const DATA=process.env.DATA_FILE||'data/store.json';
let DB={users:{},emails:{}};try{DB={...DB,...JSON.parse(fs.readFileSync(DATA,'utf8'))};}catch{}
let tm;const persist=()=>{clearTimeout(tm);tm=setTimeout(()=>{fs.mkdirSync(path.dirname(DATA),{recursive:true});fs.writeFileSync(DATA,JSON.stringify(DB));},300);};
const SECRET=process.env.AUTH_SECRET||(DB.secret||=crypto.randomBytes(32).toString('hex'));persist();
const sign=s=>crypto.createHmac('sha256',SECRET).update(s).digest('hex');
const mkTok=id=>{const e=Date.now()+7*864e5;return `${id}.${e}.${sign(id+'.'+e)}`;};
const hashPw=(p,s)=>crypto.scryptSync(p,s,64).toString('hex');
function authed(q,s,n){const [id,e,sg]=(q.headers.authorization||'').replace('Bearer ','').split('.');
  const ok=id&&sg&&sg.length===64&&+e>Date.now()&&crypto.timingSafeEqual(Buffer.from(sign(id+'.'+e)),Buffer.from(sg));
  if(!ok||!DB.users[id])return s.status(401).json({error:'Please sign in again.'});q.uid=id;n();}

// ---- Rate limiting and AI budget ----
const hits=new Map();
const lim=(max,ms)=>(q,s,n)=>{const k=q.ip+q.baseUrl+max,now=Date.now(),a=(hits.get(k)||[]).filter(x=>now-x<ms);
  if(a.length>=max)return s.status(429).json({error:'Too many requests. Please wait a minute and try again.'});a.push(now);hits.set(k,a);n();};
const used=new Map(),capOK=w=>{const k=w+new Date().toISOString().slice(0,10),c=(used.get(k)||0)+1;used.set(k,c);return c<=(+process.env.AI_DAILY_LIMIT||150);};

const app=express();app.set('trust proxy',1);app.use(express.json({limit:'8mb'}));app.use(express.static('public'));

// ---- Auth and per-user state (each user can only read/write their own record) ----
const A=express.Router();A.use(lim(12,60000));
A.post('/register',(q,s)=>{const {name,email,password}=q.body||{},em=String(email||'').trim().toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)||em.length>120)return s.status(400).json({error:'Enter a valid email.'});
  if(String(password||'').length<8||password.length>200)return s.status(400).json({error:'Password must be 8 to 200 characters.'});
  if(DB.emails[em])return s.status(409).json({error:'That email is already registered. Try signing in.'});
  const id=crypto.randomBytes(12).toString('hex'),salt=crypto.randomBytes(16).toString('hex');
  DB.users[id]={id,email:em,name:String(name||'').slice(0,60),salt,hash:hashPw(password,salt),created:Date.now(),state:null};DB.emails[em]=id;persist();
  s.json({token:mkTok(id),user:{name:DB.users[id].name,email:em},state:null});});
A.post('/login',(q,s)=>{const em=String(q.body?.email||'').trim().toLowerCase(),u=DB.users[DB.emails[em]];
  const ok=u&&crypto.timingSafeEqual(Buffer.from(hashPw(String(q.body.password||''),u.salt)),Buffer.from(u.hash));
  if(!ok)return s.status(401).json({error:'Incorrect email or password.'});
  s.json({token:mkTok(u.id),user:{name:u.name,email:u.email},state:u.state});});
app.use('/api/auth',A);
app.get('/api/me',authed,(q,s)=>{const u=DB.users[q.uid];s.json({user:{name:u.name,email:u.email},state:u.state});});
app.put('/api/me/state',authed,(q,s)=>{const st=q.body?.state;
  if(!st||typeof st!=='object'||Array.isArray(st)||JSON.stringify(st).length>1.5e6)return s.status(400).json({error:'Invalid or too large state.'});
  DB.users[q.uid].state=st;persist();s.json({ok:true});});
app.delete('/api/me',authed,(q,s)=>{delete DB.emails[DB.users[q.uid].email];delete DB.users[q.uid];persist();s.json({ok:true});});
function aiConfig(){
  if(process.env.GEMINI_API_KEY)return {provider:'Gemini',key:process.env.GEMINI_API_KEY,model:process.env.GEMINI_MODEL||'gemini-3.8-flash'};
  if(process.env.ANTHROPIC_API_KEY)return {provider:'Anthropic',key:process.env.ANTHROPIC_API_KEY,model:process.env.ANTHROPIC_MODEL||'claude-sonnet-5-5'};
  return null;
}
app.get('/api/status',(q,s)=>{const c=aiConfig();s.json({ai:!!c,provider:c?.provider||null,model:c?.model||null});});
app.get('/api/roles',(q,s)=>s.json(Object.fromEntries(Object.entries(ROLES).map(([k,r])=>[k,{title:r.title,skills:r.skills.map(({n,k,w})=>({n,k,w}))}]))));

// ---- AI engine tasks: deterministic baseline, optionally refined by the LLM ----
const SYS=`You are a pragmatic tech career coach for students. You receive a student's profile, optional context/question and a BASELINE JSON computed from a vetted skills database. Return the SAME JSON structure (same keys, ids, week ranges, hours, array lengths), improving only the text: make reasons, activities, milestones, answers and insights specific to this student. Never invent skills outside the baseline, and never invent experience, companies, achievements, certifications or numbers. For reality-check tasks stay warm and non-judgmental and keep every number unchanged. For scaffold tasks keep resume bullets as drafts with [bracketed] placeholders for any metric the student has not measured. For mentor tasks answer the Question directly in a friendly, concise, actionable way using the Context. Output JSON only, no markdown.`;
const cl=(x,a,b,d)=>Math.min(b,Math.max(a,Number.isFinite(+x)&&x!==''&&x!=null?+x:d));
const str=(x,n=120)=>String(x??'').slice(0,n);
const strs=(a,n,l)=>(Array.isArray(a)?a:[]).slice(0,n).map(x=>str(x,l));
function norm(i){if(!i||typeof i!=='object'||Array.isArray(i))throw new Error('Invalid request.');
  const p=i.profile&&typeof i.profile==='object'?i.profile:{},hours=cl(p.hours,1,80,5);
  i.profile={...p,skills:strs(p.skills,60,60),interests:strs(p.interests,20,60),goal:str(p.goal,80),hours,idealHours:cl(p.idealHours,1,80,hours),weeks:cl(p.weeks,1,52,8)};
  if(i.role&&!ROLES[i.role])throw new Error('Unknown role.');if(i.question)i.question=str(i.question,500);}
async function jobs(i){
  const role=ROLES[i.role]||ROLES.fs,mode=String(i.mode||'any').toLowerCase(),type=String(i.type||'any').toLowerCase();let list=[],demo=false,note='';
  if(mode==='hybrid'||mode==='onsite')note='The live feed only lists remote roles. For hybrid or onsite roles, check company career pages and campus placement cells directly.';
  else try{const r=await fetch(`https://remotive.com/api/remote-jobs?category=software-dev&limit=50&search=${encodeURIComponent(type.startsWith('intern')?'intern':role.title.split(/[ /]/)[0])}`,{signal:AbortSignal.timeout(7000)});
    if(!r.ok)throw 0;list=((await r.json()).jobs||[]).map(x=>({title:str(x.title,140),company:str(x.company_name,80),type:/intern/i.test(x.title)?'Internship':str(x.job_type,20).replace('_','-')||'Not stated',location:str(x.candidate_required_location,80)||'Remote',mode:'Remote',tags:(x.tags||[]).slice(0,8).map(t=>str(t,30).toLowerCase()),
      text:(x.title+' '+(x.tags||[]).join(' ')+' '+String(x.description||'').replace(/<[^>]+>/g,' ').slice(0,3000)).toLowerCase(),url:/^https:\/\//.test(x.url)?x.url:null,posted:x.publication_date,deadline:null,eligibility:null}));}
  catch{demo=true;note='Live job feed unreachable. Showing DEMO listings: they are illustrative and are not real openings, companies or links.';
    list=[['Junior Python Developer (demo)','python sql git'],['Frontend Intern (demo)','html css javascript react'],['Data Analyst Trainee (demo)','python sql pandas statistics']].map(([t,tx])=>({title:t,company:'Sample Company (not a real employer)',type:/Intern/.test(t)?'Internship':'Full-time',location:'Remote',mode:'Remote',tags:tx.split(' '),text:tx,url:null,deadline:null,eligibility:null}));}
  if(i.level&&/fresher/i.test(i.level))list=list.filter(j=>!/senior|lead|principal|staff|head|manager|director|architect|sr\./i.test(j.title));
  if(type.startsWith('intern'))list=list.filter(j=>/intern/i.test(j.title+j.type));else if(type.startsWith('full'))list=list.filter(j=>!/intern/i.test(j.title)&&/full/i.test(j.type));
  if(i.location){const l=String(i.location).toLowerCase();list=list.filter(j=>/worldwide|anywhere|global/i.test(j.location)||j.location.toLowerCase().includes(l));}
  return {...E.matchJobs({...i,skills:strs(i.skills,40,40)},list),demo,source:demo?'Demo data':'Remotive (live remote listings)',note};}
async function resumeTask(i){let text=str(i.text,40000);
  if(i.pdf){const b=Buffer.from(String(i.pdf),'base64');if(b.length>4e6||b.subarray(0,5).toString()!=='%PDF-')throw new Error('Please upload a valid PDF under 4 MB.');
    try{text=(await (await import('pdf-parse/lib/pdf-parse.js')).default(b)).text;}catch{throw new Error('Could not read that PDF. Try pasting the text instead.');}}
  return E.resume({...i,text,jd:str(i.jd,8000)});}
const H={careers:E.careers,gap:E.gap,roadmap:E.roadmap,projects:E.projects,readapt:E.readapt,reality:E.reality,scaffold:E.scaffold,planner:E.planner,readiness:E.readiness,mentor:E.mentor,resume:resumeTask,portfolio:E.portfolio,jobs};
const NOAI=new Set(['planner','readiness','jobs']);
function fix(t,o,d){
  if(t==='readapt'){o.levels=d.levels;o.reality=d.reality;if(o.roadmap?.phases?.length!==d.roadmap.phases.length)o.roadmap=d.roadmap;}
  if(t==='reality'){for(const k of ['status','needHours','idealCapacity','realisticCapacity','coveragePct','recommended'])o[k]=d[k];
    o.tradeoffs=d.tradeoffs.map((x,j)=>({...x,title:o.tradeoffs?.[j]?.title||x.title,detail:o.tradeoffs?.[j]?.detail||x.detail}));}
  if(t==='scaffold'){if(o.milestones?.length!==d.milestones.length)o.milestones=d.milestones;
    if(!Array.isArray(o.bullets)||!o.bullets.every(b=>typeof b==='string'))o.bullets=d.bullets;for(const k of ['tree','readme'])if(typeof o[k]!=='string')o[k]=d[k];}
  if(t==='mentor'){if(typeof o.answer!=='string'||!o.answer)o.answer=d.answer;if(!Array.isArray(o.suggestions)||!o.suggestions.every(x=>typeof x==='string'))o.suggestions=d.suggestions;}
  if(t==='resume'){for(const k of ['score','ats','sections','foundSkills','missingSkills','missingKeywords','wordCount'])o[k]=d[k];}
  if(t==='portfolio'){for(const k of ['skills','education','experience','certifications','contact'])o[k]=d[k];o.projects=d.projects.map((x,j)=>({...x,summary:str(o.projects?.[j]?.summary)||x.summary}));}}
const cache=new Map();
async function llm(task,input,base,who){const config=aiConfig();if(!config)return null;
  const prompt=`Task: ${task}\nStudent: ${JSON.stringify(input.profile)}\nQuestion: ${input.question||''}\nContext: ${JSON.stringify(input.ctx||null).slice(0,6000)}\nBASELINE: ${JSON.stringify(base)}`;
  const ck=crypto.createHash('sha1').update(`${config.provider}:${config.model}:${prompt}`).digest('hex'),hit=cache.get(ck);if(hit&&hit.t>Date.now())return structuredClone(hit.v);
  if(!capOK(who))throw new Error('daily AI limit reached');
  let r;
  if(config.provider==='Gemini')r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent`,{method:'POST',signal:AbortSignal.timeout(45000),headers:{'x-goog-api-key':config.key,'content-type':'application/json'},
    body:JSON.stringify({systemInstruction:{parts:[{text:SYS}]},contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:6000,responseMimeType:'application/json'}})});
  else r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:AbortSignal.timeout(45000),headers:{'x-api-key':config.key,'anthropic-version':'2023-06-01','content-type':'application/json'},
    body:JSON.stringify({model:config.model,max_tokens:6000,system:SYS,messages:[{role:'user',content:prompt}]})});
  if(!r.ok)throw new Error('API '+r.status);
  const response=await r.json(),t=config.provider==='Gemini'
    ?(response.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('')
    :response.content?.[0]?.text||'';
  const match=t.match(/\{[\s\S]*\}/);if(!match)throw new Error('AI response did not contain JSON.');
  const v=JSON.parse(match[0]);
  cache.set(ck,{t:Date.now()+6e5,v});if(cache.size>200)cache.delete(cache.keys().next().value);return v;}
app.post('/api/:task',lim(90,60000),async(req,res)=>{
  const task=req.params.task,h=H[task];if(!h)return res.sendStatus(404);let data,ai=false;
  try{norm(req.body);data=await h(req.body);}catch(e){return res.status(400).json({error:e.message});}
  if(!NOAI.has(task))try{const o=await llm(task,req.body,data,req.ip);
    if(o&&Object.keys(data).every(k=>k in o)&&(!data.phases||o.phases?.length===data.phases.length)){fix(task,o,data);data=o;ai=true;}}
  catch(e){console.warn('LLM unavailable, using baseline:',e.message);}
  res.json({ai,data});});
app.use((e,q,s,n)=>s.status(e.status||500).json({error:e.type==='entity.too.large'?'That file or request is too large.':e.status===400?'Malformed request.':'Something went wrong. Please try again.'}));
app.listen(process.env.PORT||3000,()=>{const c=aiConfig();console.log(`PathFinder AI on http://localhost:${process.env.PORT||3000} (${c?`live AI · ${c.provider}`:'demo mode'})`);});
