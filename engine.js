// Deterministic personalisation engine. Powers Demo Mode and gives the LLM a grounded baseline.
import { ROLES, SCAFFOLD, RES } from './kb.js';
const needH=(s,f=1)=>s.h*(s.l?.6:1)*f;
// Level 2 = listed as a skill; level 1 = listed with a 'basic/beginner/intro' qualifier (partial, still needs a phase)
const lv=(p,s,L)=>L?.[s.n]??(()=>{const re=new RegExp(s.k),m=(p.skills||[]).filter(x=>re.test(String(x).toLowerCase()));return m.length?(m.some(x=>!/basic|beginner|intro|learning|novice/i.test(x))?2:1):0})();
const rated=(i)=>ROLES[i.role].skills.map(s=>({...s,l:lv(i.profile,s,i.levels)}));
const wk=(a,b)=>a==b?`Week ${a}`:`Weeks ${a}–${b}`;
const LV=['none','basic','comfortable','strong'];

export function gap(i){
  const r=ROLES[i.role],sk=rated(i),tot=sk.reduce((a,s)=>a+s.w,0);
  const readiness=Math.round(sk.reduce((a,s)=>a+Math.min(s.l,3)/3*s.w,0)/tot*100);
  const gaps=sk.filter(s=>s.l<2).sort((a,b)=>b.w-a.w).map(s=>({skill:s.n,priority:['','Low','Medium','High'][s.w],level:LV[s.l],
    why:`${s.n} is ${s.w>2?'core':'a useful differentiator'} for a ${r.title}; you rated yourself ${LV[s.l]}.`}));
  return {role:r.title,readiness,strengths:sk.filter(s=>s.l>=2).map(s=>s.n),gaps,
    nextSteps:gaps.length?[`Start with ${gaps[0].skill}: ${r.skills.find(s=>s.n==gaps[0].skill).a}.`,
      `Then close ${gaps.slice(1,3).map(g=>g.skill).join(' and ')||'remaining gaps'} before the capstone project.`,
      `Build "${projects(i).projects[0].t}" to prove it in your portfolio.`]
      :['You cover every core skill: move to a capstone project and interview prep.']};
}

export function projects(i){
  const r=ROLES[i.role],rd=gap0(i);
  const ps=[...r.projects].sort((a,b)=>(a.l=='Beginner')==(rd<50)?-1:1);
  return {projects:ps,prep:[...r.prep,'Keep a "proof of work" log: every completed milestone becomes a resume bullet.']};
}
const gap0=i=>{const sk=rated(i),t=sk.reduce((a,s)=>a+s.w,0);return sk.reduce((a,s)=>a+Math.min(s.l,3)/3*s.w,0)/t*100};

