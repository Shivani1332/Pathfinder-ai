const $=s=>document.querySelector(s),h=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let S=JSON.parse(localStorage.getItem('pf')||'{}'),ROLES={},tab='careers',step=0;
const save=()=>{localStorage.setItem('pf',JSON.stringify(S));window.onSave?.()};
const api=async(t,b)=>{const r=await fetch('/api/'+t,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error(e.error||t+' failed')}const j=await r.json();S.ai=j.ai;return j.data};
const load=m=>$('#app').innerHTML=`<div class="card load" role="status">${m}</div>`;
const INT=['Artificial Intelligence','Data & Analytics','Web Development','Frontend / UI','Cloud & Infrastructure','Problem Solving','Mathematics'];
const GOALS=['Not sure / Exploring','AI/ML Engineer','Data Scientist','Full Stack Developer','Frontend Developer','DevOps / Cloud Engineer'];
const PRE=[{name:'2nd-yr B.Tech CSE, not sure',education:'B.Tech Computer Science',year:'2nd',skillsText:'Python, Basic Mathematics',interests:['Artificial Intelligence','Problem Solving'],goal:GOALS[0],idealHours:10,hours:6,weeks:12},
 {name:'Beginner Full Stack',education:'B.Sc Computer Science',year:'1st',skillsText:'HTML, CSS, JavaScript',interests:['Web Development'],goal:'Full Stack Developer',idealHours:12,hours:8,weeks:10},
 {name:'AI/ML target, 10h × 12w',education:'B.Tech Computer Science',year:'3rd',skillsText:'Python, Basic Mathematics',interests:['Artificial Intelligence','Mathematics'],goal:'AI/ML Engineer',idealHours:10,hours:7,weeks:12}];
const LVL=['None','Basic','Comfortable','Strong'];
const opts=(a,v)=>a.map(x=>`<option ${x==v?'selected':''}>${h(x)}</option>`).join('');
const bar=p=>`<div class="bar" role="progressbar" aria-valuenow="${p}"><i style="width:${p}%"></i></div>`;
const txt=()=>(S.profile?.skills||[]).join(' ').toLowerCase();
const prefill=id=>Object.fromEntries(ROLES[id].skills.map(s=>{const m=(S.profile?.skills||[]).filter(x=>new RegExp(s.k).test(x.toLowerCase()));return[s.n,m.length?(m.some(x=>!/basic|beginner|intro|learning|novice/i.test(x))?2:1):0]}));
const stats=()=>{const t=S.roadmap?.phases.flatMap(p=>p.tasks)||[];const d=t.filter(x=>S.done?.[x.id]).length;return{t:t.length,d,p:t.length?Math.round(d/t.length*100):0}};

const body=()=>({profile:S.profile,role:S.role,levels:S.levels,mode:S.plan?.mode,strategy:S.plan?.strategy});
const realityBanner=()=>{const r=S.reality;if(!r)return'';
 if(r.status=='ok')return `<p class="note ok">Reality check: ${h(r.message)}</p>`;
 if(r.status=='applied')return `<section class="reality applied"><h3>Realistic plan applied</h3><p>${h(r.message)}</p></section>`;
 const sel=S.strategy||r.recommended;
 return `<section class="reality ${r.status}" aria-label="Reality check"><h3>Reality check: ${r.status=='risky'?'this plan needs adjusting':'this plan is a stretch'}</h3><p>${h(r.message)}</p><div class="row"><small>Realistic capacity <b>${r.realisticCapacity} h</b> · Estimated effort <b>${r.needHours} h</b></small><small>${r.coveragePct}% covered</small></div>${bar(Math.min(100,r.coveragePct))}
 <div role="radiogroup" aria-label="Trade-offs">${r.tradeoffs.map(t=>`<label class="task opt"><input type="radio" name="strat" data-strat="1" value="${h(t.id)}" ${sel==t.id?'checked':''}><span><b>${h(t.title)}</b>${t.id==r.recommended?' <span class="tag">Suggested</span>':''}<br>${h(t.detail)}</span></label>`).join('')}</div><button class="cta" data-a="apply">Apply Realistic Plan</button></section>`};
