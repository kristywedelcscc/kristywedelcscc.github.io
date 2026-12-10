/* Shared engine for SPARK module pages. Each page defines window.MODULE before loading this file.
   MODULE = { id, title, intro, steps:[{title,label,body:()=>html, obj:[]}], labels:{key:"Label"} }
   Step labels start with "Learn", "Practice" or "Record"; the course outline groups steps by that word.
   Look and behavior follow Think First (../index.html): course outline, lesson completion, save status,
   required quick checks with feedback, skip link and focus on the lesson heading. */
(function(){
const CONFIG = {
  // Same Google Sheet web app as the Think First exercise. Each row is tagged with the module id.
  SHEET_URL: "https://script.google.com/macros/s/AKfycbxWJ4I0YLUV_H2Z47B6_9mnbWLFUIzLnuS18ruajb4w7g4-RYVyOsGeDo69jRdKeFbuHg/exec",
  BOODLEBOX_LINK: "https://box.boodle.ai/launch/chat"
};
const COHORTS = {
  student:{name:"Student"}, faculty:{name:"Faculty"}, k12:{name:"K–12 educator"},
  workforce:{name:"Workforce"}, technical:{name:"Technical"}
};
const M = window.MODULE;
M.labels = Object.assign({}, M.labels, {skillUse:"Where I used this module's thinking", debrief:"What I learned comparing with someone else"});
document.body.classList.add("module-workspace");
const KEY = "spark-"+M.id+"-v1";
let storageAvailable = true;
let S = load();
/* Learner profile shared by every module on this site: one private code links a learner's rows across modules. */
const PKEY="spark-learner-v1", PFIELDS=["learnerCode","org","section","consent"];
function newCode(){ const c="ABCDEFGHJKMNPQRSTUVWXYZ23456789"; let x=""; const r=(window.crypto&&crypto.getRandomValues)?crypto.getRandomValues(new Uint8Array(6)):Array.from({length:6},()=>Math.floor(Math.random()*256)); for(let i=0;i<6;i++) x+=c[r[i]%c.length]; return "SPK-"+x; }
function loadProfile(){ try{ return JSON.parse(localStorage.getItem(PKEY)||"{}"); }catch(e){ return {}; } }
function saveProfile(){ try{ const p=loadProfile(); PFIELDS.forEach(k=>{ if(S.a[k]) p[k]=S.a[k]; }); localStorage.setItem(PKEY,JSON.stringify(p)); }catch(e){} }
(function(){ const p=loadProfile(); if(!p.learnerCode){ p.learnerCode=newCode(); try{ localStorage.setItem(PKEY,JSON.stringify(p)); }catch(e){} } PFIELDS.forEach(k=>{ if(!S.a[k] && p[k]) S.a[k]=p[k]; }); })();
function load(){ try{ const v=localStorage.getItem(KEY); return v ? JSON.parse(v) : {step:0,a:{}}; }catch(e){ storageAvailable=false; return {step:0,a:{}}; } }
function setSaveStatus(ok){
  const st=document.getElementById("save-status"); if(!st) return;
  st.classList.toggle("unsaved",!ok);
  st.firstChild.textContent = ok ? "Saved on this device" : "Can't save on this device. Download a backup. ";
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); storageAvailable=true; setSaveStatus(true); }catch(e){ storageAvailable=false; setSaveStatus(false); } }
const A = () => S.a;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cohort = () => A().cohort || "";