export function roadmap(i){
  const r=ROLES[i.role],p=i.profile,hw=Math.max(1,+(i.mode==='realistic'?p.hours:(p.idealHours||p.hours))||5),W=Math.max(1,+(i.weeks||p.weeks)||8);
  let g=rated(i).filter(s=>s.l<2);const f=i.strategy==='lighter'?.8:1,need=s=>needH(s,f),deferred=[];
  const cw=W>=4?(i.strategy==='lighter'?1:Math.max(1,Math.round(W*.2))):0;
  // keep the plan realistic: defer lowest-importance skills if they cannot fit the time budget
  while(g.length&&(g.length>W-cw||(g.length>1&&g.reduce((a,s)=>a+need(s),0)*(i.strategy==='narrow'?1:.7)>(W-cw)*hw))){
    const d=g.reduce((m,s,j)=>s.w<=g[m].w?j:m,0);deferred.push(g[d].n);g.splice(d,1);}
  const capW=g.length?cw:W,LW=W-capW,tot=g.reduce((a,s)=>a+need(s),0);let cum=0,prev=0;
  const phases=g.map((s,j)=>{cum+=need(s);const st=prev+1,en=Math.min(Math.max(st,Math.round(cum/tot*LW)),LW-(g.length-j-1));prev=en;const h=(en-st+1)*hw;
    return {id:'p'+j,skill:s.n,weeks:wk(st,en),startWeek:st,endWeek:en,focus:s.n,activity:s.a,hours:h,milestone:(f<1?'Working level: ':'')+s.m,
      tasks:[`Learn: ${s.n} core concepts (~${Math.round(h*.4)}h)`,`Practise: ${s.a} (~${Math.round(h*.45)}h)`,`Checkpoint: ${s.m}`].map((text,k)=>({id:`p${j}t${k}`,text}))};});
  const proj=projects(i).projects[0];
  phases.push({id:'cap',skill:null,weeks:wk(LW+1,W),startWeek:LW+1,endWeek:W,focus:'Capstone project',activity:`Build and document "${proj.t}"`,hours:capW*hw,
    milestone:'A public, documented project you can demo in interviews',
    tasks:[`Build: ${proj.t}`,'Write a README with screenshots, setup steps and what you learned','Publish on GitHub and ask two peers for feedback'].map((text,k)=>({id:`ct${k}`,text}))});
  return {role:r.title,weeks:W,hoursPerWeek:hw,totalHours:W*hw,mode:i.mode||'ideal',strategy:i.strategy||null,
    summary:`${i.mode==='realistic'?'Realistic plan: ':''}${W} weeks × ${hw} h/week = ${W*hw} h for ${r.title}: ${g.length} skill phase(s) then a capstone.${deferred.length?` Deferred to keep the plan realistic: ${deferred.join(', ')}.`:''}`,phases,deferred};
}

export function careers(i){
  const p=i.profile,ints=p.interests.map(x=>x.toLowerCase()),goal=(p.goal||'').toLowerCase();
  const paths=Object.entries(ROLES).map(([id,r])=>{
    const hits=r.kw.filter(k=>ints.includes(k)),sk=rated({profile:p,role:id}),known=sk.filter(s=>s.l>=2),gaps=sk.filter(s=>s.l<2);
    const score=hits.length*3+known.length*1.5+(goal&&goal.includes(r.title.toLowerCase().split(' ')[0])?4:0);
    return {id,title:r.title,match:Math.min(96,Math.round(40+score*7)),score,
      why:[hits.length&&`Matches your interest in ${hits.join(' and ')}.`,known.length&&`You already have ${known.map(s=>s.n).join(', ')}.`,gaps.length&&`${gaps.length} skills still to build.`].filter(Boolean).join(' ')||'A broad option worth exploring.',
      skills:gaps.slice(0,4).map(s=>s.n),next:`Try an intro module in ${(gaps[0]||sk[0]).n}, then build "${r.projects[0].t}".`};
  }).sort((a,b)=>b.score-a.score).slice(0,3).map(({score,...x})=>x);
  return {paths,nextStep:p.goal&&!/not sure/i.test(p.goal)?`You aim for ${p.goal}. Compare it with the alternatives below, then assess your skills.`:`Not sure yet? Explore your top two paths with intro modules and one beginner project before committing.`};
}

export function readapt(i){
  const before=gap0(i),levels={};
  for(const s of rated(i)){const f=i.progress?.[s.n]??0;levels[s.n]=Math.max(s.l,f>=1?3:f>=.6?2:f>0?1:0);}
  const W=Math.max(2,(+i.profile.weeks||8)-(+i.weeksUsed||0)),n={...i,levels};
  const done=Object.entries(i.progress||{}).filter(([,f])=>f>=1).map(([k])=>k),after=Math.round(gap0(n));
  const nw={...n,weeks:W},rm=roadmap(nw);
  return {levels,gap:gap(n),roadmap:rm,reality:reality(nw),
    insight:`Readiness ${Math.round(before)}% → ${after}%.${done.length?` Completed: ${done.join(', ')}.`:' Partial progress recorded.'} Remaining plan re-planned into ${W} week(s) at ${rm.hoursPerWeek} h/week.`};
}

