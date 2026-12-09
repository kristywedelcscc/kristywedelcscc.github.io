/* Shared engine for SPARK module pages. Each page defines window.MODULE before loading this file.
   MODULE = { id, title, eyebrow, minutes, intro, steps:[{title,label,body:()=>html, obj:[]}], labels:{key:"Label"} } */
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
const KEY = "spark-"+M.id+"-v1";
let S = load();
function load(){ try{ return JSON.parse(localStorage.getItem(KEY)) || {step:0,a:{}} }catch(e){ return {step:0,a:{}} } }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)) }catch(e){} }
const A = () => S.a;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cohort = () => A().cohort || "";

/* ---------- helpers available to module pages ---------- */
const H = window.H = {
  esc, A, cohort, CONFIG, COHORTS,
  ta(key,label,hint,req){ return `<label class="q" for="${key}">${esc(label)}${req?" *":""}${hint?`<span class="hint">${hint}</span>`:""}</label><textarea id="${key}" data-k="${key}" ${req?"data-req":""}>${esc(A()[key])}</textarea>`; },
  tx(key,label,hint,req,type){ return `<label class="q" for="${key}">${esc(label)}${req?" *":""}${hint?`<span class="hint">${hint}</span>`:""}</label><input type="${type||"text"}" id="${key}" data-k="${key}" ${req?"data-req":""} value="${esc(A()[key])}">`; },
  radio(key,label,opts,req){ return `<fieldset style="border:0;padding:0;margin:0"><legend class="q" style="font-weight:600;margin:18px 0 6px">${esc(label)}${req?" *":""}</legend><div class="choices" ${req?`data-reqradio="${key}"`:""}>${opts.map(o=>`<label><input type="radio" name="${key}" data-k="${key}" value="${esc(o)}" ${A()[key]===o?"checked":""}> ${esc(o)}</label>`).join("")}</div></fieldset>`; },
  note: t => `<div class="note">${t}</div>`,
  copy(text){ return `<div class="copyrow"><div class="quote">${esc(text)}</div><button class="secondary small" data-copy="${esc(text)}">Copy</button></div>`; },
  recall(label,key){ const v=A()[key]; return v ? `<div class="recall"><b>${esc(label)}</b>${esc(v)}</div>` : ""; },
  /* Box with the text for the learner's cohort. map = {student:"...", faculty:"...", ...} */
  forYou(map,title){ const c=cohort(); const t=map[c]; if(!t) return ""; return `<div class="cohort"><b>${esc(title||("For "+COHORTS[c].name.toLowerCase()+"s"))}</b>${t}</div>`; },
  /* Table with one row per cohort; the learner's row is highlighted. rows = {student:[cells], ...} */
  cohortTable(headers,rows){ const c=cohort(); return `<table class="t"><thead><tr><th>Cohort</th>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${Object.keys(COHORTS).filter(k=>rows[k]).map(k=>`<tr class="${k===c?"mine":""}"><td><strong>${esc(COHORTS[k].name)}</strong></td>${rows[k].map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`; },
  table(headers,rows){ return `<table class="t"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`; },
  /* Knowledge check: shows feedback once answered. */
  kc(key,q,opts,correct,why){ const v=A()[key]; const i=opts.indexOf(v); const fb = i<0 ? "" : (i===correct ? `<div class="fb ok">Correct. ${why}</div>` : `<div class="fb no">Not quite. ${why}</div>`);
    return `<div class="kc"><fieldset style="border:0;padding:0;margin:0"><legend class="q" style="font-weight:600;margin:0 0 6px">Knowledge check: ${esc(q)}</legend><div class="choices" style="flex-direction:column">${opts.map(o=>`<label><input type="radio" name="${key}" data-k="${key}" data-kc="1" value="${esc(o)}" ${v===o?"checked":""}> ${esc(o)}</label>`).join("")}</div></fieldset>${fb}</div>`; },
  boodle(){ return CONFIG.BOODLEBOX_LINK ? `<a href="${esc(CONFIG.BOODLEBOX_LINK)}" target="_blank" rel="noopener">Open BoodleBox</a>` : "Open your college's BoodleBox"; }
};

/* ---------- standard pages ---------- */
const WELCOME = { title:"Welcome", label:"Before you start", body:()=>`
  ${M.intro}
  <p><strong>How this module works:</strong> Learn (about 15–20 min), Practice in BoodleBox (about 30–40 min), then Record your reasoning (about 10 min). Your answers save in this browser as you go.</p>
  ${H.note("Use made-up information only. Don't enter anything personal, no student, client or customer information, and no passwords or keys, in BoodleBox or on this page.")}
  ${H.tx("name","Your name","",true)}
  <fieldset style="border:0;padding:0;margin:0"><legend class="q" style="font-weight:600;margin:18px 0 6px">Which group fits you best? *<span class="hint">Examples and activities adjust to your group.</span></legend>
  <div class="choices groups" data-reqradio="cohort">${Object.entries(COHORTS).map(([k,g])=>`<label><span><input type="radio" name="cohort" data-k="cohort" value="${k}" ${cohort()===k?"checked":""}> <strong>${esc(g.name)}</strong></span></label>`).join("")}</div></fieldset>`};
const FEEDBACK = { title:"How the module worked", label:"Last page · about 3 min", body:()=>`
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
const LABELS = Object.assign({name:"Name",cohort:"Group"}, M.labels, {minutes:"Minutes taken",clear:"Instructions clear?",learnLength:"Learn part length",broke:"What broke or confused me",otherGroup:"Would it work for another group?"});

function reviewKey(i){ return "review_"+String(i).padStart(2,"0")+"_"+STEPS[i].title.toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/_$/,""); }
function reviewBox(i){ const k=reviewKey(i); const has=A()[k]; return `<details class="review" ${has?"open":""}><summary>Reviewer comment on this page (optional)</summary><span class="hint">Anything unclear, too long, broken or missing on this page? This goes to the course designer, not into your notes.</span><textarea data-k="${k}" aria-label="Reviewer comment on this page">${esc(has)}</textarea></details>`; }
function chips(st){ const a=st.obj||[]; if(!a.length) return ""; return `<div class="chips" aria-label="SPARK objectives"><span class="chipslabel">SPARK objectives:</span>${a.map(t=>`<span class="chip">${esc(t)}</span>`).join("")}</div>`; }

function notesPanel(){
  const a=A(), skip=new Set(["name","cohort"]);
  const keys=Object.keys(M.labels).filter(k=>a[k] && !skip.has(k));
  if(!keys.length) return `<p class="empty">As you answer, your notes appear here so you can refer back to them.</p>`;
  return `<dl class="notes">${keys.map(k=>`<dt>${esc(LABELS[k])}</dt><dd>${esc(a[k])}</dd>`).join("")}</dl>`;
}
function render(){
  const st=STEPS[S.step], last=STEPS.length-2;
  const c=cohort();
  document.getElementById("step").innerHTML =
    (c && S.step>0 && !st.done ? `<div class="groupbar"><div class="gq">${esc(M.title)}</div><div class="gmeta">Your group: <strong>${esc(COHORTS[c].name)}</strong> <button type="button" id="chgroup">Change</button></div></div>` : "") +
    `<p class="steplabel">${esc(st.label)}</p><h2>${esc(st.title)}</h2>${chips(st)}${st.body()}<div id="err" class="error" role="alert"></div>` +
    (st.done ? "" : reviewBox(S.step)) +
    (st.done ? "" : `<div class="nav">${S.step>0?`<button class="secondary" id="back">Back</button>`:"<span></span>"}<button class="primary" id="next">${S.step===last?"Submit":"Next"}</button></div>`);
  document.getElementById("notes").innerHTML=notesPanel();
  document.getElementById("bar").style.width=Math.round(S.step/(STEPS.length-1)*100)+"%";
  wire();
}
function go(d){ S.step=Math.max(0,Math.min(STEPS.length-1,S.step+d)); save(); render(); window.scrollTo({top:0,behavior:"smooth"}); }
function wire(){
  document.querySelectorAll("[data-k]").forEach(el=>{
    const ev = el.type==="radio" ? "change" : "input";
    el.addEventListener(ev, ()=>{ if(el.type==="radio" && !el.checked) return; A()[el.dataset.k]=el.value; save();
      if(el.dataset.kc || el.dataset.k==="cohort"){ const y=window.scrollY; render(); window.scrollTo(0,y); return; }
      document.getElementById("notes").innerHTML=notesPanel(); });
  });
  document.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",()=>{
    const t=b.dataset.copy, done=()=>{ b.textContent="Copied"; setTimeout(()=>b.textContent="Copy",1500); };
    try{ navigator.clipboard.writeText(t).then(done,()=>fallbackCopy(t,done)); }catch(e){ fallbackCopy(t,done); }
  }));
  const back=document.getElementById("back"); if(back) back.onclick=()=>go(-1);
  const next=document.getElementById("next"); if(next) next.onclick=()=>{ if(valid()) { S.step===STEPS.length-2 ? submit() : go(1); } };
  const dl=document.getElementById("download"); if(dl) dl.onclick=download;
  const rs=document.getElementById("restart"); if(rs) rs.onclick=()=>{ S={step:0,a:{}}; save(); render(); };
  const cg=document.getElementById("chgroup"); if(cg) cg.onclick=()=>{ S.step=0; save(); render(); window.scrollTo(0,0); };
}
function fallbackCopy(t,done){ const x=document.createElement("textarea"); x.value=t; document.body.appendChild(x); x.select(); try{document.execCommand("copy"); done();}catch(e){} x.remove(); }
function valid(){
  const missing=[];
  document.querySelectorAll("[data-req]").forEach(el=>{ if(!String(el.value).trim()) missing.push(el); });
  document.querySelectorAll("[data-reqradio]").forEach(el=>{ if(!A()[el.dataset.reqradio]) missing.push(el); });
  const err=document.getElementById("err");
  if(missing.length){ err.textContent="Please fill in the items marked with *."; missing[0].scrollIntoView({behavior:"smooth",block:"center"}); return false; }
  err.textContent=""; return true;
}
async function submit(){
  const btn=document.getElementById("next"); btn.disabled=true; btn.textContent="Sending…";
  const row={submittedAt:new Date().toISOString(), module:M.id};
  Object.keys(LABELS).forEach(k=>row[k]= k==="cohort" ? (COHORTS[cohort()]||{}).name||"" : (A()[k]||""));
  STEPS.forEach((st,i)=>{ if(!st.done) row[M.id+"_"+reviewKey(i)] = A()[reviewKey(i)]||""; });
  if(!CONFIG.SHEET_URL){ S.sent="fail"; }
  else{ try{ await fetch(CONFIG.SHEET_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(row)}); S.sent="ok"; }catch(e){ S.sent="fail"; } }
  S.step=STEPS.length-1; save(); render(); window.scrollTo({top:0});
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
  clearTimeout(resetTimer); try{ localStorage.removeItem(KEY); }catch(e){} S={step:0,a:{}}; this.classList.remove("arm"); this.textContent="Reset"; render(); window.scrollTo(0,0);
};
if(S.step>0 && !cohort()) S.step=0;
render();
})();
