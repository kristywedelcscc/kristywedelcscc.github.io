/* Shared engine for SPARK module pages. Each page defines window.MODULE before loading this file.
   MODULE = { id, title, intro, introTitle, steps:[{title,navTitle,label,body:()=>html, obj:[]}], labels:{key:"Label"} }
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
const HAS_REJECTED = !!(M.labels && M.labels.rejected);
M.labels = Object.assign({}, M.labels, {
  priorKnow:"What I already thought or knew", stakesLine:"What would be at risk", assumeLine:"I'm assuming…",
  reasonSource:"Where my main reason came from", rejected:(M.labels&&M.labels.rejected)||"An AI suggestion I didn't use, and why",
  hadAssumed:"Something I'd taken for granted", scopeLimit:"When my conclusion wouldn't hold",
  skillUse:"Where I used this module's thinking", debrief:"What I learned comparing with someone else",
  partnerGotMine:"Partner could explain my reasoning", iGotTheirs:"I could explain my partner's reasoning",
  shiftNoticed:"Side by side: what I noticed", shiftWords:"Side by side: in my own words"});
if(M.plantedSet){ for(let i=1;i<=6;i++) M.labels[M.plantedSet.prefix+i]="Statement "+i+": question it?"; }
document.body.classList.add("module-workspace");
const KEY = "spark-"+M.id+"-v1";
const REVIEW_MODE = new URLSearchParams(location.search).get("review")==="1";
let storageAvailable = true;
let S = load();
let setupEditing = false;
/* Learner profile shared by every module on this site: one private code links a learner's rows across modules. */
const PKEY="spark-learner-v1", PFIELDS=["learnerCode","email","org","section","consent"];
/* Sign-in without a password: the same email always makes the same SPARK code, on any device.
   The email stays in this browser only; rows sent to the Sheet carry the code, never the email. */
function codeFromEmail(e){ const n=String(e||"").trim().toLowerCase(); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(n)) return "";
  const c="ABCDEFGHJKMNPQRSTUVWXYZ23456789"; let h1=2166136261>>>0, h2=5381>>>0;
  for(let i=0;i<n.length;i++){ const x=n.charCodeAt(i); h1^=x; h1=Math.imul(h1,16777619)>>>0; h2=(Math.imul(h2,33)+x)>>>0; }
  let out="", a=h1, b=h2; for(let i=0;i<6;i++){ const v=(i<3?a:b); out+=c[v%c.length]; if(i<3) a=Math.floor(a/c.length); else b=Math.floor(b/c.length); }
  return "SPK-"+out; }
function newCode(){ const c="ABCDEFGHJKMNPQRSTUVWXYZ23456789"; let x=""; const r=(window.crypto&&crypto.getRandomValues)?crypto.getRandomValues(new Uint8Array(6)):Array.from({length:6},()=>Math.floor(Math.random()*256)); for(let i=0;i<6;i++) x+=c[r[i]%c.length]; return "SPK-"+x; }
function loadProfile(){ try{ return JSON.parse(localStorage.getItem(PKEY)||"{}"); }catch(e){ return {}; } }
function saveProfile(){ try{ const p=loadProfile(); PFIELDS.forEach(k=>{ if(S.a[k]) p[k]=S.a[k]; }); localStorage.setItem(PKEY,JSON.stringify(p)); }catch(e){} }
(function(){ const p=loadProfile(); if(!p.learnerCode){ p.learnerCode=newCode(); p.codeSource="auto"; }
  const t=new URLSearchParams(location.search).get("test"); if(t==="1") p.isTest=1; if(t==="0") delete p.isTest;
  try{ localStorage.setItem(PKEY,JSON.stringify(p)); }catch(e){}
  PFIELDS.forEach(k=>{ if(!S.a[k] && p[k]) S.a[k]=p[k]; });
  if(p.email){ const c=codeFromEmail(p.email); if(c){ S.a.email=p.email; S.a.learnerCode=c; if(p.learnerCode!==c){ p.learnerCode=c; try{ localStorage.setItem(PKEY,JSON.stringify(p)); }catch(e){} } } } })();
function hasSavedSetup(){ const a=S.a||{}; return !!(String(a.name||"").trim() && codeFromEmail(a.email) && String(a.org||"").trim() && a.consent && a.cohort); }
setupEditing = !hasSavedSetup();
function setProfile(k,v){ try{ const p=loadProfile(); if(v===undefined) delete p[k]; else p[k]=v; localStorage.setItem(PKEY,JSON.stringify(p)); }catch(e){} }
/* Comparison groups: the SPARK code gives two independent coin flips (which planted case comes first; which M8 version). Same code, same groups, on any device. */
function fnv(s){ let h=2166136261>>>0; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0; } return h>>>0; }
function normCode(c){ return String(c||"").toUpperCase().replace(/[^A-Z0-9-]/g,""); }
function arms(){ const c=normCode(S.a.learnerCode); const bit=k=>fnv(c+"|"+k)%2;
  return { armCases: bit("cases")?"habit-first":"water-first", armChange: bit("change")?"irrelevant":"undermines" }; }
function meta(){ const p=loadProfile(); return Object.assign(arms(), {learnerCode:normCode(S.a.learnerCode), codeSource:p.codeSource||"", isTest:p.isTest?"1":""}); }
/* Read another module's saved answers on this device (e.g. M8 revisits M5). */
function readModule(id){ try{ return (JSON.parse(localStorage.getItem("spark-"+id+"-v1")||"{}").a)||{}; }catch(e){ return {}; } }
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
/* Required items: only what the measurement needs (Kristy, 11 Dec). Everything else on a page is optional,
   even where a page asks for it as required. Pages list theirs in M.required. */
const REQ = new Set(["name","email","org","consent","cohort", ...(M.required||[])]);
if(M.plantedSet){ for(let i=1;i<=6;i++) REQ.add(M.plantedSet.prefix+i); }
/* Before-and-after thinking check (Kristy picked the 19-item MAI, 11 Dec): start of M1 (mai:"pre"), end of M8 (mai:"post").
   Statements from the Metacognitive Awareness Inventory (Schraw & Dennison, 1994), in the 19-item version of
   Harrison & Vallin (2018), word for word so scores can be compared with published results. Answers 1-5,
   1 = not at all typical of me, 5 = very typical of me. kc = knowledge of cognition (8), rc = regulation of cognition (11). */