// ---- Feature: Reality-Check & Burnout Calibrator ----
export function reality(i){
  const p=i.profile,hwR=Math.max(1,+p.hours||5),hwI=Math.max(hwR,+p.idealHours||hwR),W=Math.max(1,+(i.weeks||p.weeks)||8),f=i.strategy==='lighter'?.8:1;
  const g=rated(i).filter(s=>s.l<2),raw=g.reduce((t,s)=>t+needH(s),0),full=Math.round(raw+Math.max(12,raw*.2));
  const realCap=hwR*W,idealCap=hwI*W,eff=Math.round(full*f),pct=Math.round(realCap/Math.max(eff,1)*100),wFull=Math.min(52,Math.ceil(full/hwR));
  const applied=i.mode==='realistic',deferred=roadmap({...i,mode:'realistic',strategy:'narrow'}).deferred;
  const status=applied?'applied':(pct>=100&&hwI<=hwR?'ok':(pct<70||hwI>=hwR*1.4?'risky':'tight'));
  let tradeoffs=[
    {id:'extend',title:`Extend to ${wFull} weeks`,weeks:wFull,detail:`Keep the full scope at ${hwR} h/week and finish ${Math.max(0,wFull-W)} weeks later (about ${full} h in total).`},
    {id:'narrow',title:pct>=100?`Plan around ${hwR} h/week`:'Core skills first',detail:deferred.length?`Keep ${W} weeks at ${hwR} h/week, learn the essentials first and move ${deferred.join(', ')} to a second sprint.`:`Keep ${W} weeks at ${hwR} h/week. The essentials already fit, so nothing is dropped.`},
    {id:'lighter',title:'Lighter milestones',detail:`Keep ${W} weeks, aim for working-level skills and a smaller capstone (about ${Math.round(full*.8)} h, ${Math.round(realCap/(full*.8)*100)}% covered).`}];
  if(pct>=100)tradeoffs=tradeoffs.filter(t=>t.id==='narrow');
  const recommended=pct>=100?'narrow':wFull<=Math.ceil(W*1.4)?'extend':'narrow';
  const message=status==='ok'?`Your plan fits your realistic ${hwR} h/week.`
   :status==='applied'?(i.strategy==='extend'?`Extended to ${W} weeks at ${hwR} h/week so no skill is dropped.`:i.strategy==='lighter'?`Working-level milestones over ${W} weeks at ${hwR} h/week.`:deferred.length?`Core skills first over ${W} weeks at ${hwR} h/week. Moved to a second sprint: ${deferred.join(', ')}.`:`Fits ${W} weeks at ${hwR} h/week.`)
   :`${hwI>hwR?`You aimed for ${hwI} h/week, but with classes, exams and other commitments you realistically have ${hwR}. `:''}Over ${W} weeks that is ${realCap} h of study against about ${eff} h of estimated effort (${pct}% covered). ${pct<100?'Tight plans are easy to fall behind on and that is normal, so here are ways to adjust:':'The scope fits, but the roadmap currently assumes your ideal hours.'}`;
  return {status,message,needHours:eff,idealCapacity:idealCap,realisticCapacity:realCap,coveragePct:pct,tradeoffs,recommended};
}