const cp=(n,w,l='Copy')=>`<button class="chip" data-a="copy" data-p="${n}" data-w="${w}">${l}</button>`;
const scafView=(x,n)=>`<div class="scaf"><p class="note">${h(x.estimate)}</p>
 <div class="row"><h4>Starter folder structure</h4>${cp(n,'tree')}</div><pre>${h(x.tree)}</pre>
 <h4>MVP milestones: build in this order</h4><ol>${x.milestones.map(m=>`<li>${h(m.task)} <span class="tag">${m.hours} h</span></li>`).join('')}</ol>
 <div class="row"><h4>README blueprint</h4>${cp(n,'readme')}</div><pre>${h(x.readme)}</pre>
 <div class="row"><h4>Resume bullet drafts</h4>${cp(n,'bullets','Copy all')}</div><p class="muted">Replace [brackets] with numbers you measured. Never claim results you did not achieve.</p>${x.bullets.map((b,j)=>`<div class="row bullet"><span>• ${h(b)}</span>${cp(n,'b'+j)}</div>`).join('')}</div>`;
function wizard(){const d=S.draft||(S.draft={interests:[],idealHours:10,hours:6,weeks:12,year:'1st',goal:GOALS[0]});$('#reset').hidden=true;$('main').classList.remove('wide');
 const body=[`<label>Degree / programme<input type="text" data-k="education" value="${h(d.education)}" placeholder="B.Tech Computer Science"></label><label>Year of study<select data-k="year">${opts(['1st','2nd','3rd','4th','Graduate'],d.year)}</select></label>`,
 `<label>Skills you have (comma separated)<input type="text" data-k="skillsText" value="${h(d.skillsText)}" placeholder="Python, HTML, SQL"></label><p><b>Interests</b></p>${INT.map(x=>`<button class="chip ${d.interests.includes(x)?'on':''}" data-a="int" data-v="${h(x)}">${h(x)}</button>`).join('')}`,
 `<label>Career goal<select data-k="goal">${opts(GOALS,d.goal)}</select></label><label>Ideal weekly hours (if life were quiet)<input type="number" min="1" max="60" data-k="idealHours" value="${h(d.idealHours)}"></label><label>Realistic weekly hours (after classes, exams, projects, part-time work)<input type="number" min="1" max="60" data-k="hours" value="${h(d.hours)}"></label><label>Target timeline (weeks)<input type="number" min="2" max="52" data-k="weeks" value="${h(d.weeks)}"></label>`][step];
 $('#app').innerHTML=`<h2>Where do you stand today?</h2><p class="muted">Tell us about you. Every recommendation is built from this.</p><section class="card"><div class="steps">${['Background','Skills & interests','Time & goal'].map((x,i)=>`<i class="${i<=step?'on':''}">${i+1}. ${x}</i>`).join('')}</div>
 <p class="muted">Quick fill: ${PRE.map((x,i)=>`<button class="chip" data-a="pre" data-v="${i}">${x.name}</button>`).join('')}</p>${body}
 <div class="row">${step?'<button class="ghost" style="color:var(--ink)" data-a="back">Back</button>':'<span></span>'}${step<2?'<button data-a="next">Next</button>':'<button class="cta" data-a="go">Build my plan</button>'}</div></section>`}

function ws(){const y=scrollY;$('#reset').hidden=false;const T=[['careers','Career paths'],['assess','Skill check'],['gap','Skill gap'],['roadmap','Roadmap'],['projects','Projects & prep'],['progress','Progress']];
 $('#app').innerHTML=`<nav>${T.map(([k,l])=>`<button class="tab ${k==tab?'on':''}" data-a="tab" data-v="${k}">${l}</button>`).join('')}</nav>${V[tab]()}`;scrollTo(0,y)}