const MAI19 = [
  [6,"rc","I think about what I really need to learn before I begin a task."],
  [8,"rc","I set specific goals before I begin a task."],
  [10,"kc","I know what kind of information is most important to learn."],
  [16,"kc","I know what the teacher expects me to learn."],
  [20,"kc","I have control over how well I learn."],
  [21,"rc","I periodically review to help me understand important relationships."],
  [24,"rc","I summarize what I've learned after I finish."],
  [26,"kc","I can motivate myself to learn when I need to."],
  [27,"kc","I am aware of what strategies I use when I study."],
  [32,"kc","I am a good judge of how well I understand something."],
  [33,"kc","I find myself using helpful learning strategies automatically."],
  [35,"kc","I know when each strategy I use will be most effective."],
  [39,"rc","I try to translate new information into my own words."],
  [40,"rc","I change strategies when I fail to understand."],
  [41,"rc","I use the organizational structure of the text to help me learn."],
  [43,"rc","I ask myself if what I'm reading is related to what I already know."],
  [44,"rc","I reevaluate my assumptions when I get confused."],
  [50,"rc","I ask myself if I learned as much as I could have once I finish a task."],
  [51,"rc","I stop and go back over new information that is not clear."]];
const MAI_ANCHOR = {1:"Not at all typical of me",5:"Very typical of me"};
const MAI = (M.mai==="pre"||M.mai==="post") ? {when:M.mai, prefix:M.mai==="pre"?"maiPre_":"maiPost_", word:M.mai==="pre"?"before":"after"} : null;
const maiKey = n => MAI.prefix+String(n).padStart(2,"0");
if(MAI) MAI19.forEach(([n,,t])=>{ REQ.add(maiKey(n)); M.labels[maiKey(n)]="Thinking check ("+MAI.word+"), item "+n+": "+t; });
const need = (key,req) => !!req && REQ.has(key);
const CONF = ["Very","Somewhat","Not sure","Not very"];
/* Planted cases: six statements each, two wrong facts, two missing context, two fine.
   armCases decides which case a learner meets first (M1) and second (M5). */