// ---- Feature: Project-to-Resume & Portfolio Scaffolder ----
export function scaffold(i){
  const r=ROLES[i.role],c=SCAFFOLD[i.role],pj=i.project,hw=Math.max(1,+i.profile.hours||5);
  if(!pj?.t)throw new Error('project required');
  const slug=pj.t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),total=pj.l==='Beginner'?16:30,wts=[.1,.2,.2,.2,.15,.15];
  const steps=['Set up the repo, environment and README skeleton',...c.build,'Add tests, handle edge cases and deploy or record a demo','Finish the README with screenshots, then publish'];
  const tree=`${slug}/\n`+c.tree.map(l=>'│  '.repeat((l.match(/^ */)[0].length)/2)+'├─ '+l.trim()).join('\n');
  const readme=`# ${pj.t}\n\n## Problem\n${pj.d} Built as a ${r.title} portfolio project.\n\n## Architecture and stack\n- ${c.stack.join(', ')}\n- [Add a diagram of the data flow from input to output]\n\n## Key features\n${pj.del.map(x=>`- ${x}`).join('\n')}\n\n## Skills demonstrated\n${pj.s.join(', ')}\n\n## Setup\n1. Clone the repo and create an environment\n2. Install dependencies\n3. Copy .env.example to .env and fill it in\n4. Run the app and open [URL]\n\n## Results\n[Add metrics, screenshots or a demo link]\n\n## What I learned and next steps\n[2-3 sentences]\n`;
  return {project:pj.t,level:pj.l,estimate:`About ${total} h of work, roughly ${Math.ceil(total/hw)} weeks at your realistic ${hw} h/week.`,tree,
    milestones:steps.map((task,j)=>({step:j+1,task,hours:Math.max(1,Math.round(total*wts[j]))})),readme,
    bullets:[`Built ${pj.t} using ${c.stack.slice(0,3).join(', ')}, ${c.impact}.`,`Implemented ${pj.s.join(', ')} to deliver: ${pj.del.join('; ')}.`,`Documented and published the project on GitHub with setup instructions and a demo, letting [N] reviewers run it in under [X] minutes.`]};
}