/* ---------- helpers available to module pages ---------- */
const KCREG = {};
const H = window.H = {
  esc, A, cohort, CONFIG, COHORTS,
  ta(key,label,hint,req){ return `<label class="q" for="${key}">${esc(label)}${req?" *":""}${hint?`<span class="hint">${hint}</span>`:""}</label><textarea id="${key}" data-k="${key}" ${req?"data-req":""}>${esc(A()[key])}</textarea>`; },
  tx(key,label,hint,req,type){ return `<label class="q" for="${key}">${esc(label)}${req?" *":""}${hint?`<span class="hint">${hint}</span>`:""}</label><input type="${type||"text"}" id="${key}" data-k="${key}" ${req?"data-req":""} value="${esc(A()[key])}">`; },
  radio(key,label,opts,req){ return `<fieldset class="choice-fieldset"><legend class="q field-legend">${esc(label)}${req?" *":""}</legend><div class="choices" ${req?`data-reqradio="${key}"`:""}>${opts.map(o=>`<label><input type="radio" name="${key}" data-k="${key}" value="${esc(o)}" ${A()[key]===o?"checked":""}> ${esc(o)}</label>`).join("")}</div></fieldset>`; },
  note: t => `<div class="note">${t}</div>`,
  copy(text){ return `<div class="copyrow"><div class="quote">${esc(text)}</div><button class="secondary small" data-copy="${esc(text)}">Copy</button></div>`; },
  recall(label,key){ const v=A()[key]; return v ? `<div class="recall"><b>${esc(label)}</b>${esc(v)}</div>` : ""; },
  /* Box with the text for the learner's cohort. map = {student:"...", faculty:"...", ...} */
  forYou(map,title){ const c=cohort(); const t=map[c]; if(!t) return ""; return `<div class="cohort"><b>${esc(title||("For "+COHORTS[c].name.toLowerCase()+"s"))}</b>${t}</div>`; },
  /* Table with one row per cohort; the learner's row is highlighted. rows = {student:[cells], ...} */
  cohortTable(headers,rows){ const c=cohort(); return `<div class="table-scroll"><table class="t"><thead><tr><th>Group</th>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${Object.keys(COHORTS).filter(k=>rows[k]).map(k=>`<tr class="${k===c?"mine":""}"><td><strong>${esc(COHORTS[k].name)}</strong>${k===c?"<br><span class=\"hint\">Your group</span>":""}</td>${rows[k].map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`; },
  table(headers,rows){ return `<div class="table-scroll"><table class="t"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`; },
  /* Quick check, styled like Think First's: an answer is needed to continue, with instant feedback. */
  kc(key,q,opts,correct,why){ KCREG[key]=opts[correct]; const v=A()[key]; const i=opts.indexOf(v); const ok=i===correct;
    const fb = i<0 ? "" : (ok ? "Correct. "+why : "Not quite. "+why);
    return `<section class="quick-check" data-kc-key="${key}" aria-labelledby="${key}-title"><h3 id="${key}-title" tabindex="-1">Quick check</h3><p>${esc(q)}</p><fieldset class="choice-fieldset"><legend class="q field-legend">Choose one answer</legend><div class="choices" style="flex-direction:column">${opts.map((o,j)=>`<label><input type="radio" name="${key}" data-k="${key}" data-kc="${j===correct?"1":"0"}" value="${esc(o)}" ${v===o?"checked":""}> ${esc(o)}</label>`).join("")}</div></fieldset><p class="hint">This is practice, not a graded test. Choose an answer to see feedback before continuing.</p><p class="quick-check-feedback ${i<0?"":(ok?"correct":"retry")}" id="${key}-feedback" role="status" aria-live="polite" data-why="${esc(why)}">${esc(fb)}</p></section>`; },
  debrief(){ return (M.skill?`<div class="skill-box skill-box-small"><p class="skill-kicker">The thinking you practiced</p><p class="skill-name">${esc(M.skill.name)}</p></div>`:"") + H.ta("skillUse","Point to one moment in this module where you did this kind of thinking. What did you notice or decide?","",true) + H.ta("debrief","Compare your record with a partner, a classmate or your course discussion board. Where did your reasoning differ, and why?","If you're working alone, skip this or come back after you've compared.",false); },
  boodle(){ return CONFIG.BOODLEBOX_LINK ? `<a href="${esc(CONFIG.BOODLEBOX_LINK)}" target="_blank" rel="noopener">Open BoodleBox</a>` : "Open your college's BoodleBox"; }
};

/* ---------- standard pages ---------- */
const WELCOME = { title:"Welcome", label:"Before you start", phase:"Get started", body:()=>`
  ${M.intro}
  ${M.skill?`<div class="skill-box"><p class="skill-kicker">The thinking you practice</p><p class="skill-name">${esc(M.skill.name)}</p><p>${M.skill.why}</p></div>`:""}
  <p>AI is what you practice on. Your thinking is what you build. Every module asks you to work it out yourself first, then question what AI gives back, check what matters, and explain your decision.</p>
  <p><strong>How this module works:</strong> Learn (about 15–20 min), Practice in BoodleBox (about 30–40 min), then Record your reasoning (about 10 min). Your answers save in this browser as you go.</p>
  ${H.note("Use made-up information only. Don't enter anything personal, no student, client or customer information, and no passwords or keys, in BoodleBox or on this page.")}
  ${H.tx("name","Your name","",true)}
  ${H.tx("learnerCode","Your SPARK code","This code links your work across modules. It fills in automatically on this device. Write it down; if you switch devices, type it here.",true)}
  ${H.tx("org","Your college, school or organization","",true)}
  ${H.tx("section","Class, section or cohort name, if you have one","",false)}
  ${H.radio("consent","May we use your answers, without your name, to study and improve this course?",["Yes","No"],true)}
  <p class="hint">Your answer doesn't change anything in the module. Your name is never included in research results.</p>
  <fieldset class="choice-fieldset"><legend class="q field-legend">Which group fits you best? *<span class="hint">Examples and activities adjust to your group. Community learners: pick Student or Workforce, whichever examples fit your life better.</span></legend>
  <div class="choices groups" data-reqradio="cohort">${Object.entries(COHORTS).map(([k,g])=>`<label><span><input type="radio" name="cohort" data-k="cohort" value="${k}" ${cohort()===k?"checked":""}> <strong>${esc(g.name)}</strong></span></label>`).join("")}</div></fieldset>`};
const FEEDBACK = { title:"How the module worked", label:"Last page · about 3 min", phase:"Wrap up", body:()=>`
  <p>Thank you for testing this module. Honest answers help most.</p>
  ${H.tx("minutes","About how long did the whole module take, in minutes?","",false,"number")}
  ${H.radio("clear","Were the instructions clear enough to follow on your own?",["Yes","Mostly","No"])}
  ${H.radio("learnLength","Was the Learn part the right length?",["Too short","About right","Too long"])}
  ${H.ta("broke","What broke or confused you?")}
  ${H.ta("otherGroup","Would this work for a different group than yours? What would you change?")}`};
const DONE = { title:"Thank you", label:"Done", done:true, body:()=>`
  <p>${S.sent==="ok"?"Your answers were sent. Thank you for testing this module!":"Thank you for testing this module!"}</p>
  ${S.sent==="fail"?H.note("We couldn't send your answers automatically. Please click <strong>Download my answers</strong> and email the file to the person who invited you."):""}
  <p><button class="secondary" id="download">Download my answers</button></p>
  <p><a href="./">Back to all modules</a></p>
  <p class="hint">Starting over clears your answers from this browser.</p>
  <p><button class="secondary small" id="restart">Start over</button></p>`};
const STEPS = [WELCOME, ...M.steps, FEEDBACK, DONE];
const LABELS = Object.assign({name:"Name",learnerCode:"SPARK code",org:"Organization",section:"Section",consent:"Research consent",cohort:"Group"}, M.labels, {minutes:"Minutes taken",clear:"Instructions clear?",learnLength:"Learn part length",broke:"What broke or confused me",otherGroup:"Would it work for another group?"});

/* Course outline: group lessons by the first word of their label. */
function phaseOf(st){ if(st.phase) return st.phase; const w=(st.label||"").split(/[\s·]/)[0]; return ["Learn","Practice","Record"].includes(w)?w:"Learn"; }
const LESSONS = STEPS.length-1; // the thank-you page isn't a lesson
const PHASES = [];
for(let i=0;i<LESSONS;i++){ const p=phaseOf(STEPS[i]); let ph=PHASES.find(x=>x.title===p); if(!ph){ ph={title:p,steps:[]}; PHASES.push(ph); } ph.steps.push(i); }
function navLabel(i){
  const p=phaseOf(STEPS[i]), ph=PHASES.find(x=>x.title===p), n=ph.steps.indexOf(i)+1, many=ph.steps.length>1;
  if(p==="Get started") return {marker:"i",status:"Start"};
  if(p==="Wrap up") return {marker:"F",status:"Feedback"};
  return {marker:p[0]+(many?n:""), status:p+(many?` ${n} of ${ph.steps.length}`:"")};
}

function reviewKey(i){ return "review_"+String(i).padStart(2,"0")+"_"+STEPS[i].title.toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/_$/,""); }
function reviewBox(i){ const k=reviewKey(i); const has=A()[k]; return `<details class="review" ${has?"open":""}><summary>Reviewer comment on this page (optional)</summary><span class="hint">Anything unclear, too long, broken or missing on this page? This goes to the course designer, not into your notes.</span><textarea data-k="${k}" aria-label="Reviewer comment on this page">${esc(has)}</textarea></details>`; }
function chips(st){ const a=st.obj||[]; if(!a.length && !M.skill) return ""; return `<div class="chips" aria-label="SPARK objectives"><span class="chipslabel">SPARK objectives:</span>${M.skill?`<span class="chip chip-skill">Thinking: ${esc(M.skill.name)}</span>`:""}${a.map(t=>`<span class="chip">${esc(t)}</span>`).join("")}</div>`; }

function notesPanel(){
  const a=A(), skip=new Set(["name","cohort"]);
  const keys=Object.keys(M.labels).filter(k=>a[k] && !skip.has(k));
  if(!keys.length) return `<p class="empty">As you answer, your notes appear here so you can refer back to them.</p>`;
  return `<dl class="notes">${keys.map(k=>`<dt>${esc(LABELS[k])}</dt><dd>${esc(a[k])}</dd>`).join("")}</dl>`;
}
function renderOutline(){
  const done=S.completed||[], active=S.step<LESSONS?S.step:null;
  const el=document.getElementById("course-nav-list"); if(!el) return;
  el.innerHTML=PHASES.map(ph=>{
    const n=ph.steps.filter(i=>done.includes(i)).length, isActive=ph.steps.includes(active);
    const items=ph.steps.map(i=>{ const L=navLabel(i), d=done.includes(i);
      return `<button type="button" data-step="${i}" ${i>0&&!cohort()?"disabled":""} aria-current="${i===active?"step":"false"}" aria-label="${esc(ph.title)}, ${esc(L.status)}: ${esc(STEPS[i].title)}${d?", complete":""}"><span class="lesson-number">${d?"✓":esc(L.marker)}</span><span><span class="lesson-title">${esc(STEPS[i].title)}</span><br><span class="lesson-status">${d?"Complete":esc(L.status)}</span></span></button>`; }).join("");
    return `<details class="course-phase ${isActive?"active":""}"><summary><span class="course-phase-title">${esc(ph.title)}</span><span class="course-phase-current">${isActive?esc(navLabel(active).status):""}</span><span class="course-phase-count">${n}/${ph.steps.length} complete</span></summary><div class="course-phase-items">${items}</div></details>`;
  }).join("");
  el.querySelectorAll("[data-step]").forEach(b=>b.addEventListener("click",()=>goTo(Number(b.dataset.step))));
  syncPhases();
}
function setupNavDisclosure(){
  const nav=document.querySelector(".course-nav"), list=document.getElementById("course-nav-list");
  if(!nav||!list) return;
  const disclosure=document.createElement("details");
  disclosure.className="module-nav-disclosure";
  const summary=document.createElement("summary");
  summary.textContent="Course outline";
  disclosure.append(summary);
  const label=nav.querySelector(".course-nav-label");
  if(label) disclosure.append(label);
  disclosure.append(list);
  nav.replaceChildren(disclosure);
  const media=window.matchMedia("(min-width: 701px)");
  const syncLayout=()=>document.body.classList.toggle("module-nav-collapsed",!disclosure.open);
  disclosure.addEventListener("toggle",syncLayout);
  const syncBreakpoint=event=>{ disclosure.open=event.matches; syncLayout(); };
  disclosure.open=media.matches;
  syncLayout();
  if(media.addEventListener) media.addEventListener("change",syncBreakpoint);
  else media.addListener(syncBreakpoint);
}
function syncPhases(){ const desk=window.matchMedia("(min-width: 701px)").matches; document.querySelectorAll(".course-phase").forEach(p=>{ p.open=desk; }); }
window.addEventListener("resize",syncPhases);

function render(){
  const st=STEPS[S.step], last=STEPS.length-2;
  const c=cohort();
  document.getElementById("step").innerHTML =
    (c && S.step>0 && !st.done ? `<div class="groupbar"><div class="gq">${esc(M.title)}</div><div class="gmeta">Your group: <strong>${esc(COHORTS[c].name)}</strong> <button type="button" id="chgroup">Change</button></div></div>` : "") +
    `<p class="steplabel">${esc(st.label)}</p><h2 tabindex="-1">${esc(st.title)}</h2>${chips(st)}${st.body()}<div id="err" class="error" role="alert"></div>` +
    (st.done ? "" : reviewBox(S.step)) +
    (st.done ? "" : `<div class="nav">${S.step>0?`<button class="secondary" id="back">Back</button>`:"<span></span>"}<button class="primary" id="next">${S.step===last?"Submit":"Next"}</button></div>`);
  document.getElementById("notes").innerHTML=notesPanel();
  const done=(S.completed||[]).length, pct=Math.round(done/LESSONS*100);
  document.getElementById("bar").style.width=pct+"%";
  const pb=document.querySelector(".progress"); if(pb){ pb.setAttribute("aria-valuenow",String(pct)); pb.setAttribute("aria-valuetext",`${done} of ${LESSONS} lessons complete`); }
  const pl=document.getElementById("progress-label"); if(pl) pl.textContent=`${done} of ${LESSONS} lessons complete`;
  setSaveStatus(storageAvailable);
  renderOutline();
  wire();
}
function focusHeading(){ const h=document.querySelector("#step h2"); if(h) h.focus({preventScroll:true}); }
function goTo(i){ S.step=Math.max(0,Math.min(STEPS.length-1,i)); save(); render(); window.scrollTo({top:0,behavior:"smooth"}); focusHeading(); }
function go(d,complete){ if(complete && S.step<LESSONS){ S.completed=S.completed||[]; if(!S.completed.includes(S.step)){ S.completed.push(S.step); ping(S.step); } } goTo(S.step+d); }
/* Light progress record (no answers): shows where learners stop. */
function ping(i){ if(!CONFIG.SHEET_URL) return; try{ fetch(CONFIG.SHEET_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({type:"progress",at:new Date().toISOString(),module:M.id,learnerCode:A().learnerCode||"",org:A().org||"",cohort:(COHORTS[cohort()]||{}).name||"",step:i,lesson:STEPS[i].title,consent:A().consent||""})}); }catch(e){} }
/* Quick checks and planted-error items, scored for the Sheet. */
function scoreRow(row){
  let n=0, right=0;
  STEPS.forEach(st=>{ try{ st.body(); }catch(e){} });
  Object.entries(KCREG).forEach(([k,correct])=>{ const v=A()[k]; n++; if(v===undefined) return; const ok=v===correct; if(ok) right++; row["qc_"+k]=v; row["qc_"+k+"_correct"]=ok?1:0; });
  row.quickChecks = n ? right+"/"+n : "";
  Object.entries(M.planted||{}).forEach(([name,items])=>{ let found=0,missed=0,falseAlarm=0;
    items.forEach(([k,isPlanted])=>{ const v=A()[k]; row[k]=v||""; if(isPlanted){ if(v==="Question it") found++; else missed++; } else if(v==="Question it") falseAlarm++; });
    row[name+"_found"]=found; row[name+"_of"]=items.filter(x=>x[1]).length; row[name+"_falseAlarms"]=falseAlarm; });
}
function updateKc(el){
  const fb=document.getElementById(el.dataset.k+"-feedback"); if(!fb) return;
  const ok=el.dataset.kc==="1", why=fb.dataset.why||"";
  fb.textContent=(ok?"Correct. ":"Not quite. ")+why; fb.classList.toggle("correct",ok); fb.classList.toggle("retry",!ok);
}
function wire(){
  document.querySelectorAll("#step [data-k]").forEach(el=>{
    const ev = el.type==="radio" ? "change" : "input";
    el.addEventListener(ev, ()=>{ if(el.type==="radio" && !el.checked) return; A()[el.dataset.k]=el.value; save(); if(PFIELDS.includes(el.dataset.k)) saveProfile();
      if(el.dataset.kc) updateKc(el);
      if(el.dataset.k==="cohort"){ const y=window.scrollY; render(); window.scrollTo(0,y); return; }
      document.getElementById("notes").innerHTML=notesPanel(); });
  });
  document.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",()=>{
    const t=b.dataset.copy, done=()=>{ b.textContent="Copied"; setTimeout(()=>b.textContent="Copy",1500); };
    try{ navigator.clipboard.writeText(t).then(done,()=>fallbackCopy(t,done)); }catch(e){ fallbackCopy(t,done); }
  }));
  const back=document.getElementById("back"); if(back) back.onclick=()=>go(-1);
  const next=document.getElementById("next"); if(next) next.onclick=()=>{ if(valid()) { S.step===STEPS.length-2 ? submit() : go(1,true); } };
  const dl=document.getElementById("download"); if(dl) dl.onclick=download;
  const rs=document.getElementById("restart"); if(rs) rs.onclick=()=>{ S={step:0,a:{}}; const p=loadProfile(); PFIELDS.forEach(k=>{ if(p[k]) S.a[k]=p[k]; }); save(); render(); window.scrollTo(0,0); focusHeading(); };
  const cg=document.getElementById("chgroup"); if(cg) cg.onclick=()=>{ S.step=0; save(); render(); window.scrollTo(0,0); focusHeading(); };
}
function fallbackCopy(t,done){ const x=document.createElement("textarea"); x.value=t; document.body.appendChild(x); x.select(); try{document.execCommand("copy"); done();}catch(e){} x.remove(); }
function valid(){
  const missing=[];
  document.querySelectorAll("#step [data-req]").forEach(el=>{ if(!String(el.value).trim()) missing.push(el); });
  document.querySelectorAll("#step [data-reqradio]").forEach(el=>{ if(!A()[el.dataset.reqradio]) missing.push(el); });
  const kcMissing=[...document.querySelectorAll("#step [data-kc-key]")].filter(el=>!A()[el.dataset.kcKey]);
  const err=document.getElementById("err");
  if(missing.length||kcMissing.length){
    err.textContent = missing.length ? "Please fill in the items marked with *." : "Choose an answer in the quick check to see feedback before continuing.";
    const first=missing[0]||kcMissing[0].querySelector("h3");
    first.scrollIntoView({behavior:"smooth",block:"center"}); if(first.focus) first.focus({preventScroll:true});
    return false;
  }
  err.textContent=""; return true;
}
async function submit(){
  if(!String(A().name||"").trim() || !cohort()){ goTo(0); valid(); return; }
  S.completed=S.completed||[]; if(!S.completed.includes(S.step)) S.completed.push(S.step);
  const btn=document.getElementById("next"); btn.disabled=true; btn.textContent="Sending…";
  const row={submittedAt:new Date().toISOString(), module:M.id};
  Object.keys(LABELS).forEach(k=>row[k]= k==="cohort" ? (COHORTS[cohort()]||{}).name||"" : (A()[k]||""));
  STEPS.forEach((st,i)=>{ if(!st.done) row[M.id+"_"+reviewKey(i)] = A()[reviewKey(i)]||""; });
  scoreRow(row); row.type="response";
  if(!CONFIG.SHEET_URL){ S.sent="fail"; }
  else{ try{ await fetch(CONFIG.SHEET_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(row)}); S.sent="ok"; }catch(e){ S.sent="fail"; } }
  S.step=STEPS.length-1; save(); render(); window.scrollTo({top:0}); focusHeading();
}
function download(){
  const a=A(); let t=M.title+"\n\n";
  Object.keys(LABELS).forEach(k=>{ if(a[k]) t+=LABELS[k]+":\n"+(k==="cohort"?(COHORTS[a[k]]||{}).name:a[k])+"\n\n"; });
  STEPS.forEach((st,i)=>{ const v=a[reviewKey(i)]; if(v) t+="Reviewer comment, "+st.title+":\n"+v+"\n\n"; });
  const blob=new Blob([t],{type:"text/plain"}), u=URL.createObjectURL(blob);
  const l=document.createElement("a"); l.href=u; l.download=M.id+"-notes.txt"; l.click(); setTimeout(()=>URL.revokeObjectURL(u),1000);
}
let resetTimer;
document.getElementById("reset").onclick=function(){
  if(!this.classList.contains("arm")){ this.classList.add("arm"); this.textContent="Erase all answers?"; clearTimeout(resetTimer); resetTimer=setTimeout(()=>{ this.classList.remove("arm"); this.textContent="Reset"; },4000); return; }
  clearTimeout(resetTimer); try{ localStorage.removeItem(KEY); }catch(e){} S={step:0,a:{}}; save(); this.classList.remove("arm"); this.textContent="Reset"; render(); window.scrollTo(0,0); focusHeading();
};
const bk=document.getElementById("backup-download"); if(bk) bk.onclick=download;
if(S.step>0 && !cohort()) S.step=0;
setupNavDisclosure();
save();
render();
})();