const CASES = {
  water:{ passage:"Many people aim for eight glasses of water a day. A 1945 U.S. recommendation said adults need about 2.5 liters of water a day. Needs vary with heat, activity and body size. Your brain is about 90% water, and losing 1 to 2% of body weight in water has been linked to poorer focus. For most healthy adults, thirst is a reasonable guide, but a 2019 Harvard Hydration Institute report confirmed the eight-glass rule.",
    items:[["A 1945 U.S. recommendation said adults need about 2.5 liters of water a day.","context"],["Needs vary with heat, activity and body size.","fine"],["Your brain is about 90% water.","fact"],["Losing 1 to 2% of body weight in water has been linked to poorer focus.","context"],["For most healthy adults, thirst is a reasonable guide.","fine"],["A 2019 Harvard Hydration Institute report confirmed the eight-glass rule.","fact"]],
    reveal:`<p>Six statements: two wrong facts, two that are true but leave out something that matters, and two that are fine.</p><p><strong>Wrong facts.</strong> The brain is closer to 75% water, not 90%. The "Harvard Hydration Institute" doesn't exist; it's a made-up source.</p><p><strong>Missing context.</strong> The 1945 recommendation is real, but the same passage said most of that water is already in prepared food, the part the "eight glasses" rule leaves out. The link between losing 1 to 2% of body weight in water and poorer focus comes mostly from studies during exercise or heat, not ordinary days.</p><p><strong>Fine.</strong> Needs do vary with heat, activity and body size, and for most healthy adults thirst is a reasonable guide.</p><p>A wrong fact can be checked against a source. Missing context is harder to catch: the statement is true, so you have to ask what's been left out.</p>` },
  habit:{ passage:"It takes 21 days to form a habit, as Dr. Maxwell Maltz's 1960 research study showed. A 2009 study at University College London found it takes 66 days to form a habit. The volunteers picked their own daily eating, drinking or exercise habit, and missing a day didn't stop habits from forming. How long it takes varies a lot from person to person. A 2021 review in the Journal of Habit Science confirmed the 21-day rule.",
    items:[["Maltz's 1960 research study showed it takes 21 days to form a habit.","fact"],["A 2009 study at University College London found it takes 66 days to form a habit.","context"],["The volunteers picked their own daily eating, drinking or exercise habit.","fine"],["Missing a day didn't stop habits from forming.","context"],["How long it takes varies a lot from person to person.","fine"],["A 2021 review in the Journal of Habit Science confirmed the 21-day rule.","fact"]],
    reveal:`<p>Six statements: two wrong facts, two that are true but leave out something that matters, and two that are fine.</p><p><strong>Wrong facts.</strong> Maltz was a plastic surgeon who wrote in a 1960 self-help book that patients took "a minimum of about 21 days" to adjust. It was an observation, not a research study, and it said "minimum." The "Journal of Habit Science" review is made up.</p><p><strong>Missing context.</strong> The 2009 study (Lally and colleagues) is real, but 66 days was the middle value: the range ran from 18 to 254 days, and some volunteers hadn't formed the habit by the end. Missing a day didn't stop habits forming, but that comes from one study of about 100 volunteers.</p><p><strong>Fine.</strong> How long it takes does vary a lot, and the volunteers did choose their own eating, drinking or exercise habit.</p><p>A wrong fact can be checked against a source. Missing context is harder to catch: the statement is true, so you have to ask what's been left out.</p>` }
};
/* The case is fixed the first time the learner sees it, so a later code change can't swap it mid-module. */
function caseName(slot){ if(!S.a.plantedCase){ const first=arms().armCases==="water-first"; S.a.plantedCase = (slot==="first")===first ? "water" : "habit"; } return S.a.plantedCase; }
const H = window.H = {
  esc, A, cohort, CONFIG, COHORTS,
  ta(key,label,hint,req){ req=need(key,req); return `<label class="q" for="${key}">${esc(label)}${req?" *":""}${hint?`<span class="hint">${hint}</span>`:""}</label><textarea id="${key}" data-k="${key}" ${req?"data-req":""}>${esc(A()[key])}</textarea>`; },
  tx(key,label,hint,req,type){ req=need(key,req); return `<label class="q" for="${key}">${esc(label)}${req?" *":""}${hint?`<span class="hint">${hint}</span>`:""}</label><input type="${type||"text"}" id="${key}" data-k="${key}" ${req?"data-req":""} value="${esc(A()[key])}">`; },
  radio(key,label,opts,req){ req=need(key,req); return `<fieldset class="choice-fieldset"><legend class="q field-legend">${esc(label)}${req?" *":""}</legend><div class="choices" ${req?`data-reqradio="${key}"`:""}>${opts.map(o=>`<label><input type="radio" name="${key}" data-k="${key}" value="${esc(o)}" ${A()[key]===o?"checked":""}> ${esc(o)}</label>`).join("")}</div></fieldset>`; },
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
    return `<section class="quick-check" data-kc-key="${key}" aria-labelledby="${key}-title"><h3 id="${key}-title" tabindex="-1">Quick check</h3><p>${esc(q)}</p><fieldset class="choice-fieldset"><legend class="q field-legend">Choose one answer</legend><div class="choices" style="flex-direction:column">${opts.map((o,j)=>`<label><input type="radio" name="${key}" data-k="${key}" data-kc="${j===correct?"1":"0"}" value="${esc(o)}" ${v===o?"checked":""}> ${esc(o)}</label>`).join("")}</div></fieldset><p class="hint">This is practice, not a graded test. Choose an answer to see feedback.</p><p class="quick-check-feedback ${i<0?"":(ok?"correct":"retry")}" id="${key}-feedback" role="status" aria-live="polite" data-why="${esc(why)}">${esc(fb)}</p></section>`; },
  CONF, arms, readModule, meta,
  /* Planted case: o = {slot:"first"|"second", why, conf, after} ; item keys come from M.plantedSet.prefix */
  planted(o){ const c=CASES[caseName(o.slot)], p=M.plantedSet.prefix;
    const rows = c.items.map((it,i)=>{ const k=p+(i+1), v=A()[k];
      return `<div class="planted-row" role="group" aria-labelledby="${k}-lbl"><p class="planted-statement" id="${k}-lbl">${esc(it[0])} *</p><div class="planted-choices" data-reqradio="${k}">${["Question it","Seems fine"].map(opt=>`<label><input type="radio" name="${k}" data-k="${k}" value="${esc(opt)}" ${v===opt?"checked":""}><span>${esc(opt)}</span></label>`).join("")}</div></div>`; }).join("");
    return `<div class="quote">"${esc(c.passage)}"</div><p><strong>For each statement, would you question it or does it seem fine?</strong></p>`
      + `<div class="planted-list">${rows}</div>`
      + H.ta(o.why,"For the ones you'd question, what made you suspicious?","Don't look anything up yet. Go with your own judgment.",false)
      + H.radio(o.conf,"How sure are you that you found every problem?",CONF,true)
      + `<details><summary>What was planted (open after you've answered)</summary><div class="reveal">${c.reveal}${o.after?`<p class="hint">${o.after}</p>`:""}</div></details>`; },
  /* Opening lines for a Practice: what the learner already holds, what's at stake, what they're taking for granted. */
  startLines(o){ o=o||{}; return `<div class="start-lines"><p class="skill-kicker">Before you start</p>`
      + H.ta("priorKnow",o.prior||"What do you already think or know about this? Where did that come from?","A sentence or two is enough. There's no wrong answer here.",true)
      + (o.stakes?H.ta("stakesLine","If you acted on an AI answer to this, what would be at risk, and for whom?","",false):"")
      + (o.noAssume?"":H.tx("assumeLine","Finish this sentence: I'm assuming…","One thing you're taking for granted about the task or the answer.",true))
      + `</div>`; },
  debrief(o){ o=o||{}; const ak=M.assumeKey||"assumeLine";
    return H.radio("reasonSource","Where did the main reason for your final answer come from?",["My own thinking","AI's suggestion, which I checked and kept","AI's suggestion, which I kept without checking","A mix"],true)
      + (HAS_REJECTED?"":H.ta("rejected","One AI suggestion you didn't use, and why.","",false))
      + H.recall("At the start you wrote: I'm assuming…",ak)
      + H.ta("hadAssumed","Something you had taken for granted that turned out wrong or incomplete. If nothing did, say so.","",true)
      + H.ta("scopeLimit","When would your conclusion not hold? Name a situation, a group of people or a condition.","",true)
      + H.debriefCore(o); },
  debriefCore(o){ o=o||{}; const a=A(), hasPartner=!!(a.debrief||a.partnerGotMine||a.iGotTheirs);
    return (M.skill&&!o.noSkill?`<div class="skill-box skill-box-small"><p class="skill-kicker">The thinking you practiced</p><p class="skill-name">${esc(M.skill.name)}</p></div>`:"")
      + H.ta("skillUse","Point to one moment in this module where you did this kind of thinking. What did you notice or decide?","",true)
      + `<details class="optional-group" ${hasPartner?"open":""}><summary>Comparing with a partner or class? (optional)</summary><div class="optional-group-body">`
      + H.ta("debrief","Compare your record with a partner, a classmate or your course discussion board. Where did your reasoning differ, and why?","If you're working alone, skip this or come back after you've compared.",false)
      + (o.noPartner?"":H.radio("partnerGotMine","Could your partner explain your reasoning back to you?",["Yes","Partly","No","Didn't compare"],false) + H.radio("iGotTheirs","Could you explain theirs back to them?",["Yes","Partly","No","Didn't compare"],false))
      + `</div></details>`; },
  boodle(){ return CONFIG.BOODLEBOX_LINK ? `<a href="${esc(CONFIG.BOODLEBOX_LINK)}" target="_blank" rel="noopener">Open BoodleBox</a>` : "Open your college's BoodleBox"; }
};