// ---- Daily planner: roadmap tasks -> scheduled daily sessions (adapts to missed tasks and study hours) ----
const resFor=n=>RES.filter(([k])=>new RegExp(k).test(n.toLowerCase())).slice(0,2).map(([,t,u])=>({t,u}));
const addDay=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const MSG=['Small steps every day beat big pushes once a week.',"Consistency compounds: today's session is tomorrow's skill.",'You do not need to feel motivated. Just start for 10 minutes.','Progress, not perfection. Finish one small thing today.','Every task you finish is proof you can do hard things.','Rest is part of the plan. Do the work, then switch off.'];
export function planner(i){
  const p=i.profile,rm=i.roadmap,td=i.today||new Date().toISOString().slice(0,10);
  if(!rm?.phases||!ROLES[i.role])throw new Error('A role and roadmap are required');
  const old=(Array.isArray(i.tasks)?i.tasks:[]).filter(t=>t&&typeof t.key==='string').slice(0,800),done=i.done||{},prev=Object.fromEntries(old.map(t=>[t.key,t]));
  const sk=Object.fromEntries(ROLES[i.role].skills.map(s=>[s.n,s]));
  const missed=old.filter(t=>t.status==='todo'&&t.date<td&&!(t.pinned&&t.date>=td)).length;
  let day=Math.max(30,Math.min(240,Math.round((+p.hours||5)*60/7/15)*15)),adapt=null;
  if(missed>=3){day=Math.max(30,Math.round(day*.8/15)*15);adapt=`You have ${missed} missed tasks, so I moved them to the front and lowered your daily load to ${day} min so you can catch up without burning out.`;}
  else if(missed)adapt=`${missed} missed task(s) moved to the front of today's plan.`;
  const FR=[.4,.45,.15],sess=[];
  for(const ph of rm.phases){const s=sk[ph.skill];
    ph.tasks.forEach((t,k)=>{if(done[t.id])return;
      const total=Math.max(15,ph.hours*60*(ph.skill?FR[k]??.15:[.7,.2,.1][k]??.1)),n=Math.ceil(total/60),m=Math.max(15,Math.round(total/n/5)*5);
      for(let j=0;j<n;j++){const key=`${t.id}#${j}`,pv=prev[key];
        if(pv?.status==='done'){sess.push(pv);continue;}
        sess.push({key,taskId:t.id,phaseId:ph.id,title:t.text.replace(/\s*\(~\d+h\)/,'')+(n>1?` (${j+1}/${n})`:''),
          desc:k==0?`Study the core ideas of ${ph.focus}. Take short notes and list 2 questions you cannot answer yet.`:k==1?`${ph.activity}.`:`Goal: ${ph.milestone}. Try it without copying, then note what was hard.`,
          mins:m,priority:s?(s.w>=3?'High':s.w==2?'Medium':'Low'):'Medium',difficulty:k==0?'Easy':k==1?'Medium':'Hard',skill:ph.skill,
          resources:s?resFor(s.n):[],status:'todo',date:pv?.date||td,pinned:!!(pv?.pinned&&pv.date>=td)});}});}
  // Struggling with a skill -> extra easy practice sessions placed first (2 per report, max 6)
  for(const [skill,c] of Object.entries(i.struggles||{})){const s=sk[skill];if(!s)continue;const n=Math.min(3,+c||1)*2;
    for(let j=n-1;j>=0;j--){const key=`x-${skill}#${j}`,pv=prev[key];
      sess.unshift(pv?.status==='done'?pv:{key,taskId:`x-${skill}`,phaseId:'extra',title:`Extra practice: ${skill} (${j+1}/${n})`,desc:`Revisit the basics of ${skill}: redo the exercise you found hard, then explain it aloud in your own words.`,mins:30,priority:'High',difficulty:'Easy',skill,resources:resFor(s.n),status:'todo',date:pv?.date||td,pinned:!!(pv?.pinned&&pv.date>=td),extra:true});}}
  const pend=sess.filter(t=>t.status!=='done'),used={};
  sess.filter(t=>t.status==='done'&&t.date===td).forEach(t=>used[td]=(used[td]||0)+t.mins);
  pend.filter(t=>t.pinned).forEach(t=>used[t.date]=(used[t.date]||0)+t.mins);
  const late=t=>prev[t.key]&&prev[t.key].date<td?0:1,flow=pend.filter(t=>!t.pinned).sort((a,b)=>late(a)-late(b));
  flow.forEach(t=>{if(late(t)==0){t.overdue=true;t.priority='High';}});
  let d=td;
  for(const t of flow){let g=0;while(g++<500&&((used[d]||0)>=day||((used[d]||0)>0&&(used[d]||0)+t.mins>day*1.15)))d=addDay(d,1);t.date=d;used[d]=(used[d]||0)+t.mins;}
  const by={};sess.forEach(t=>(by[t.taskId]??=[]).push(t));
  const tm=sess.filter(t=>t.date===td),mins=tm.reduce((a,t)=>a+t.mins,0);
  return {today:td,dailyMins:day,tasks:sess.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0),adapt,
    completedRoadmapTasks:Object.entries(by).filter(([id,a])=>!done[id]&&!id.startsWith('x-')&&a.every(t=>t.status==='done')).map(([id])=>id),
    message:`${MSG[(+td.slice(8)+missed)%MSG.length]} Today: ${tm.length} task(s), about ${mins} min.`};
}

// ---- Career readiness score (transparent weighted formula) ----
export function readiness(i){
  const n=x=>Math.max(0,Math.min(+x||0,1e4));
  const cat=[['tech','Technical skills',30,n(i.gapReadiness)],['proj','Projects',25,Math.min(100,n(i.projectsDone)/3*100)],['dsa','DSA & problem solving',15,Math.min(100,n(i.dsa))],
   ['res','Resume',10,i.resumeScore==null?0:n(i.resumeScore)],['comm','Communication',10,Math.min(100,n(i.comm)/4*100)],['exp','Internship / experience',10,Math.min(100,n(i.internships)*60+n(i.certs)*20)]]
   .map(([k,label,weight,s])=>({k,label,weight,score:Math.round(Math.min(100,s))}));
  const REC={tech:`Close your top skill gap${i.topGap?` (${i.topGap})`:''} with this week's roadmap tasks.`,proj:'Finish and publish one more portfolio project, then mark it completed.',dsa:'Solve a few practice problems each day and log the total in Skills.',res:'Run the Resume Analyzer and fix the top issues. Only add experience that is true.',comm:'Practise explaining one project aloud in two minutes, then rate yourself honestly.',exp:'Look for an internship, open-source contribution or certification you can honestly list.'};
  return {score:Math.round(cat.reduce((a,c)=>a+c.weight*c.score/100,0)),categories:cat,strengths:cat.filter(c=>c.score>=70).map(c=>c.label),weak:cat.filter(c=>c.score<40).map(c=>c.label),
    recs:cat.filter(c=>c.score<60).sort((a,b)=>b.weight*(100-b.score)-a.weight*(100-a.score)).slice(0,4).map(c=>REC[c.k]),
    disclaimer:'Estimated readiness indicator from the formula shown (technical 30%, projects 25%, DSA 15%, resume 10%, communication 10%, experience 10%). It is not a prediction or guarantee of placement.'};
}