const need=(m,t)=>`<div class="card"><p>${m}</p><button data-a="tab" data-v="${t}">Go there</button></div>`;
const V={
careers:()=>!S.careers?need('Complete your profile first.','careers'):`<h2>Career paths for you</h2><p class="note">${h(S.careers.nextStep)}</p><div class="grid">${S.careers.paths.map(c=>`<article class="card ${S.role==c.id?'sel':''}"><div class="row"><h3>${h(c.title)}</h3><b class="pct">${c.match}% fit</b></div><p>${h(c.why)}</p><p class="muted">To build: ${c.skills.map(h).join(', ')||'nothing major'}</p><p><b>Next step:</b> ${h(c.next)}</p><button data-a="target" data-v="${c.id}">${S.role==c.id?'Targeted. Check my skills':'Target this role'}</button></article>`).join('')}</div><p class="muted">Prefer another role? ${Object.entries(ROLES).map(([k,r])=>`<button class="chip" data-a="target" data-v="${k}">${h(r.title)}</button>`).join('')}</p>`,
assess:()=>!S.role?need('Pick a target role first.','careers'):`<h2>Quick skill check: ${h(ROLES[S.role].title)}</h2><p class="muted">Rate yourself honestly. We pre-filled what your profile suggests.</p><div class="card">${ROLES[S.role].skills.map(s=>`<div style="margin:10px 0"><b>${h(s.n)}</b><div>${LVL.map((l,i)=>`<label class="task" style="display:inline-flex;margin-right:14px"><input type="radio" name="${h(s.n)}" data-l="${h(s.n)}" value="${i}" ${(S.levels[s.n]??0)==i?'checked':''}>${l}</label>`).join('')}</div></div>`).join('')}<button class="cta" data-a="analyse">Analyse my gaps and build my roadmap</button></div>`,
gap:()=>!S.gap?need('Finish the skill check to see your gap analysis.','assess'):`<h2>${h(S.gap.role)}: where you stand</h2><div class="card"><div class="row"><b>Readiness</b><b>${S.gap.readiness}%</b></div>${bar(S.gap.readiness)}</div>
 <div class="card"><h3>You already have</h3><p>${S.gap.strengths.map(x=>`<span class="tag">${h(x)}</span> `).join('')||'<span class="muted">Starting fresh. That is fine.</span>'}</p></div>
 <div class="card"><h3>Skills to build, in priority order</h3><table><tr><th>Skill</th><th>Priority</th><th>Why</th></tr>${S.gap.gaps.map(g=>`<tr><td><b>${h(g.skill)}</b></td><td><span class="tag ${g.priority}">${g.priority}</span></td><td>${h(g.why)}</td></tr>`).join('')}</table></div>
 <div class="card"><h3>What to do next</h3><ol>${S.gap.nextSteps.map(x=>`<li>${h(x)}</li>`).join('')}</ol><button class="cta" data-a="tab" data-v="roadmap">See my roadmap</button></div>`,
roadmap:()=>{if(!S.roadmap)return need('Finish the skill check to generate your roadmap.','assess');const r=S.roadmap,st=stats();
 return `<h2>${h(r.role)} roadmap</h2>${realityBanner()}<p class="note">${h(r.summary)}</p>${S.insight?`<p class="note"><b>AI re-plan:</b> ${h(S.insight)}</p>`:''}<div class="card"><div class="row"><b>${st.d}/${st.t} tasks done</b><button data-a="readapt">Re-adapt plan</button></div>${bar(st.p)}</div>
 ${r.phases.map(p=>{const ok=p.tasks.every(t=>S.done[t.id]);return `<article class="card ${ok?'done':''}"><div class="row"><h3>${h(p.weeks)}: ${h(p.focus)}</h3><span class="tag">${p.hours} h</span></div><p class="muted">${h(p.activity)}</p>${p.tasks.map(t=>`<label class="task"><input type="checkbox" data-t="${t.id}" ${S.done[t.id]?'checked':''}>${h(t.text)}</label>`).join('')}<p><b>Milestone:</b> ${h(p.milestone)}</p></article>`}).join('')}`},
projects:()=>!S.projects?need('Finish the skill check first.','assess'):`<h2>Portfolio projects</h2>${S.projects.projects.map((p,n)=>`<article class="card"><div class="row"><h3>${h(p.t)}</h3><span class="tag">${h(p.l)}</span></div><p>${h(p.d)}</p><p class="muted">Skills: ${p.s.map(h).join(', ')}</p><b>Deliverables</b><ul>${p.del.map(x=>`<li>${h(x)}</li>`).join('')}</ul><button class="cta" data-a="scaffold" data-v="${n}">Scaffold Project</button>${S.scaf?.[n]?scafView(S.scaf[n],n):''}</article>`).join('')}<h2>Interview and opportunity prep</h2><div class="card"><ul>${S.projects.prep.map(x=>`<li>${h(x)}</li>`).join('')}</ul></div>`,
progress:()=>{if(!S.roadmap)return need('Your dashboard appears once you have a roadmap.','assess');const st=stats();
 return `<h2>Your progress</h2><div class="grid"><div class="card"><h3>Overall</h3><p class="pct">${st.p}%</p>${bar(st.p)}</div><div class="card"><h3>Role readiness</h3><p class="pct">${S.gap.readiness}%</p>${bar(S.gap.readiness)}</div></div>
 <div class="card"><h3>By phase</h3>${S.roadmap.phases.map(p=>{const d=p.tasks.filter(t=>S.done[t.id]).length,q=Math.round(d/p.tasks.length*100);return `<p>${h(p.weeks)} · ${h(p.focus)} (${q}%)</p>${bar(q)}`}).join('')}</div>
 <div class="card"><h3>Skills you have now</h3><p>${S.gap.strengths.map(x=>`<span class="tag">${h(x)}</span> `).join('')||'None yet'}</p></div>${(S.log||[]).length?`<div class="card"><h3>Re-plan history</h3><ul>${S.log.map(x=>`<li>${h(x)}</li>`).join('')}</ul></div>`:''}`}};