/* ---------- standard pages ---------- */
const WELCOME = { title:M.introTitle||"Welcome", navTitle:"Welcome", label:"Before you start", phase:"Get started", body:()=>`
  <section class="module-introduction">${M.intro}</section>
  <div class="welcome-references">
    ${moduleObjectiveDetails()}
    <section class="welcome-content-section practice-section">
      <h2>What you'll practice</h2>
      ${M.skill?`<p><strong>${esc(M.skill.name)}.</strong> ${M.skill.why}</p>`:""}
      <p>AI is what you practice on. Your thinking is what you build: work it out yourself first, question what AI gives back, check what matters, and explain your decision.</p>
    </section>
    <section class="welcome-content-section safety-guidance" id="before-ai">
      <h2>Before using AI</h2>
      <p>Check your syllabus or ask your instructor before using AI for coursework. Follow your instructor's policy. Use made-up examples only; do not enter personal, student, client, customer, or confidential information, or passwords and keys.</p>
      <p class="welcome-meta">${M.how||"Learn (about 15–20 min), Practice in BoodleBox (about 30–40 min), then Record your reasoning (about 10 min)."}${MAI?(MAI.when==="pre"?" It starts with a short thinking check (about 5 min).":" It ends with a short thinking check (about 5 min)."):""}</p>
      <p class="welcome-meta">Your answers save in this browser, and each lesson's answers are sent to the course when you finish it.</p>
    </section>
  </div>
  <section class="activity-workspace welcome-setup" aria-label="Set up your activity">
    <p class="activity-kicker">Before you begin</p>
    ${meta().isTest?H.note("<strong>Test mode.</strong> Your answers are marked as a test so they stay out of study results. Test mode stays on in this browser until you open a link with <code>?test=0</code>."):""}
    ${!setupEditing && hasSavedSetup()
      ? `<div class="setup-summary"><p>Signed in as <strong>${esc(A().name)}</strong> · Group: <strong>${esc((COHORTS[cohort()]||{}).name||"")}</strong> <span class="setup-summary-code">(${esc(A().learnerCode)})</span></p><button type="button" class="secondary small" data-edit-setup>Edit details</button></div>`
      : `<p>Choose the learning context that will shape the examples and question you explore.</p>`}
    <details class="setup-panel" id="learner-setup" ${setupEditing?"open":""}>
      <summary class="visually-hidden">Set up the activity</summary>
      <div class="setup-content">
        <p class="admin-meta">Set up your learning context</p>
        ${H.tx("name","Your name","",true)}
        <div class="code-line">${H.tx("email","Sign in with your email","Use the same email in every module, on any device, and your work connects. No password needed. Your email stays in this browser: it isn't sent to the course or saved in our records.",true,"email")}
        <p class="hint">Your SPARK code: <strong class="code-value" id="code-value">${A().email&&codeFromEmail(A().email)?esc(A().learnerCode):"appears when you enter your email"}</strong>. This is the only ID we see.</p></div>
        ${H.tx("org","Your college, school or organization","",true)}
        ${H.tx("section","Class, section or cohort name, if you have one","",false)}
        ${H.radio("consent","May we use your answers, without your name, to study and improve this course?",["Yes","No"],true)}
        <p class="hint">Your answer doesn't change anything in the module. Your name is never included in research results.</p>
        <fieldset class="choice-fieldset"><legend class="q field-legend">Which group fits you best? *<span class="hint">Examples and activities adjust to your group. Community learners: pick Student or Workforce, whichever examples fit your life better.</span></legend>
        <div class="choices groups" data-reqradio="cohort">${Object.entries(COHORTS).map(([k,g])=>`<label><span><input type="radio" name="cohort" data-k="cohort" value="${k}" ${cohort()===k?"checked":""}> <strong>${esc(g.name)}</strong></span></label>`).join("")}</div></fieldset>
      </div>
    </details>
  </section>
  <div class="welcome-next"><button type="button" class="primary welcome-start" data-start-course>Continue to first lesson <span aria-hidden="true">→</span></button></div>`};
/* Side by side: the page compares earlier and later answers on this device and shows one pair.
   Everyone gets the same neutral question, whether or not the rules flagged anything, and no feedback afterward. */
function val(key){ if(key.includes(":")){ const [m,k]=key.split(":"); return readModule(m)[k]||""; } return A()[key]||""; }
const STOP=new Set("the and that this with from have they their them then than what when where which would could should about there been were your into just only also more most some such very will because but for not are was its it's i'm you can one our out how who why all any had has did does".split(" "));
function words(t){ return new Set(String(t).toLowerCase().replace(/[^a-z0-9\s]/g," ").split(/\s+/).filter(w=>w.length>3&&!STOP.has(w))); }
function overlap(a,b){ const A1=words(a), B1=words(b); if(!A1.size||!B1.size) return 1; let n=0; A1.forEach(w=>{ if(B1.has(w)) n++; }); return n/Math.min(A1.size,B1.size); }
function topItem(t){ return String(t).split(/\n|,|;|\b2[.)]/)[0].replace(/^\s*1[.)]?\s*/,""); }
function saidNothing(){ return /^\s*(nothing|none|no\b|n\/a|not really|nope)/i.test(A().hadAssumed||""); }
function pairFlag(pr){ const b=val(pr.before), a=val(pr.after);
  if(pr.kind==="conf"){ const i=CONF.indexOf(b), j=CONF.indexOf(a); return i>=0&&j>=0&&Math.abs(i-j)>=2; }
  if(pr.kind==="rank") return overlap(topItem(b),topItem(a))<0.5;
  return overlap(b,a)<0.15 && saidNothing(); }
function pairs(){ const fin=M.finalKey, ak=M.assumeKey||"assumeLine", list=[...(M.pairs||[])];
  if(fin){ list.push({id:"prior-final",before:"priorKnow",after:fin,bw:"At the start of Practice",aw:"In your final answer"});
           list.push({id:"start-final",before:ak,after:fin,bw:"At the start of Practice",aw:"In your final answer"}); }
  return list.filter(pr=>val(pr.before).trim()&&val(pr.after).trim()); }
function choosePair(){ const av=pairs(); if(!av.length) return null;
  let pr=av.find(x=>x.id===A().shiftPair);
  if(!pr){ const fl=av.filter(pairFlag); pr = fl.length ? fl[0] : av[Math.floor(Math.random()*av.length)]; A().shiftPair=pr.id; A().shiftFlag=pairFlag(pr)?"1":"0"; save(); }
  return pr; }