// ---- AI mentor (rule-based baseline over the student's real context) ----
export function mentor(i){
  const c=i.ctx||{},q=String(i.question||'').toLowerCase().slice(0,500),nm=c.name?`${c.name}, `:'',gaps=(c.gaps||[]).map(g=>g.skill),L=a=>a.join(', ');
  let a;const s=['What should I learn today?','Which skills am I missing?','Which project should I build next?','How can I improve my resume?'];
  if(/today|right now|this week|what should i (learn|do)/.test(q))a=c.today?.length?`${nm}here is your plan for today: ${L(c.today)}. Start with the first one for 25 focused minutes, then take a short break.`:c.nextPhase?`${nm}nothing is scheduled today. Spend about ${c.hours||5} hours this week on your current focus, ${c.nextPhase}. Open the Daily Planner and refresh your plan.`:`${nm}build your roadmap first: pick a role in My Career, rate your skills, and I will plan your days.`;
  else if(/internship/.test(q))a=`To land ${/\b(ml|ai)\b/.test(q)?'an AI/ML':'an'} internship${c.role?` as a ${c.role}`:''}: (1) close your top gaps${gaps.length?` (${L(gaps.slice(0,3))})`:''}; (2) finish ${c.projects?.[0]?`a project like "${c.projects[0]}"`:'one portfolio project'} and publish it on GitHub; (3) run your resume through the Resume Analyzer${c.resumeScore!=null?` (current score ${c.resumeScore})`:''}; (4) check the Internship Finder weekly and apply to a few roles at a time.`;
  else if(/placement|months|prepare/.test(q))a=`With about ${c.weeksLeft||12} weeks and ${c.hours||8} h/week${c.readiness!=null?` (readiness ${c.readiness}/100)`:''}: spend the first half on core skills${gaps.length?` (${L(gaps.slice(0,3))})`:''}, then one portfolio project, 30 to 45 minutes of DSA practice daily, and resume plus mock interviews in the final weeks.`;
  else if(/missing|gap|skill/.test(q))a=gaps.length?`Your priority gaps${c.role?` for ${c.role}`:''}: ${c.gaps.map(g=>`${g.skill} (${g.priority})`).join(', ')}. Start with ${gaps[0]}.`:c.role?`You cover the core skills for ${c.role}. Move on to a capstone project and interview prep.`:'Pick a target role and rate your skills so I can show your gaps.';
  else if(/resume|cv/.test(q))a=c.resumeScore!=null?`Your last resume score was ${c.resumeScore}/100. Re-open the Resume Analyzer for missing keywords, and only add experience and numbers that are true.`:`Upload your resume in the Resume Analyzer to get a score, missing keywords and fixes for ${c.role||'your target role'}.`;
  else if(/project/.test(q))a=c.projects?.length?`Next project: "${c.projects[0]}". Open Projects and use Scaffold Project for a folder structure, build order and README.`:'Open Projects to see recommendations for your role.';
  else if(/career|suited|best/.test(q))a=c.careers?.length?`Best matches for your profile: ${c.careers.map(x=>`${x.title} (${x.match}%)`).join(', ')}. Try intro modules in the top two before committing.`:'Complete onboarding so I can match careers to your interests.';
  else a=`${nm}${c.role?`you are working toward ${c.role}`:'you have not chosen a role yet'}${c.readiness!=null?`, with an estimated readiness of ${c.readiness}/100`:''}.${gaps.length?` Your biggest gap is ${gaps[0]}.`:''} Try one of the suggested questions for a specific plan.`;
  return {answer:a,suggestions:s};
}