const A={
 int:({v})=>{const a=S.draft.interests;a.includes(v)?a.splice(a.indexOf(v),1):a.push(v);wizard()},
 pre:({v})=>{S.draft={...PRE[v]};step=0;wizard()},next:()=>{step++;wizard()},back:()=>{step--;wizard()},
 tab:({v})=>{tab=v;ws()},
 async go(){const d=S.draft;S.profile={education:d.education||'Not specified',year:d.year,skills:(d.skillsText||'').split(',').map(x=>x.trim()).filter(Boolean),interests:d.interests,goal:d.goal,hours:+d.hours||5,idealHours:Math.max(+d.idealHours||0,+d.hours||5),weeks:+d.weeks||8};S.profile.origWeeks=S.profile.weeks;S.plan=null;S.strategy=null;S.scaf={};S.reality=null;
  S.role=null;S.gap=S.roadmap=S.projects=S.insight=null;S.log=[];S.done={};load('Mapping career paths to your profile…');
  try{S.careers=await api('careers',{profile:S.profile})}catch(e){return fail(e)}
  const g=Object.entries(ROLES).find(([,r])=>r.title.toLowerCase().split(' ')[0]==d.goal.toLowerCase().split(' ')[0]&&!/not/i.test(d.goal));if(g){S.role=g[0];S.levels=prefill(g[0])}
  tab='careers';save();ws()},
 target:({v})=>{S.role=v;S.levels=prefill(v);S.gap=S.roadmap=S.projects=S.reality=null;S.plan=null;S.strategy=null;S.scaf={};S.profile.weeks=S.profile.origWeeks||S.profile.weeks;tab='assess';save();ws()},
 async analyse(){S.plan=null;S.strategy=null;S.scaf={};S.profile.weeks=S.profile.origWeeks||S.profile.weeks;const b=body();load('AI is analysing your gaps and planning your weeks…');
  try{[S.gap,S.roadmap,S.projects,S.reality]=await Promise.all([api('gap',b),api('roadmap',b),api('projects',b),api('reality',b)])}catch(e){return fail(e)}
  S.done={};S.insight=null;tab='gap';save();ws()},
 async readapt(){const ph=S.roadmap.phases,progress={};let used=0;
  for(const p of ph){const f=p.tasks.filter(t=>S.done[t.id]).length/p.tasks.length;used+=f*(p.endWeek-p.startWeek+1);if(p.skill)progress[p.skill]=f}
  if(!used)return alert('Tick off some tasks first so the plan can adapt to your progress.');
  load('Re-adapting your plan to your progress…');
  try{const r=await api('readapt',{...body(),progress,weeksUsed:Math.round(used)});
   S.levels=r.levels;S.gap=r.gap;S.reality=r.reality;S.roadmap=r.roadmap;S.profile.weeks=r.roadmap.weeks;S.done={};S.insight=r.insight;(S.log=S.log||[]).push(r.insight)}catch(e){return fail(e)}
  tab='roadmap';save();ws()},
 async apply(){const r=S.reality,id=S.strategy||r.recommended;
  if(Object.values(S.done).some(Boolean)&&!confirm('Applying a realistic plan regenerates your roadmap, so ticked tasks will reset. Continue?'))return;
  const t=r.tradeoffs.find(x=>x.id==id)||r.tradeoffs[0];if(t.id=='extend'&&t.weeks)S.profile.weeks=t.weeks;
  S.plan={mode:'realistic',strategy:t.id};S.strategy=t.id;const b=body();load('Rebuilding your roadmap around your realistic hours…');
  try{[S.roadmap,S.reality]=await Promise.all([api('roadmap',b),api('reality',b)])}catch(e){return fail(e)}
  S.done={};S.insight=null;tab='roadmap';save();ws()},
 async scaffold({v},b){b.disabled=true;b.textContent='Scaffolding…';S.scaf=S.scaf||{};
  try{S.scaf[v]=await api('scaffold',{...body(),project:S.projects.projects[v]})}catch(e){alert('Could not scaffold: '+e.message)}
  save();ws()},
 async copy({p,w},b){const x=S.scaf[p],t=w=='tree'?x.tree:w=='readme'?x.readme:w=='bullets'?x.bullets.map(y=>'• '+y).join('\n'):x.bullets[+w.slice(1)];
  try{await navigator.clipboard.writeText(t);const o=b.textContent;b.textContent='Copied ✓';setTimeout(()=>b.textContent=o,1200)}catch{alert('Copy failed. Select the text and copy it manually.')}}};
const fail=e=>{$('#app').innerHTML=`<div class="card"><p>Something went wrong (${h(e.message)}). Check the server is running, then try again.</p><button data-a="tab" data-v="careers">Back</button></div>`};
$('#app').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a]?.(b.dataset,b)});
$('#app').addEventListener('input',e=>{const t=e.target.dataset;if(t.k)S.draft[t.k]=e.target.value;if(t.l){S.levels[t.l]=+e.target.value;save()}if(t.strat){S.strategy=e.target.value;save()}
 if(t.t){S.done[t.t]=e.target.checked;save();ws()}});
$('#reset').onclick=()=>{localStorage.removeItem('pf');S={};step=0;window.start()};
(async()=>{try{const[st,r]=await Promise.all([fetch('/api/status').then(r=>r.json()),fetch('/api/roles').then(r=>r.json())]);ROLES=r;
 const m=$('#mode');m.textContent=st.ai?`Live AI · ${st.provider} · ${st.model}`:'Demo mode · no API key';m.className='badge '+(st.ai?'live':'');}catch{}
 window.boot()})();