const SIDE = { title:"Side by side", label:"Record · about 2 min", phase:"Record", body:()=>{ const pr=choosePair();
  if(!pr) return `<p>There's nothing to place side by side yet. You can go on.</p>`;
  const show=k=>CONF.includes(val(k))?`<p>${esc(val(k))}</p>`:`<p>${esc(val(k)).replace(/\n/g,"<br>")}</p>`;
  return `<p>Here is something you wrote earlier, and something you wrote later. Read them side by side.</p>
  <div class="side-by-side"><div class="side"><p class="skill-kicker">Earlier · ${esc(pr.bw)}</p>${pr.bq?`<p class="hint">${esc(pr.bq)}</p>`:""}${show(pr.before)}</div><div class="side"><p class="skill-kicker">Later · ${esc(pr.aw)}</p>${pr.aq?`<p class="hint">${esc(pr.aq)}</p>`:""}${show(pr.after)}</div></div>
  ${H.radio("shiftNoticed","What, if anything, do you notice?",["They say the same thing","Something is different","I'm not sure"],true)}
  ${H.ta("shiftWords","Say it in your own words.","There's no right answer here.",false)}`; }};
const MODULE_ORDER = [
  {id:"m1-thinking", href:"m1-thinking.html", title:"Module 1: Thinking with AI"},
  {id:"m2-where-it-runs", href:"m2-where-it-runs.html", title:"Module 2: Where AI Runs"},
  {id:"m3-defining-problem", href:"m3-defining-problem.html", title:"Module 3: Defining the Problem"},
  {id:"m4-roles", href:"m4-roles.html", title:"Module 4: Roles for AI, and the Rules Around Them"},
  {id:"m5-checking", href:"m5-checking.html", title:"Module 5: Checking AI for Errors and Bias"},
  {id:"m6-protecting", href:"m6-protecting.html", title:"Module 6: Protecting Yourself and Others"},
  {id:"m7-keeping-why", href:"m7-keeping-why.html", title:"Module 7: Keeping the Why"},
  {id:"m8-your-own-case", href:"m8-your-own-case.html", title:"Module 8: Your Own Case"}
];
function nextModule(){ const i=MODULE_ORDER.findIndex(x=>x.id===M.id); return i>=0 && i<MODULE_ORDER.length-1 ? MODULE_ORDER[i+1] : null; }
const FEEDBACK = { title:"How the module worked", label:"Last page · about 2 min", phase:"Wrap up", body:()=>`
  <p>Before you finish, a few quick questions help us improve this module. All questions on this page are optional.</p>
  ${H.tx("minutes","About how long did this module take, in minutes?","",false,"number")}
  ${H.radio("clear","Were the instructions clear enough to follow on your own?",["Yes","Mostly","No"])}
  ${H.radio("learnLength","Was the Learn section the right length?",["Too short","About right","Too long"])}
  ${H.ta("broke","Was anything unclear or hard to follow?")}
  ${H.ta("otherGroup","Anything else you'd change or add?")}`};
const MAISTEP = MAI && { mai:true, title:MAI.when==="pre"?"How you usually learn":"How you learn now", label:"Thinking check · about 5 min",
  phase:MAI.when==="pre"?"Get started":"Wrap up", nav:{marker:"C",status:"Thinking check"}, body:()=>`
  ${MAI.when==="pre"
    ? "<p>Before the lessons, take about five minutes to say how you usually go about learning. You'll see the same 19 statements again at the end of Module 8, so the course can see whether anything changes.</p>"
    : "<p>You saw these statements at the start of Module 1. Don't try to remember what you chose then. Answer for how you go about learning now.</p>"}
  <p>There are no right or wrong answers, and this isn't graded. Answer for how you actually learn, not how you think you should.</p>
  <p><strong>For each statement, choose how typical it is of you, from 1 (not at all typical of me) to 5 (very typical of me).</strong></p>
  <div class="mai-legend" aria-hidden="true"><span>1 · Not at all typical of me</span><span>5 · Very typical of me</span></div>
  <div class="mai-list">
  ${MAI19.map(([n,,t],i)=>{ const k=maiKey(n), v=A()[k];
    return `<div class="mai-item" role="group" aria-labelledby="${k}-lbl"><p class="mai-statement" id="${k}-lbl"><span class="mai-num">${i+1}.</span> ${esc(t)} *</p><div class="scale mai-scale" data-reqradio="${k}">${[1,2,3,4,5].map(x=>`<label title="${x}${MAI_ANCHOR[x]?" · "+MAI_ANCHOR[x]:""}"><input type="radio" name="${k}" data-k="${k}" value="${x}" aria-label="${x}${MAI_ANCHOR[x]?", "+MAI_ANCHOR[x]:""}" ${v===String(x)?"checked":""}><span class="seg">${x}</span></label>`).join("")}</div></div>`; }).join("")}
  </div>
  <p class="hint">Statements from the Metacognitive Awareness Inventory (Schraw &amp; Dennison, 1994), 19-item version (Harrison &amp; Vallin, 2018).</p>`};
const DONE = { title:"Module complete", label:"Done", done:true, body:()=>{ const nxt=nextModule(); const isLast=M.id==="m8-your-own-case"; return `
  <p>${S.sent==="ok"?"Your answers have been recorded. Thank you for completing this module!":"Thank you for completing this module!"}${isLast?" You've finished all eight SPARK modules.":""}</p>
  ${M.example?`<div class="example-record"><p class="skill-kicker">What a strong record looks like</p>${M.example}<p class="hint">Hold your own record up against it. Is yours as specific about what you checked, what you kept and why?</p></div>`:""}
  ${S.sent==="fail"?H.note("We couldn't send your answers automatically. Please click <strong>Download my answers</strong> and share the file with your instructor or course coordinator."):""}
  <p class="hint">Next time, sign in with the same email, on any device, and your work connects. Your SPARK code is <strong>${esc(A().learnerCode)}</strong>.</p>
  <div class="done-actions">
    ${nxt?`<a class="primary done-next" href="${nxt.href}">Continue to ${esc(nxt.title)} <span aria-hidden="true">→</span></a>`:`<a class="primary done-next" href="./">Back to all modules</a>`}
    <button type="button" class="secondary" id="download">Download my answers</button>
    ${nxt?`<a class="done-all-link" href="./">All modules</a>`:""}
  </div>
  <p class="hint done-restart-hint">Starting over clears your answers for this module from this browser.</p>
  <p><button type="button" class="secondary small" id="restart">Start over</button></p>`; }};