// ---- Resume analyzer: keyword and structure checks only. Never invents content. ----
const VOC=['python','java','javascript','typescript','react','node','express','sql','mysql','postgres','mongodb','docker','kubernetes','aws','azure','gcp','git','linux','html','css','pandas','numpy','scikit-learn','tensorflow','pytorch','machine learning','deep learning','nlp','fastapi','flask','django','rest','graphql','ci/cd','terraform','tableau','power bi','excel','statistics','agile'];
export function resume(i){
  const text=String(i.text||'').slice(0,40000),t=text.toLowerCase(),words=(t.match(/\b[\w'-]+\b/g)||[]).length,r=ROLES[i.role]||ROLES.fs;
  if(words<40)throw new Error('The resume text looks too short or unreadable (scanned PDFs need OCR). Paste the text instead.');
  const SEC={Contact:/@[\w.-]+\.\w+/,Summary:/summary|objective|profile/,Education:/education|b\.?\s?tech|bachelor|university|college|b\.?e\b/,Experience:/experience|internship|work history/,Projects:/projects?\b/,Skills:/skills|technologies/,Certifications:/certif/,Links:/github\.com|linkedin\.com/};
  const sections=Object.fromEntries(Object.entries(SEC).map(([k,re])=>[k,re.test(t)])),secN=Object.values(sections).filter(Boolean).length;
  const found=r.skills.filter(s=>new RegExp(s.k).test(t)).map(s=>s.n),missingSkills=r.skills.filter(s=>!new RegExp(s.k).test(t)).map(s=>s.n);
  const jd=String(i.jd||'').toLowerCase(),jk=jd?VOC.filter(v=>jd.includes(v)):[],missingKeywords=jk.filter(v=>!t.includes(v));
  const cov=jk.length?(jk.length-missingKeywords.length)/jk.length*100:found.length/r.skills.length*100;
  const bullets=(text.match(/^\s*[•\-*▪●–]/gm)||[]).length,nums=(text.match(/\d+\s?%|\b\d{2,}\b/g)||[]).length;
  const fmt=(words>=250&&words<=1000?50:20)+(bullets>=5?30:10)+(sections.Contact?20:0),metrics=Math.min(100,nums*33);
  const score=Math.round(.35*cov+.3*secN/8*100+.2*fmt+.15*metrics),ats=Math.round(.5*fmt+.3*secN/8*100+.2*cov);
  const strengths=[found.length&&`Mentions ${found.length} of ${r.skills.length} core ${r.title} skills (${found.slice(0,4).join(', ')}).`,sections.Projects&&'Has a projects section.',sections.Links&&'Includes GitHub or LinkedIn links.',bullets>=5&&'Uses bullet points, which ATS tools read well.'].filter(Boolean);
  const weaknesses=[!sections.Contact&&'No email address detected.',!sections.Projects&&'No projects section detected.',!sections.Skills&&'No dedicated skills section detected.',!sections.Links&&'No GitHub or LinkedIn link detected.',words<250&&'Resume looks very short.',words>1000&&'Resume is long. Aim for one page as a fresher.',bullets<5&&'Few bullet points. Use short bullets for projects.',nums<3&&'Few measurable details.',missingSkills.length>3&&`Several ${r.title} skills are not mentioned.`].filter(Boolean);
  const recommendations=[missingSkills.length&&`If you genuinely have them, mention: ${missingSkills.slice(0,4).join(', ')}. If not, add them to your learning plan.`,missingKeywords.length&&`Job description keywords not found: ${missingKeywords.slice(0,8).join(', ')}.`,nums<3&&'Add measurable results only where you actually measured them (accuracy, users, load time).',!sections.Projects&&'Add 2 to 3 projects with the stack used and what you built.',bullets<5&&'Start each bullet with an action verb (Built, Implemented, Designed).',!sections.Links&&'Add your GitHub and LinkedIn URLs.'].filter(Boolean);
  return {score,ats,sections,strengths,weaknesses,foundSkills:found,missingSkills,missingKeywords,recommendations,wordCount:words,
    roleTips:[...r.prep.slice(0,2),`Projects that fit ${r.title}: ${r.projects.map(p=>p.t).join(', ')}. List a project only if you really built it.`],
    note:'Estimated from keyword and structure checks, not a hiring decision. Only add experience, certifications and numbers that are true.'};
}

// ---- Portfolio: facts come only from the profile and projects marked completed ----
export function portfolio(i){
  const p=i.profile,r=ROLES[i.role],has=r?rated(i).filter(s=>s.l>=1).map(s=>s.n):[],skills=[...new Set([...(p.skills||[]),...has])].slice(0,20);
  const done=(Array.isArray(i.projects)?i.projects:[]).slice(0,8),n=+p.internships||0,c=String(p.certs||'').split(',').map(x=>x.trim()).filter(Boolean);
  const edu=[p.education,p.branch,p.college,p.gradYear&&`Graduating ${p.gradYear}`].filter(Boolean).join(', ');
  return {headline:`${p.name||'Student'}: aspiring ${r?.title||p.goal||'technology professional'}`,
    about:`I'm ${p.education?`a ${p.education} student`:'a student'}${p.college?` at ${p.college}`:''}${p.gradYear?`, graduating in ${p.gradYear}`:''}. I'm building skills for a career as ${r?.title||'a tech professional'}${skills.length?` and currently work with ${skills.slice(0,5).join(', ')}`:''}.${done.length?` I have completed ${done.length} project${done.length>1?'s':''}.`:''}`,
    skills,education:edu,experience:n?`${n} internship(s). Add the company, your role and what you built.`:'',
    certifications:c,projects:done.map(x=>({title:x.t,summary:x.d,stack:(x.s||[]).join(', ')})),
    contact:{email:p.email||'',github:p.github||'',linkedin:p.linkedin||''},
    note:'Generated only from your profile and the projects you marked completed. Review and edit before publishing.'};
}

// ---- Job matching over real listings supplied by the server ----
export function matchJobs(i,list){
  const sk=rated({profile:i.profile,role:i.role||'fs',levels:i.levels}),extra=(i.skills||[]).map(s=>s.toLowerCase());
  return {jobs:list.map(j=>{
    const reqs=sk.filter(s=>new RegExp(s.k).test(j.text)),have=reqs.filter(s=>s.l>=2||extra.some(e=>new RegExp(s.k).test(e))),part=reqs.filter(s=>!have.includes(s)&&s.l==1);
    const match=reqs.length?Math.round(100*(have.length+.5*part.length)/reqs.length):15,miss=reqs.filter(s=>!have.includes(s)).map(s=>s.n);
    return {title:j.title,company:j.company,type:j.type,location:j.location,mode:j.mode,skills:(j.tags?.length?j.tags:reqs.map(s=>s.n)).slice(0,8),deadline:j.deadline,url:j.url,posted:j.posted,eligibility:j.eligibility||'Not published in the feed. Check the posting.',match,
      why:reqs.length?`${have.length?`You match on ${have.map(s=>s.n).join(', ')}. `:''}${miss.length?`Still missing: ${miss.join(', ')}.`:'You cover every skill we could detect.'}`:'We could not detect skills for your role in this listing, so the match is a rough guess.'};
  }).sort((a,b)=>b.match-a.match).slice(0,20)};
}