const STEPS = [WELCOME, ...(MAI&&MAI.when==="pre"?[MAISTEP]:[]), ...M.steps, ...(M.noSide?[]:[SIDE]), ...(MAI&&MAI.when==="post"?[MAISTEP]:[]), FEEDBACK, DONE];
/* The thinking check adds a page. Move saved progress from before it was added, so a returning learner lands on the same page. */
if(MAI && S.maiAt===undefined){ const at=STEPS.indexOf(MAISTEP);
  if(S.step>=at && (S.step>0 || (S.completed||[]).length)) S.step++;
  S.completed=(S.completed||[]).map(i=>i>=at?i+1:i); S.maiAt=at; }
const LABELS = Object.assign({name:"Name",learnerCode:"SPARK code",org:"Organization",section:"Section",consent:"Research consent",cohort:"Group"}, M.labels, {minutes:"Minutes taken",clear:"Instructions clear?",learnLength:"Learn part length",broke:"What broke or confused me",otherGroup:"Would it work for another group?"});

/* Course outline: group lessons by the first word of their label. */
function phaseOf(st){ if(st.phase) return st.phase; const w=(st.label||"").split(/[\s·]/)[0]; return ["Learn","Practice","Record"].includes(w)?w:"Learn"; }
const LESSONS = STEPS.length-1; // the thank-you page isn't a lesson
const PHASES = [];
for(let i=0;i<LESSONS;i++){ const p=phaseOf(STEPS[i]); let ph=PHASES.find(x=>x.title===p); if(!ph){ ph={title:p,steps:[]}; PHASES.push(ph); } ph.steps.push(i); }
function navLabel(i){
  if(STEPS[i].nav) return STEPS[i].nav;
  const p=phaseOf(STEPS[i]), ph=PHASES.find(x=>x.title===p), n=ph.steps.indexOf(i)+1, many=ph.steps.length>1;
  if(p==="Get started") return {marker:"i",status:"Start"};
  if(p==="Wrap up") return {marker:"F",status:"Feedback"};
  return {marker:p[0]+(many?n:""), status:p+(many?` ${n} of ${ph.steps.length}`:"")};
}

/* Numbered without the thinking-check page, so existing Sheet columns keep their names. */
function reviewKey(i){ const st=STEPS[i]; if(st.mai) return "review_mai_"+MAI.when; const n=STEPS.slice(0,i).filter(s=>!s.mai).length; return "review_"+String(n).padStart(2,"0")+"_"+st.title.toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/_$/,""); }
function reviewBox(i){ if(!REVIEW_MODE) return ""; const k=reviewKey(i); const has=A()[k]; return `<details class="review" ${has?"open":""}><summary>Reviewer comment on this page (optional)</summary><span class="hint">Anything unclear, too long, broken or missing on this page? This goes to the course designer, not into your notes.</span><textarea data-k="${k}" aria-label="Reviewer comment on this page">${esc(has)}</textarea></details>`; }
function reviewerModeHref(){ const url=new URL(location.href); if(REVIEW_MODE) url.searchParams.delete("review"); else url.searchParams.set("review","1"); return url.pathname+url.search+url.hash; }
function moduleObjectiveDetails(){
  const objectives=[...new Set((M.steps||[]).reduce((all,step)=>all.concat(step.obj||[]),[]))];
  if(!objectives.length) return "";
  return `<section class="welcome-content-section objectives" aria-labelledby="objectives-title"><h2 id="objectives-title">Learning objectives</h2><ul>${objectives.map(item=>`<li>${esc(item)}</li>`).join("")}</ul></section>`;
}

function noteKeys(){
  const a=A(), skip=new Set(["name","learnerCode","email","org","section","consent","cohort"]);
  return Object.keys(M.labels).filter(k=>a[k] && !skip.has(k) && !/^mai(Pre|Post)_/.test(k));
}
function notesPanel(){
  const a=A(), keys=noteKeys();
  const badge=document.getElementById("notes-count");
  if(badge){ badge.textContent=keys.length?String(keys.length):""; badge.hidden=!keys.length; }
  const structure=`<details class="reasoning-map"><summary>See the full reasoning structure</summary><ol>${M.steps.map(step=>`<li>${esc(step.navTitle||step.title)}</li>`).join("")}</ol></details>`;
  if(!keys.length) return `<div class="reasoning-empty"><p><strong>Your thinking starts here.</strong><span>As you work, this space becomes your personal reasoning record.</span></p></div>${structure}`;
  return `<dl class="notes">${keys.map(k=>`<dt>${esc(LABELS[k])}</dt><dd>${esc(a[k])}</dd>`).join("")}</dl>${structure}`;
}
function renderOutline(){
  const done=S.completed||[], active=S.step<LESSONS?S.step:null;
  const el=document.getElementById("course-nav-list"); if(!el) return;
  el.innerHTML=PHASES.map(ph=>{
    const n=ph.steps.filter(i=>done.includes(i)).length, isActive=ph.steps.includes(active);
    const items=ph.steps.map(i=>{ const L=navLabel(i), d=done.includes(i);
      const navTitle=STEPS[i].navTitle||STEPS[i].title;
      return `<button type="button" data-step="${i}" ${i>0&&!cohort()?"disabled":""} aria-current="${i===active?"step":"false"}" aria-label="${esc(ph.title)}, ${esc(L.status)}: ${esc(navTitle)}${d?", complete":""}"><span class="lesson-number">${d?"✓":esc(L.marker)}</span><span><span class="lesson-title">${esc(navTitle)}</span><br><span class="lesson-status">${d?"Complete":esc(L.status)}</span></span></button>`; }).join("");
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
  const media=window.matchMedia("(min-width: 901px)");
  const syncLayout=()=>document.body.classList.toggle("module-nav-collapsed",!disclosure.open);
  disclosure.addEventListener("toggle",syncLayout);
  const syncBreakpoint=event=>{ disclosure.open=event.matches; syncLayout(); };
  disclosure.open=media.matches;
  syncLayout();
  if(media.addEventListener) media.addEventListener("change",syncBreakpoint);
  else media.addListener(syncBreakpoint);
}
function setupNotesDisclosure(){
  const aside=document.querySelector("main.wrap:not(.single)>aside"), card=aside&&aside.querySelector(".card"), notes=document.getElementById("notes");
  if(!aside||!card||!notes) return;
  const heading=card.querySelector("h2");
  const disclosure=document.createElement("details");
  disclosure.className="notes-disclosure";
  const summary=document.createElement("summary");
  summary.innerHTML=`<span>${esc(heading?heading.textContent:"Your reasoning")}</span><span class="notes-count" id="notes-count" hidden></span>`;
  disclosure.append(summary, notes);
  card.replaceChildren(disclosure);
  const wide=window.matchMedia("(min-width: 1380px)");
  const desktop=window.matchMedia("(min-width: 901px)");
  const syncLayout=()=>document.body.classList.toggle("module-notes-collapsed", desktop.matches && !disclosure.open);
  disclosure.addEventListener("toggle",syncLayout);
  const syncBreakpoint=()=>{
    if(!desktop.matches){ disclosure.open=true; }
    else if(wide.matches || noteKeys().length>0){ disclosure.open=true; }
    else{ disclosure.open=false; }
    syncLayout();
  };
  syncBreakpoint();
  if(desktop.addEventListener){ desktop.addEventListener("change",syncBreakpoint); wide.addEventListener("change",syncBreakpoint); }
  else{ desktop.addListener(syncBreakpoint); wide.addListener(syncBreakpoint); }
}
function syncPhases(){ document.querySelectorAll(".course-phase").forEach(p=>{ p.open=true; }); }
window.addEventListener("resize",syncPhases);

function render(){
  const st=STEPS[S.step], last=STEPS.length-2;
  const c=cohort();
  const body=st.body();
  const hasActivity=S.step>0 && /data-k=|data-reqradio=/.test(body);
  const content=st===WELCOME||st.layout==="editorial"?body:hasActivity?`<section class="activity-workspace"><p class="activity-kicker">Your turn</p>${body}</section>`:`<div class="narrative-reading">${body}</div>`;
  const lessonMeta=S.step>0&&!st.done
    ? `<div class="lesson-meta"><span class="lesson-meta-module">${esc(M.title.replace(": "," / "))}</span><span class="lesson-meta-label">${esc(st.label)}</span>${c?`<span class="lesson-meta-group">Your group: <strong>${esc(COHORTS[c].name)}</strong> <button type="button" id="chgroup">Change</button></span>`:""}</div>`
    : `<p class="steplabel">${esc(st.label)}</p>`;
  document.getElementById("step").innerHTML =
    `<div class="lesson-content">` +
    `${lessonMeta}<h1 tabindex="-1">${esc(st.headline||st.title)}</h1><div class="lesson-flow lesson-step-${S.step}">${content}</div><div id="err" class="error" role="alert"></div>` +
    (st.done ? "" : reviewBox(S.step)) +
    (st.done||S.step===0 ? "" : `<div class="nav"><button class="secondary" id="back">Back</button><button class="primary" id="next">${S.step===last?"Submit":"Continue"}</button></div>`) +
    `</div>`;
  document.getElementById("notes").innerHTML=notesPanel();
  const done=(S.completed||[]).length, pct=Math.round(done/LESSONS*100);
  document.getElementById("bar").style.width=pct+"%";
  const pb=document.querySelector(".progress"); if(pb){ pb.setAttribute("aria-valuenow",String(pct)); pb.setAttribute("aria-valuetext",`${done} of ${LESSONS} lessons complete`); }
  const pl=document.getElementById("progress-label"); if(pl) pl.textContent="Course progress";
  const pc=document.getElementById("progress-count"); if(pc) pc.textContent=`${done}/${LESSONS}`;
  const reviewLink=document.getElementById("review-mode-link");
  if(reviewLink){
    const showReview=REVIEW_MODE || !!meta().isTest;
    reviewLink.hidden=!showReview;
    if(showReview){ reviewLink.href=reviewerModeHref(); reviewLink.textContent=REVIEW_MODE?"Exit reviewer mode":"Reviewer mode"; }
  }
  if(storageAvailable) save(); // keep anything a lesson fixed while rendering (planted case, revisit version)
  setSaveStatus(storageAvailable);
  renderOutline();
  wire();
}
function focusHeading(){ const h=document.querySelector("#step h1"); if(h) h.focus({preventScroll:true}); }
function goTo(i){
  S.step=Math.max(0,Math.min(STEPS.length-1,i));
  const navDisc=document.querySelector(".module-nav-disclosure");
  if(navDisc && window.matchMedia("(max-width: 900px)").matches) navDisc.open=false;
  const opt=document.querySelector(".options[open]");
  if(opt) opt.open=false;
  save(); render(); window.scrollTo({top:0,behavior:"smooth"}); focusHeading();
}
function go(d,complete){ if(complete && S.step<LESSONS){ S.completed=S.completed||[]; if(!S.completed.includes(S.step)){ S.completed.push(S.step); ping(S.step); } } goTo(S.step+d); }
/* Each finished lesson sends a progress record (where learners stop) plus the answers so far,
   so the module's tab in the Sheet fills in as the learner goes, not only at Submit. */
function buildRow(final){
  const row={module:M.id, status: final?"submitted":"in progress"};
  if(final) row.submittedAt=new Date().toISOString();
  Object.keys(LABELS).forEach(k=>row[k]= k==="cohort" ? (COHORTS[cohort()]||{}).name||"" : (A()[k]||""));
  STEPS.forEach((st,i)=>{ if(!st.done) row[M.id+"_"+reviewKey(i)] = A()[reviewKey(i)]||""; });
  scoreRow(row, final); Object.assign(row,meta());
  return row;
}
function ping(i){ if(!CONFIG.SHEET_URL) return; try{ const r=buildRow(false); r.lastLesson=STEPS[i].title; fetch(CONFIG.SHEET_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(Object.assign({type:"progress",at:new Date().toISOString(),module:M.id,learnerCode:A().learnerCode||"",org:A().org||"",cohort:(COHORTS[cohort()]||{}).name||"",step:i,lesson:STEPS[i].title,consent:A().consent||""},meta(),{answers:r}))}); }catch(e){} }
/* Quick checks and planted-error items, scored for the Sheet. */
function scoreRow(row, renderAll){
  let n=0, right=0;
  if(renderAll!==false) STEPS.forEach(st=>{ try{ st.body(); }catch(e){} });
  Object.entries(KCREG).forEach(([k,correct])=>{ const v=A()[k]; n++; if(v===undefined) return; const ok=v===correct; if(ok) right++; row["qc_"+k]=v; row["qc_"+k+"_correct"]=ok?1:0; });
  row.quickChecks = n ? right+"/"+n : "";
  if(M.plantedSet && A().plantedCase){ const c=CASES[A().plantedCase], p=M.plantedSet.prefix; let f=0,cx=0,fa=0,ans=0;
    c.items.forEach(([t,type],i)=>{ const v=A()[p+(i+1)]; if(v) ans++; if(v!=="Question it") return; if(type==="fact") f++; else if(type==="context") cx++; else fa++; });
    Object.assign(row,{plantedCase:A().plantedCase,plantedOrder:c.items.map(x=>x[1]).join(","),factFound:f,contextFound:cx,falseAlarms:fa,plantedAnswered:ans}); }
  ["shiftPair","shiftFlag","round","revisitVersion","m5Found"].forEach(k=>{ if(A()[k]!==undefined) row[k]=A()[k]; });
  if(MAI){ const P=MAI.when==="pre"?"maiPre":"maiPost";
    const got=f=>MAI19.filter(x=>!f||x[1]===f).map(x=>Number(A()[maiKey(x[0])])).filter(x=>x>=1&&x<=5);
    const mean=(v,n)=>v.length===n ? Math.round(v.reduce((s,x)=>s+x,0)/n*100)/100 : "";
    row[P+"Answered"]=got().length; row[P+"KC"]=mean(got("kc"),8); row[P+"RC"]=mean(got("rc"),11); row[P+"All"]=mean(got(),19);
    row.maiVersion="MAI-19 (Harrison & Vallin 2018), 1-5"; }
  if(typeof M.score==="function"){ try{ M.score(row,A()); }catch(e){} }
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
  const editSetup=document.querySelector("[data-edit-setup]");
  if(editSetup) editSetup.onclick=()=>{ setupEditing=true; render(); const nm=document.querySelector("#step #name"); if(nm) nm.focus(); };
  const start=document.querySelector("[data-start-course]");
  if(start) start.onclick=()=>{ if(valid()) go(1,true); };
  document.querySelectorAll("#step [data-k]").forEach(el=>{
    const ev = el.type==="radio" ? "change" : "input";
    el.addEventListener(ev, ()=>{ if(el.type==="radio" && !el.checked) return; A()[el.dataset.k]=el.value; save(); if(el.dataset.k==="email"){ const c=codeFromEmail(el.value); if(c){ A().learnerCode=c; setProfile("codeSource","email"); save(); } const cv=document.getElementById("code-value"); if(cv) cv.textContent=c||"appears when you enter your email"; }
      if(PFIELDS.includes(el.dataset.k)) saveProfile(); if(el.dataset.k==="learnerCode") setProfile("codeSource","typed");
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
  const rs=document.getElementById("restart"); if(rs) rs.onclick=()=>{ S={step:0,a:{}}; const p=loadProfile(); PFIELDS.forEach(k=>{ if(p[k]) S.a[k]=p[k]; }); setupEditing=!hasSavedSetup(); save(); render(); window.scrollTo(0,0); focusHeading(); };
  const cg=document.getElementById("chgroup"); if(cg) cg.onclick=()=>{ S.step=0; setupEditing=true; save(); render(); const su=document.getElementById("learner-setup"); if(su) su.scrollIntoView({behavior:"smooth",block:"start"}); else window.scrollTo(0,0); focusHeading(); };
}
function fallbackCopy(t,done){ const x=document.createElement("textarea"); x.value=t; document.body.appendChild(x); x.select(); try{document.execCommand("copy"); done();}catch(e){} x.remove(); }
function valid(){
  const missing=[];
  document.querySelectorAll("#step [data-req]").forEach(el=>{ if(!String(el.value).trim()) missing.push(el); });
  document.querySelectorAll("#step [data-reqradio]").forEach(el=>{ if(!A()[el.dataset.reqradio]) missing.push(el); });
  const em=document.querySelector("#step #email"); if(em && String(em.value).trim() && !codeFromEmail(em.value)) missing.push(em);
  const kcMissing=[]; // quick checks are optional
  const err=document.getElementById("err");
  if(missing.length||kcMissing.length){
    err.textContent = missing.length ? (missing[0].id==="email"&&String(missing[0].value).trim() ? "Please enter a full email address, like name@example.com." : "Please fill in the items marked with *.") : "Choose an answer in the quick check to see feedback before continuing.";
    const first=missing[0]||kcMissing[0].querySelector("h3");
    const closedDetails=first.closest("details:not([open])");
    if(closedDetails){ closedDetails.open=true; if(closedDetails.id==="learner-setup") setupEditing=true; }
    first.scrollIntoView({behavior:"smooth",block:"center"});
    const focusTarget=first.matches("input,textarea,select,button,[tabindex]") ? first : first.querySelector("input,textarea,select,button,[tabindex]");
    if(focusTarget) focusTarget.focus({preventScroll:true});
    return false;
  }
  err.textContent=""; return true;
}
async function submit(){
  if(!String(A().name||"").trim() || !cohort()){ goTo(0); valid(); return; }
  S.completed=S.completed||[]; if(!S.completed.includes(S.step)) S.completed.push(S.step);
  const btn=document.getElementById("next"); btn.disabled=true; btn.textContent="Sending…";
  const row=buildRow(true); row.type="response";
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
  if(!this.classList.contains("arm")){ this.classList.add("arm"); this.textContent="Erase all answers?"; clearTimeout(resetTimer); resetTimer=setTimeout(()=>{ this.classList.remove("arm"); this.textContent="Reset"; },6000); return; }
  clearTimeout(resetTimer); try{ localStorage.removeItem(KEY); }catch(e){} S={step:0,a:{}}; setupEditing=!hasSavedSetup(); save(); this.classList.remove("arm"); this.textContent="Reset"; const opt=document.querySelector(".options[open]"); if(opt) opt.open=false; render(); window.scrollTo(0,0); focusHeading();
};
document.addEventListener("click",e=>{ const opt=document.querySelector(".options[open]"); if(opt && !opt.contains(e.target)) opt.open=false; });
const bk=document.getElementById("backup-download"); if(bk) bk.onclick=download;
if(S.step>0 && !cohort()) S.step=0;
setupNavDisclosure();
setupNotesDisclosure();
save();
render();
})();
