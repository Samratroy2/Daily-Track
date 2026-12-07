import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,updateProfile,sendPasswordResetEmail} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,doc,setDoc,addDoc,updateDoc,deleteDoc,getDocs,getDoc,query,where,orderBy,limit,writeBatch,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./firebase-config.js";

const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const $=id=>document.getElementById(id);
const CATS=["Study","Coding","Personal","Assignment","Other"];let cats=[...CATS];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const todayStr=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const t12=t=>{if(!t)return"";const[h,m]=t.split(":").map(Number);return `${h%12||12}:${pad(m)} ${h<12?"AM":"PM"}`};
const toast=m=>{const t=$("toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2500)};

let me=null,isAdmin=false,tab="",tasks=[],prog={},editId=null,mode="login",prof={},notice=[],siteCfg={name:"DailyTrack"};

// ---- theme ----
const sv=(d,x="")=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON={
  sun:sv('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon:sv('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
  bell:sv('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>'),
  edit:sv('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  trash:sv('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>')
};
const LOGO='<svg class="logo" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect width="32" height="32" rx="9" fill="var(--accent)"/><path d="M9 16.5l4.5 4.5L23 11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function setTheme(t){document.documentElement.dataset.theme=t;try{localStorage.setItem("theme",t)}catch{}
  $("theme").innerHTML=t==="dark"?ICON.sun:ICON.moon;$("theme").title=t==="dark"?"Switch to light mode":"Switch to dark mode"}
let _t="light";try{_t=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch{}
setTheme(_t);$("theme").onclick=()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");
$("bell").innerHTML=ICON.bell;

// ---- auth ----
function setMode(m){mode=m;const L=m==="login";
  $("tabLogin").classList.toggle("on",L);$("tabReg").classList.toggle("on",!L);
  $("name").parentElement.classList.toggle("hidden",L);
  $("authTitle").textContent=L?"Welcome back":"Create your account";
  $("authSub").textContent=L?"Log in to continue to your dashboard.":"It takes less than a minute.";
  $("authBtn").textContent=L?"Login":"Create account";
  $("password").autocomplete=L?"current-password":"new-password";
  $("forgot").classList.toggle("hidden",!L);$("authErr").textContent="";$("authOk").textContent="";}
$("tabLogin").onclick=()=>setMode("login");$("tabReg").onclick=()=>setMode("register");
$("pwToggle").onclick=()=>{const p=$("password"),show=p.type==="password";p.type=show?"text":"password";$("pwToggle").textContent=show?"Hide":"Show"};
const niceErr=e=>({"auth/invalid-credential":"Incorrect email or password.","auth/wrong-password":"Incorrect email or password.","auth/user-not-found":"No account found with this email.",
  "auth/invalid-email":"Please enter a valid email address.","auth/email-already-in-use":"This email is already registered. Try logging in.","auth/weak-password":"Password must be at least 6 characters.",
  "auth/too-many-requests":"Too many attempts. Please wait a moment and try again.","auth/network-request-failed":"Network error. Check your connection."}[e.code]||String(e.message||e).replace("Firebase: ",""));
async function submitAuth(){
  $("authErr").textContent="";$("authOk").textContent="";
  const e=$("email").value.trim(),p=$("password").value,btn=$("authBtn"),old=btn.textContent;
  if(!e||!p)return $("authErr").textContent="Enter your email and password.";
  btn.disabled=true;btn.textContent="Please wait…";
  try{
    if(mode==="login")await signInWithEmailAndPassword(auth,e,p);
    else{
      const n=$("name").value.trim()||e.split("@")[0];
      const c=await createUserWithEmailAndPassword(auth,e,p);
      await updateProfile(c.user,{displayName:n});
      await setDoc(doc(db,"users",c.user.uid),{name:n,email:e,role:"user",accountStatus:"active",createdAt:serverTimestamp(),lastLogin:serverTimestamp()});
    }
  }catch(err){$("authErr").textContent=niceErr(err)}
  btn.disabled=false;btn.textContent=old;
}
$("authBtn").onclick=submitAuth;
["name","email","password"].forEach(id=>$(id).addEventListener("keydown",e=>{if(e.key==="Enter")submitAuth()}));
$("forgot").onclick=async e=>{e.preventDefault();const em=$("email").value.trim();
  if(!em)return $("authErr").textContent="Type your email above first, then click Forgot password.";
  try{await sendPasswordResetEmail(auth,em);$("authErr").textContent="";$("authOk").textContent="Reset link sent — check your inbox (and spam folder)."}
  catch(x){$("authOk").textContent="";$("authErr").textContent=niceErr(x)}};
$("logout").onclick=()=>signOut(auth);

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function applySite(c){siteCfg={...siteCfg,...c};document.title=siteCfg.name;
  document.querySelector(".top h1").innerHTML=(siteCfg.logo?`<img src="${esc(siteCfg.logo)}" height="24" alt="">`:LOGO)+" <span>"+esc(siteCfg.name)+"</span>"}
getDoc(doc(db,"settings","site")).then(x=>x.exists()&&applySite(x.data())).catch(()=>{});
const deny=async m=>{await signOut(auth);$("authErr").textContent=m};
onAuthStateChanged(auth,async u=>{
  me=u;
  $("auth").classList.toggle("hidden",!!u);$("app").classList.toggle("hidden",!u);
  $("logout").classList.toggle("hidden",!u);
  if(!u){$("who").textContent="";$("bell").classList.add("hidden");return}
  try{
    let ud=await getDoc(doc(db,"users",u.uid));
    if(!ud.exists()){await sleep(1500);ud=await getDoc(doc(db,"users",u.uid))}
    if(!ud.exists())return deny("This account has been removed.");
    prof=ud.data();
    isAdmin=prof.role==="admin";
    $("bell").classList.toggle("hidden",isAdmin);if(!isAdmin)loadNotes();
    $("who").textContent=`${u.displayName||u.email}${isAdmin?" (Admin)":""}`;
    const st=await getDoc(doc(db,"settings","site"));if(st.exists())applySite(st.data());
    if(!isAdmin){
      if(prof.accountStatus==="deactivated")return deny("Your account is deactivated. Contact the administrator.");
      if(siteCfg.maintenance)return deny("The site is under maintenance. Please try again later.");
      updateDoc(doc(db,"users",u.uid),{lastLogin:serverTimestamp()}).catch(()=>{});
      addDoc(collection(db,"activityLogs"),{userId:u.uid,email:u.email,action:"login",timestamp:serverTimestamp()}).catch(()=>{});
    }
    tab=isAdmin?"overview":"today";
    await loadData();render();
  }catch(err){$("view").innerHTML=`<div class="card err">Could not load: ${esc(err.message)}</div>`;$("app").classList.remove("hidden")}
});

// ---- data ----
const tcol=()=>collection(db,"users",me.uid,"tasks");
async function loadData(){
  if(isAdmin)return;
  const s=await getDocs(tcol());
  tasks=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.date+a.startTime).localeCompare(b.date+b.startTime));
  prog={};tasks.forEach(t=>prog[t.id]={status:t.status});
  const [cs,as]=await Promise.all([getDocs(collection(db,"categories")),getDocs(collection(db,"announcements"))]);
  cats=[...new Set([...CATS,...cs.docs.map(d=>d.data().name)])];
  notice=as.docs.map(d=>({id:d.id,...d.data()})).sort(byNew).slice(0,20);
  syncStats();updBadge();
}
function syncStats(){
  const c={total:tasks.length,done:0,pending:0};
  tasks.forEach(t=>{const x=statusOf(t,prog[t.id]);if(x==="done")c.done++;else if(x==="pending")c.pending++});
  const o=prof.stats;if(o&&o.total===c.total&&o.done===c.done&&o.pending===c.pending)return;
  prof.stats=c;updateDoc(doc(db,"users",me.uid),{stats:c,statsAt:serverTimestamp()}).catch(()=>{});
}
// Done stays Done forever. Otherwise Pending if deadline passed, else Undone.
function statusOf(t,p){
  if(p&&p.status==="done")return"done";
  return new Date(`${t.date}T${t.deadline||"23:59"}`)<new Date()?"pending":"undone";
}
const label={done:"Done",pending:"Pending",undone:"Undone"};

async function toggle(t){
  const st=t.status==="done"?"undone":"done";
  await updateDoc(doc(db,"users",me.uid,"tasks",t.id),{status:st,completedAt:st==="done"?serverTimestamp():null,updatedAt:serverTimestamp()});
  t.status=st;prog[t.id]={status:st};syncStats();render();
}
// ---- render ----
function setTabs(list){
  $("tabs").innerHTML=list.map(([k,l])=>`<button class="${tab===k?"on":""}" data-k="${k}">${l}</button>`).join("");
  $("tabs").querySelectorAll("button").forEach(b=>b.onclick=()=>{tab=b.dataset.k;editId=null;render()});
}
function render(){
  if(isAdmin)return renderAdmin();
  renderUser();
}

function taskRow(t,withBtn,hide){
  const s=statusOf(t,prog[t.id]),rc=hide?"":rowCls(t,s);
  return `<div class="task ${rc}"><div><h4>${esc(t.title)}<span class="cat">${esc(t.category)}</span></h4>
  <div class="muted">${t12(t.startTime)} – ${t12(t.deadline)} · ${t.date}${s==="pending"?" · Deadline passed":""}${rc==="r-now"?" · Happening now":""}</div>
  ${t.description?`<div class="muted">${esc(t.description)}</div>`:""}</div>
  <div class="acts">${hide?"":`<span class="badge ${s}">${label[s]}</span>`}${withBtn?`<button class="sm ${s==="done"?"ghost":"mark"}" data-t="${t.id}">${s==="done"?"↶ Undo":"✓ Mark done"}</button><button class="ibtn" data-edit="${t.id}" title="Edit">${ICON.edit}</button><button class="ibtn danger" data-del="${t.id}" title="Delete">${ICON.trash}</button>`:""}</div></div>`;
}
function summary(list){
  const c={done:0,pending:0,undone:0};list.forEach(t=>c[statusOf(t,prog[t.id])]++);
  const pc=list.length?Math.round(c.done/list.length*100):0;
  return `<div class="card"><div class="stats"><div><b>${pc}%</b><div class="muted">Completed</div></div>
  <div><b>${c.done}</b><div class="muted">Done</div></div><div><b>${c.pending}</b><div class="muted">Pending</div></div>
  <div><b>${c.undone}</b><div class="muted">Undone</div></div></div><div class="bar"><i style="width:${pc}%"></i></div></div>`;
}
function renderUser(){
  setTabs([["today","Today"],["upcoming","Upcoming"],["calendar","Calendar"],["stats","Progress"],["history","History"],["tasks","My Tasks"],["import","Import"],["feedback","Feedback"]]);
  if(tab==="calendar")return calendar();if(tab==="stats")return stats();if(tab==="tasks")return adminTasks();if(tab==="import")return adminBulk();if(tab==="feedback")return feedbackTab();
  const td=todayStr();let h="";
  if(tab==="today"){
    const l=sortCur(tasks.filter(t=>t.date===td));
    h=summary(l)+`<div class="card">${l.map(t=>taskRow(t,true)).join("")||'<p class="muted">No tasks for today.</p>'}</div>`;
  }else if(tab==="upcoming"){
    const l=tasks.filter(t=>t.date>td);
    h=`<div class="card">${l.map(t=>taskRow(t,true)).join("")||'<p class="muted">Nothing upcoming.</p>'}</div>`;
  }else{
    const l=tasks.filter(t=>t.date<td);
    const days=[...new Set(l.map(t=>t.date))].sort().reverse();
    h=days.map(d=>{const dl=l.filter(t=>t.date===d);
      return `<h3>${d}</h3>${summary(dl)}<div class="card">${dl.map(t=>taskRow(t,true)).join("")}</div>`}).join("")||'<p class="muted">No previous days yet.</p>';
  }
  $("view").innerHTML=h;
  bindT();
}

function adminTasks(){
  const e=tasks.find(t=>t.id===editId)||{date:todayStr(),startTime:"09:00",deadline:"10:00",category:"Study"};
  $("view").innerHTML=`<div class="card"><h3>${editId?"Edit":"Add"} task</h3>
  <input id="f_title" placeholder="Title" value="${esc(e.title)}">
  <textarea id="f_desc" style="min-height:60px;font-family:inherit" placeholder="Description">${esc(e.description)}</textarea>
  <div class="grid"><label class="muted">Date<input id="f_date" type="date" value="${e.date}"></label>
  <label class="muted">Category<select id="f_cat">${cats.map(c=>`<option ${c===e.category?"selected":""}>${c}</option>`).join("")}</select></label>
  <label class="muted">Start<input id="f_start" type="time" value="${e.startTime}"></label>
  <label class="muted">Deadline<input id="f_dead" type="time" value="${e.deadline}"></label>${editId?"":`<label class="muted">Repeat<select id="f_rep"><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select></label><label class="muted">Repeat until<input id="f_until" type="date" value="${addDays(e.date,27)}"></label>`}</div>
  <button id="save">${editId?"Update":"Add task"}</button> ${editId?'<button id="cancel" class="ghost">Cancel</button>':""}</div>
  <div class="card">${tasks.map(t=>`<div class="task"><div><h4>${esc(t.title)}<span class="cat">${esc(t.category)}</span></h4>
  <div class="muted">${t.date} · ${t12(t.startTime)} – ${t12(t.deadline)}</div></div>
  <div><button class="sm ghost" data-e="${t.id}">Edit</button> <button class="sm danger" data-d="${t.id}">Delete</button></div></div>`).join("")||'<p class="muted">No tasks yet.</p>'}</div>`;
  $("save").onclick=async()=>{
    const d={title:$("f_title").value.trim(),description:$("f_desc").value.trim(),date:$("f_date").value,category:$("f_cat").value,startTime:$("f_start").value,deadline:$("f_dead").value};
    if(!d.title||!d.date)return toast("Title and date required");
    if(d.deadline<=d.startTime)return toast("Deadline must be after start time");
    try{
      if(editId)await updateDoc(doc(db,"users",me.uid,"tasks",editId),{...d,updatedAt:serverTimestamp()});
      else{
        const rep=$("f_rep").value,until=$("f_until").value,list=[],sid=rep==="none"?null:Math.random().toString(36).slice(2,10);
        for(let ds=d.date,n=0;n<366&&(rep==="none"?n===0:ds<=until);ds=addDays(ds,rep==="weekly"?7:1),n++)list.push({...d,date:ds,recurring:rep,...(sid?{seriesId:sid}:{})});
        for(let i=0;i<list.length;i+=450){const b=writeBatch(db);list.slice(i,i+450).forEach(t=>b.set(doc(tcol()),{...t,status:"undone",createdAt:serverTimestamp(),updatedAt:serverTimestamp()}));await b.commit()}
      }
      editId=null;await loadData();render();toast("Saved");
    }catch(x){toast(x.message)}
  };
  if(editId)$("cancel").onclick=()=>{editId=null;render()};
  $("view").querySelectorAll("[data-e]").forEach(b=>b.onclick=()=>{editId=b.dataset.e;render();scrollTo(0,0)});
  $("view").querySelectorAll("[data-d]").forEach(b=>b.onclick=async()=>{
    if(!confirm("Delete this task?"))return;
    await deleteDoc(doc(db,"users",me.uid,"tasks",b.dataset.d));await loadData();render();toast("Deleted")});
}
function adminBulk(){
  setTimeout(ttInit,0);
  $("view").innerHTML=TT_HTML+`<div class="card"><h3>Bulk add tasks</h3>
  <p class="muted">One task per line (paste from Excel/CSV):<br><code>title,date,start,deadline,category,description</code><br>e.g. <code>Python Practice,${todayStr()},08:00,09:00,Coding,Loops</code></p>
  <label class="muted">Or upload an Excel/CSV file (columns in the same order; header row optional)<input id="xl" type="file" accept=".xlsx,.xls,.csv"></label>
  <textarea id="bulk"></textarea><button id="pv">Preview &amp; edit</button><div id="bk_tbl"></div><button id="go" class="hidden">Upload all</button></div>`;
  let rowsB=[];
  const parseB=()=>$("bulk").value.split("\n").map(l=>l.trim()).filter(Boolean).map(r=>{
    const[title,date,st,dl,cat,...rest]=r.split(",").map(x=>x.trim());
    if(!title||!/^\d{4}-\d{2}-\d{2}$/.test(date||""))return null;
    return{title,date,startTime:normT(st,"09:00"),deadline:normT(dl,"10:00"),category:cats.find(c=>c.toLowerCase()===(cat||"").toLowerCase())||"Other",description:rest.join(",")}}).filter(Boolean);
  const opts=c=>cats.map(x=>`<option ${x===c?"selected":""}>${esc(x)}</option>`).join("");
  const showB=()=>{
    $("bk_tbl").innerHTML=rowsB.length?`<p class="muted" style="margin:12px 0 6px">Review and edit anything below, then upload.
      Set all categories: <select id="bk_all" style="width:auto;display:inline-block">${opts("")}</select> <button id="bk_apply" class="sm ghost">Apply</button></p>
    <div style="overflow-x:auto"><table class="edt"><tr><th></th><th>Title</th><th>Date</th><th>Start</th><th>Deadline</th><th>Category</th><th>Description</th></tr>
    ${rowsB.map((r,i)=>`<tr><td><button class="ibtn danger" data-rm="${i}" title="Remove">${ICON.trash}</button></td>
      <td><input data-i="${i}" data-f="title" value="${esc(r.title)}"></td><td><input type="date" data-i="${i}" data-f="date" value="${r.date}"></td>
      <td><input type="time" data-i="${i}" data-f="startTime" value="${r.startTime}"></td><td><input type="time" data-i="${i}" data-f="deadline" value="${r.deadline}"></td>
      <td><select data-i="${i}" data-f="category">${opts(r.category)}</select></td><td><input data-i="${i}" data-f="description" value="${esc(r.description)}"></td></tr>`).join("")}</table></div>`
      :'<p class="muted">No valid rows found. Each line needs at least a title and a date like 2026-12-07.</p>';
    $("go").classList.toggle("hidden",!rowsB.length);$("go").textContent=`Upload ${rowsB.length} tasks`;
    $("bk_tbl").querySelectorAll("[data-f]").forEach(el=>el.onchange=()=>{rowsB[+el.dataset.i][el.dataset.f]=el.value});
    $("bk_tbl").querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{rowsB.splice(+b.dataset.rm,1);showB()});
    const ap=$("bk_apply");if(ap)ap.onclick=()=>{const v=$("bk_all").value;rowsB.forEach(r=>r.category=v);showB()};
  };
  $("pv").onclick=()=>{rowsB=parseB();showB()};
  $("xl").onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
      const wb=XLSX.read(await f.arrayBuffer(),{type:"array",cellDates:true});
      const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,dateNF:"yyyy-mm-dd"});
      $("bulk").value=rows.filter(r=>r[0]&&String(r[0]).toLowerCase()!=="title")
        .map(r=>[r[0],r[1],normT(r[2],""),normT(r[3],""),r[4]||"",String(r[5]||"").replace(/[\r\n]+/g," ")].join(",")).join("\n");
      rowsB=parseB();showB();toast(`${rowsB.length} rows loaded — review, then upload`);
    }catch(x){toast("Could not read file: "+x.message)}
  };
  $("go").onclick=async()=>{
    if(!rowsB.length)return;
    const bad=rowsB.find(r=>!r.title.trim()||!r.date||r.deadline<=r.startTime);
    if(bad)return toast(`Check "${bad.title||"a row"}": it needs a title, a date and a deadline after the start time`);
    try{
      for(let i=0;i<rowsB.length;i+=450){const b=writeBatch(db);
        rowsB.slice(i,i+450).forEach(r=>b.set(doc(tcol()),{...r,status:"undone",recurring:"none",createdAt:serverTimestamp()}));await b.commit()}
      await loadData();toast(`${rowsB.length} tasks added`);tab="tasks";render();
    }catch(x){toast(x.message)}
  };
}
// ================= v2 additions =================
const normT=(s,def)=>{const m=String(s||"").match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i);if(!m)return def;
  let h=+m[1];if(m[3]){const pm=m[3].toUpperCase()==="PM";h=h%12+(pm?12:0)}return `${pad(h)}:${m[2]}`};
const bindT=()=>{const v=$("view");
  v.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>toggle(tasks.find(t=>t.id===b.dataset.t)));
  v.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{editId=b.dataset.edit;tab="tasks";render();scrollTo(0,0)});
  v.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{if(!confirm("Delete this task?"))return;await deleteDoc(doc(db,"users",me.uid,"tasks",b.dataset.del));await loadData();render()})};
const isDone=t=>prog[t.id]?.status==="done";

// ---- calendar ----
let calM=new Date(),selDay=todayStr();
function calendar(){
  const y=calM.getFullYear(),m=calM.getMonth(),first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();
  let cells="<div></div>".repeat(first);
  for(let d=1;d<=n;d++){
    const ds=`${y}-${pad(m+1)}-${pad(d)}`,l=tasks.filter(t=>t.date===ds);
    const dots=l.slice(0,6).map(t=>`<i class="dot ${isAdmin?"admin":statusOf(t,prog[t.id])}"></i>`).join("");
    cells+=`<div class="day ${ds===selDay?"sel":""} ${ds===todayStr()?"today":""}" data-d="${ds}">${d}<div>${dots}</div></div>`;
  }
  const l=sortCur(tasks.filter(t=>t.date===selDay));
  $("view").innerHTML=`<div class="card"><div class="calhead"><button class="ghost sm" id="pm">‹</button>
  <b>${calM.toLocaleString("default",{month:"long",year:"numeric"})}</b><button class="ghost sm" id="nm">›</button></div>
  <div class="cal">${["S","M","T","W","T","F","S"].map(x=>`<b class="muted">${x}</b>`).join("")}${cells}</div></div>
  <div class="card"><h3>${selDay}</h3>${l.map(t=>taskRow(t,!isAdmin,isAdmin)).join("")||'<p class="muted">No tasks on this day.</p>'}</div>`;
  $("pm").onclick=()=>{calM=new Date(y,m-1,1);calendar()};
  $("nm").onclick=()=>{calM=new Date(y,m+1,1);calendar()};
  $("view").querySelectorAll(".day").forEach(c=>c.onclick=()=>{selDay=c.dataset.d;calendar()});
  bindT();
}

// ---- stats: streaks + charts ----
function dayPct(ds){const l=tasks.filter(t=>t.date===ds);return l.length?l.filter(isDone).length/l.length:null}
function stats(){
  const td=todayStr(),days=[];
  for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push(`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`)}
  const ds=[...new Set(tasks.map(t=>t.date))].filter(d=>d<=td).sort();
  let best=0,run=0;ds.forEach(d=>{if(dayPct(d)===1){run++;best=Math.max(best,run)}else run=0});
  let cur=0;for(let i=ds.length-1;i>=0;i--){if(dayPct(ds[i])===1)cur++;else if(ds[i]===td)continue;else break}
  const total=tasks.filter(t=>t.date<=td),done=total.filter(isDone).length;
  const bars=days.map(d=>{const p=dayPct(d);return `<div class="col" title="${d}: ${p==null?"no tasks":Math.round(p*100)+"%"}">
    <div class="colbar"><i style="height:${p==null?0:Math.round(p*100)}%"></i></div><span>${d.slice(8)}</span></div>`}).join("");
  const catBars=cats.map(c=>{const l=tasks.filter(t=>t.category===c&&t.date<=td);if(!l.length)return"";
    const p=Math.round(l.filter(isDone).length/l.length*100);
    return `<div class="muted">${c} — ${p}% (${l.filter(isDone).length}/${l.length})</div><div class="bar"><i style="width:${p}%"></i></div>`}).join("");
  $("view").innerHTML=`<div class="card"><div class="stats">
    <div><b>🔥 ${cur}</b><div class="muted">Current streak (days)</div></div>
    <div><b>🏆 ${best}</b><div class="muted">Best streak</div></div>
    <div><b>${done}/${total.length}</b><div class="muted">Tasks done so far</div></div></div>
    <p class="muted">A streak counts consecutive days with tasks where everything was completed.</p></div>
  ${periodCard()}${chartCard()}
  <div class="card"><h3>By category</h3>${catBars||'<p class="muted">No data yet.</p>'}</div>`;
}

// ---- notifications (work while DailyTrack is open in a browser tab) ----
// ---- notification centre (🔔): admin announcements + work reminders ----
let notes=[],readAt=0;
const nkey=k=>`dt_${k}_${me.uid}`;
function loadNotes(){try{notes=JSON.parse(localStorage.getItem(nkey("nw"))||"[]");readAt=+localStorage.getItem(nkey("nr"))||0}catch{notes=[];readAt=0}updBadge()}
function saveNotes(){try{localStorage.setItem(nkey("nw"),JSON.stringify(notes.slice(-60)));localStorage.setItem(nkey("nr"),String(readAt))}catch{}}
function notify(msg){toast(msg);if("Notification" in window&&Notification.permission==="granted")new Notification("DailyTrack",{body:msg})}
function addNote(id,msg,quiet){
  if(notes.some(n=>n.id===id))return;
  notes.push({id,msg,ts:Date.now()});saveNotes();if(!quiet)notify(msg);updBadge();
  if(!$("npanel").classList.contains("hidden"))drawPanel();
}
const allItems=()=>[...notice.map(a=>({kind:"admin",title:a.title,msg:a.message,important:a.important,ts:ms(a.createdAt)||Date.now()})),
  ...notes.map(n=>({kind:"work",msg:n.msg,ts:n.ts}))].sort((a,b)=>b.ts-a.ts);
function updBadge(){const n=isAdmin||!me?0:allItems().filter(i=>i.ts>readAt).length;
  $("bell").innerHTML=ICON.bell+(n?`<span class="nb">${n>9?"9+":n}</span>`:"")}
function drawPanel(){
  const items=allItems(),un=items.filter(i=>i.ts>readAt).length,p=$("npanel");
  const f=t=>new Date(t).toLocaleString([],{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
  p.innerHTML=`<div class="nhead"><b>Notifications${un?` (${un} new)`:""}</b><button class="sm ghost" id="nread" ${un?"":"disabled"}>Mark all read</button></div>
  <div class="nlist">${items.map(i=>`<div class="nitem ${i.ts>readAt?"unread":""} ${i.important?"imp":""}"><div>${i.kind==="admin"?`📢 <b>${esc(i.title)}</b><br>${esc(i.msg)}`:`⏰ ${esc(i.msg)}`}</div><div class="muted">${i.kind==="admin"?"Admin · ":""}${f(i.ts)}</div></div>`).join("")||'<p class="muted" style="padding:12px">No notifications yet.</p>'}</div>
  ${"Notification" in window&&Notification.permission==="default"?'<div class="nfoot"><button class="sm ghost" id="nperm">Enable browser alerts</button></div>':""}`;
  $("nread").onclick=()=>{readAt=Date.now();saveNotes();drawPanel();updBadge()};
  const np=$("nperm");if(np)np.onclick=async()=>{await Notification.requestPermission();drawPanel()};
}
(function(){
  const p=document.createElement("div");p.id="npanel";p.className="npanel hidden";p.onclick=e=>e.stopPropagation();document.body.appendChild(p);
  $("bell").classList.add("hidden");
  $("bell").onclick=e=>{e.stopPropagation();p.classList.toggle("hidden");if(!p.classList.contains("hidden"))drawPanel()};
  document.addEventListener("click",()=>p.classList.add("hidden"));
})();
function checkReminders(){
  if(!me||isAdmin)return;const now=new Date();
  tasks.filter(t=>t.date===todayStr()&&!isDone(t)).forEach(t=>{
    const toStart=(new Date(`${t.date}T${t.startTime}`)-now)/60000,toDead=(new Date(`${t.date}T${t.deadline}`)-now)/60000;
    if(toStart<=10&&toStart>0)addNote(t.id+":soon",`Starting soon: ${t.title} (${t12(t.startTime)})`);
    if(toStart<=0&&toDead>0)addNote(t.id+":live",`Now live: ${t.title} until ${t12(t.deadline)}`);
    if(toDead<=30&&toDead>0)addNote(t.id+":dl",`Deadline in ${Math.ceil(toDead)} min: ${t.title}`);
    if(toDead<=0)addNote(t.id+":miss",`Missed deadline: ${t.title} is now Pending`,true);
  });
}
setInterval(checkReminders,60000);setTimeout(checkReminders,5000);
// ===== weekly timetable import (PDF / Excel grid) =====
const DAYN=["sun","mon","tue","wed","thu","fri","sat"];
const dayNum=s=>DAYN.indexOf(String(s).trim().slice(0,3).toLowerCase());
const isDayName=s=>/^(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?$/i.test(String(s).trim());
const SKIP=/^(-+|—|–|free|break|lunch|nil|na|n\/a)$/i;
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const addDays=(s,n)=>{const d=new Date(s+"T00:00:00");d.setDate(d.getDate()+n);return ymd(d)};
const h24=(h,mer)=>h%12+(/pm/i.test(mer)?12:0);
function parsePeriod(s){
  s=String(s).replace(/(\d)\s+(?=\d)/g,"$1").replace(/([AP])\s+M/gi,"$1M");
  const m=s.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*(?:[-–—]|to)\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
  if(!m)return null;
  const a=+m[1],am=+(m[2]||0),b=+m[4],bm=+(m[5]||0),aM=m[3],bM=m[6];let st,e;
  if(bM){e=h24(b,bM)*60+bm;const eA=e===0?1440:e;
    if(aM)st=h24(a,aM)*60+am;
    else{const s1=h24(a,bM)*60+am,s2=h24(a,/pm/i.test(bM)?"AM":"PM")*60+am;st=s1<eA?s1:s2}
    e=eA;
  }else{st=aM?h24(a,aM)*60+am:a*60+am;e=b*60+bm;if(e<=st)e+=720}
  const f=x=>x>=1440?"23:59":`${pad(Math.floor(x/60))}:${pad(x%60)}`;
  return{start:f(st),end:f(e)};
}
function guessCat(t){
  if(/cod|program|java|python|dsa|c\+\+/i.test(t))return"Coding";
  if(/assign/i.test(t))return"Assignment";
  if(/personal|gym|exercise|walk|family/i.test(t))return"Personal";
  return"Study";
}
async function pdfGrid(file){
  const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  const out=[];
  for(let p=1;p<=pdf.numPages;p++){
    const tc=await(await pdf.getPage(p)).getTextContent();
    const its=tc.items.filter(i=>i.str.trim()).map(i=>({s:i.str.trim(),x:i.transform[4],c:i.transform[4]+i.width/2,e:i.transform[4]+i.width,h:i.height||10,y:i.transform[5]}));
    its.sort((a,b)=>b.y-a.y||a.x-b.x);
    const lines=[];
    its.forEach(i=>{const l=lines[lines.length-1];if(l&&Math.abs(l.y-i.y)<3)l.it.push(i);else lines.push({y:i.y,it:[i]})});
    const hi=lines.findIndex(l=>l.it.filter(i=>isDayName(i.s)).length>=3);
    if(hi<0)continue;
    const hdr=lines[hi].it.sort((a,b)=>a.x-b.x),days=hdr.filter(i=>isDayName(i.s));
    const per=hdr.find(i=>!isDayName(i.s)&&i.x<days[0].x);
    const anchors=[{k:-1,c:per?per.c:days[0].c-120},...days.map(i=>({k:dayNum(i.s),c:i.c}))];
    const L=lines.slice(hi+1).map(l=>{
      const cells={},ends={};
      l.it.sort((a,b)=>a.x-b.x).forEach(i=>{
        const a=anchors.reduce((m,n)=>Math.abs(n.c-i.c)<Math.abs(m.c-i.c)?n:m);
        const sep=cells[a.k]&&i.x-ends[a.k]>=i.h*0.2?" ":"";
        cells[a.k]=(cells[a.k]||"")+sep+i.s;ends[a.k]=i.e});
      return{y:l.y,cells};
    });
    // a row = period text, which may wrap onto several nearby lines (e.g. "10:30 AM –" / "12:30 PM")
    const rows=[];
    L.forEach(l=>{if(!l.cells[-1])return;const r=rows[rows.length-1];
      if(r&&r.ys[r.ys.length-1]-l.y<22){r.ys.push(l.y);r.per.push(l.cells[-1]);r.lines.push(l)}
      else rows.push({ys:[l.y],per:[l.cells[-1]],lines:[l]})});
    L.forEach(l=>{if(l.cells[-1]||!rows.length)return;
      let b=rows[0],bd=1e9;
      rows.forEach(r=>{const d=Math.abs(r.ys.reduce((x,y)=>x+y,0)/r.ys.length-l.y);if(d<bd){bd=d;b=r}});
      b.lines.push(l)});
    rows.forEach(r=>{const dd={};
      r.lines.sort((a,b)=>b.y-a.y).forEach(l=>{for(const k in l.cells)if(k!=="-1")dd[k]=((dd[k]||"")+" "+l.cells[k]).trim()});
      out.push({period:r.per.join(" "),days:dd})});
  }
  return out;
}
function xlGrid(rows){
  const hi=rows.findIndex(r=>r.filter(isDayName).length>=3);if(hi<0)return[];
  const cols=rows[hi].map((v,i)=>isDayName(v)?{i,k:dayNum(v)}:null).filter(Boolean);
  const pc=Math.max(0,cols[0].i-1);
  return rows.slice(hi+1).filter(r=>r[pc]).map(r=>({period:String(r[pc]),days:Object.fromEntries(cols.map(c=>[c.k,String(r[c.i]||"").trim()]))}));
}
function gridToSlots(grid){
  const slots=[],bad=[];
  grid.forEach(r=>{const p=parsePeriod(r.period);if(!p){bad.push(r.period);return}
    for(const k in r.days){const t=(r.days[k]||"").trim();if(!t||SKIP.test(t))continue;
      slots.push({day:+k,title:t,start:p.start,end:p.end,category:guessCat(t)})}});
  return{slots,bad};
}

// ===== topic plan (dates down the side, subjects across) =====
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const norm=s=>String(s).toLowerCase().replace(/\(.*?\)/g," ").replace(/[^a-z0-9]+/g," ").trim();
const subjMatch=(a,b)=>{a=norm(a);b=norm(b);return!!a&&!!b&&(a.includes(b)||b.includes(a))};
const serialDate=n=>{const d=new Date(Date.UTC(1899,11,30)+Math.round(n)*864e5);return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`};
function anyDate(v){
  if(typeof v==="number"&&v>20000)return serialDate(v);
  const s=String(v==null?"":v).trim();let m;
  if(m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  if(m=s.match(/^(\d{1,2})[- ]([A-Za-z]{3})[a-z]*[- ,]*(\d{4})/)){const mo=MON[m[2].toLowerCase()];if(mo)return `${m[3]}-${pad(mo)}-${pad(+m[1])}`}
  if(m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/))return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  return null;
}
function parsePlan(rows){
  const i=rows.findIndex(r=>anyDate(r[0]));if(i<0)return null;
  const hdr=i>0?rows[i-1]:rows[0],dates={},subjects=[];
  hdr.forEach((h,c)=>{if(c>0&&String(h||"").trim())subjects.push({c,name:String(h).trim()})});
  rows.slice(i).forEach(r=>{const d=anyDate(r[0]);if(!d)return;dates[d]=dates[d]||{};
    subjects.forEach(s=>{const v=String(r[s.c]==null?"":r[s.c]).trim();if(v)dates[d][s.name]=v})});
  const ds=Object.keys(dates).sort();
  return ds.length?{dates,subjects:subjects.map(s=>s.name),min:ds[0],max:ds[ds.length-1]}:null;
}
function buildOps(slots,plan,from,to,tasks){
  const synth=!slots.length&&plan;
  if(synth){slots=[];plan.subjects.forEach((s,i)=>{for(let k=0;k<7;k++)slots.push({day:k,title:s.replace(/\s*\(.*?\)\s*/g," ").trim(),start:`${pad(9+i)}:00`,end:`${pad(10+i)}:00`,category:"Study"})})}
  const topic=(ds,title)=>{const row=plan&&plan.dates[ds];if(!row)return"";const k=Object.keys(row).find(h=>subjMatch(h,title));return k?row[k]:""};
  const byKey=new Map(tasks.map(t=>[`${t.date}|${t.title}|${t.startTime}`,t])),adds=[],upd=[];
  for(let d=new Date(from+"T00:00:00"),n=0;ymd(d)<=to&&n<366;d.setDate(d.getDate()+1),n++){
    const ds=ymd(d);
    slots.filter(s=>s.day===d.getDay()).forEach(s=>{
      const desc=topic(ds,s.title),ex=byKey.get(`${ds}|${s.title}|${s.start}`);
      if(!ex){if(synth&&!desc)return;adds.push({title:s.title,description:desc,date:ds,category:s.category,startTime:s.start,deadline:s.end})}
      else if(desc&&!ex.description)upd.push({id:ex.id,description:desc});
    });
  }
  return{adds,upd};
}

// ===== topic plan from a PDF (tables of "Subject (CODE)" with one topic per day) =====
async function pdfLines(file){
  const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise,out=[];
  for(let p=1;p<=pdf.numPages;p++){
    const tc=await(await pdf.getPage(p)).getTextContent();
    const its=tc.items.filter(i=>i.str.trim()).map(i=>({s:i.str.trim(),x:i.transform[4],e:i.transform[4]+i.width,h:i.height||10,y:i.transform[5]}));
    its.sort((a,b)=>b.y-a.y||a.x-b.x);
    const lines=[];its.forEach(i=>{const l=lines[lines.length-1];if(l&&Math.abs(l.y-i.y)<3)l.it.push(i);else lines.push({y:i.y,it:[i]})});
    lines.forEach(l=>{let t="",e=null;l.it.sort((a,b)=>a.x-b.x).forEach(i=>{t+=(e!==null&&i.x-e>=i.h*0.2?" ":"")+i.s;e=i.e});out.push(t)});
  }
  return out;
}
const P_DATE=/^(\d{1,2})-([A-Za-z]{3})-(\d{4})\b\s*(.*)$/;
const P_HDR=/^(?:Date\s+)?(.+?\((?=[A-Z0-9 -]*\d)[A-Z]{2,5}[- ]?[A-Z0-9]{2,}\))\s*$/;
const P_START=/^(U\d+\s*\(|Revision:|PYQ Practice:|Weak Topic Drill:|Mock Test:|Final |Rapid Skim:)/;
function planFromLines(lines,startDate){
  const blocks=[];let cur=null,ent=null,m;
  lines.forEach(raw=>{let line=raw.trim();if(!line)return;
    if(!P_START.test(line)&&(m=line.match(P_HDR))){cur={name:m[1].trim(),entries:[],dates:[]};blocks.push(cur);ent=null;return}
    if(!cur)return;
    if(m=line.match(P_DATE)){cur.dates.push(`${m[3]}-${pad(MON[m[2].toLowerCase()]||1)}-${pad(+m[1])}`);line=(m[4]||"").trim();if(!line)return}
    if(P_START.test(line)){ent={text:line};cur.entries.push(ent);return}
    if(ent)ent.text+=(/-$/.test(ent.text)?"":" ")+line;
  });
  // topics are matched to dates by position: the first table that lists dates gives the date sequence
  const dl=(blocks.find(b=>b.dates.length)||{dates:[]}).dates,dates={},subjects=[];
  blocks.forEach(b=>{if(!b.entries.length)return;subjects.push(b.name);
    b.entries.forEach((e,i)=>{
      const d=i<dl.length?dl[i]:dl.length?addDays(dl[dl.length-1],i-dl.length+1):addDays(startDate,i);
      (dates[d]=dates[d]||{})[b.name]=e.text.replace(/\s+/g," ").trim()})});
  const ds=Object.keys(dates).sort();
  return ds.length?{dates,subjects,min:ds[0],max:ds[ds.length-1],assumed:!dl.length}:null;
}
const pdfPlan=async(file,startDate)=>planFromLines(await pdfLines(file),startDate);

if(window.pdfjsLib)pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
const TT_HTML=`<div class="card"><h3>Build routine: timetable + daily topics</h3>
  <p class="muted">1) Weekly timetable (PDF or Excel grid) repeats on matching weekdays.<br>2) Optional topic plan (Excel: dates down the side, subjects across) adds each day's topic to that subject's task. You can use either one alone or both together.</p>
  <label class="muted"><b>Step 1</b> — upload the subject timetable (decides which subject/work happens at which time)<input id="tt" type="file" accept=".pdf,.xlsx,.xls,.csv"></label>
  <div id="tt_prev" style="overflow-x:auto"></div>
  <div id="tt_edit"></div>
  <label class="muted"><b>Step 2</b> — upload the daily topics, Excel or PDF (decides the description of the work each day)<input id="tt_plan" type="file" accept=".pdf,.xlsx,.xls,.csv"></label>
  <div id="plan_prev"></div>
  <div class="grid"><label class="muted">Step 3 — routine from<input id="tt_from" type="date"></label><label class="muted">To<input id="tt_to" type="date"></label></div>
  <button id="tt_go" class="hidden">Create tasks</button></div>`;
let ttSlots=[],ttPlan=null;
function ttInit(){
  const f=$("tt");if(!f)return;
  $("tt_from").value=todayStr();$("tt_to").value=addDays(todayStr(),27);
  const showGo=()=>$("tt_go").classList.toggle("hidden",!(ttSlots.length||ttPlan));
  const planPrev=()=>{
    if(!ttPlan){$("plan_prev").innerHTML="";return}
    const titles=[...new Set(ttSlots.map(s=>s.title))];
    $("plan_prev").innerHTML=`<p class="muted">${Object.keys(ttPlan.dates).length} days (${ttPlan.min} → ${ttPlan.max}).${ttPlan.assumed?" No dates were found, so topics are placed one per day starting from the From date.":""}</p><table>
      ${ttPlan.subjects.map(n=>{const m=titles.filter(t=>subjMatch(n,t));
        return `<tr><td>${esc(n)}</td><td>${m.length?"✓ "+esc(m.join(", ")):ttSlots.length?'<span class="err">no timetable match</span>':"will get a default 1-hour slot"}</td></tr>`}).join("")}</table>`;
  };
  const ttEdit=()=>{
    const box=$("tt_edit");
    if(!ttSlots.length){box.innerHTML="";return}
    const names=[...new Set(ttSlots.map(s=>s.title))],dn=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const opts=c=>cats.map(x=>`<option ${x===c?"selected":""}>${esc(x)}</option>`).join("");
    box.innerHTML=`<h4 style="margin:14px 0 6px">Edit before creating</h4>
    <div style="overflow-x:auto"><table class="edt"><tr><th>Use</th><th>Subject (rename)</th><th>Category</th></tr>
    ${names.map((n,i)=>{const sl=ttSlots.filter(s=>s.title===n);return `<tr><td><input type="checkbox" data-use="${i}" ${sl.some(s=>!s.off)?"checked":""}></td><td><input data-ren="${i}" value="${esc(n)}"></td><td><select data-cat="${i}">${opts(sl[0].category)}</select></td></tr>`}).join("")}</table></div>
    <details style="margin-top:10px"><summary class="muted">Edit individual time slots</summary><div style="overflow-x:auto"><table class="edt"><tr><th></th><th>Day</th><th>Subject</th><th>Start</th><th>End</th></tr>
    ${ttSlots.map((s,i)=>`<tr style="${s.off?"opacity:.45":""}"><td><button class="ibtn danger" data-sdel="${i}" title="Remove slot">${ICON.trash}</button></td><td>${dn[s.day]}</td><td>${esc(s.title)}</td><td><input type="time" data-st="${i}" value="${s.start}"></td><td><input type="time" data-en="${i}" value="${s.end}"></td></tr>`).join("")}</table></div></details>`;
    const ch=(sel,fn)=>box.querySelectorAll(sel).forEach(el=>el.onchange=()=>fn(el));
    ch("[data-use]",el=>{const n=names[+el.dataset.use];ttSlots.forEach(s=>{if(s.title===n)s.off=!el.checked});ttEdit()});
    ch("[data-ren]",el=>{const n=names[+el.dataset.ren],v=el.value.trim();if(v)ttSlots.forEach(s=>{if(s.title===n)s.title=v});ttEdit();planPrev()});
    ch("[data-cat]",el=>{const n=names[+el.dataset.cat];ttSlots.forEach(s=>{if(s.title===n)s.category=el.value})});
    ch("[data-st]",el=>{ttSlots[+el.dataset.st].start=el.value});ch("[data-en]",el=>{ttSlots[+el.dataset.en].end=el.value});
    box.querySelectorAll("[data-sdel]").forEach(b=>b.onclick=()=>{ttSlots.splice(+b.dataset.sdel,1);ttEdit();planPrev();showGo()});
  };
  f.onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    $("tt_prev").innerHTML='<p class="muted">Reading…</p>';
    try{
      let grid;
      if(/\.pdf$/i.test(file.name)){
        if(!window.pdfjsLib)throw new Error("PDF reader did not load — check your internet connection");
        grid=await pdfGrid(file);
      }else{
        const wb=XLSX.read(await file.arrayBuffer(),{type:"array"});
        grid=xlGrid(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false}));
      }
      const r=gridToSlots(grid);ttSlots=r.slots;
      if(!ttSlots.length)throw new Error("No timetable found. Header row needs day names (Mon, Tue…) and a period column like '8 - 10 AM'.");
      const order=[1,2,3,4,5,6,0],names=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
      $("tt_prev").innerHTML=`<table><tr><th>Period</th>${order.map(k=>`<th>${names[k]}</th>`).join("")}</tr>
        ${grid.map(g=>{const p=parsePeriod(g.period);
          return `<tr><td>${p?t12(p.start)+" – "+t12(p.end):`<span class="err">${esc(g.period)} ?</span>`}</td>${order.map(k=>`<td>${esc(g.days[k]||"")}</td>`).join("")}</tr>`}).join("")}</table>
        <p class="muted">${ttSlots.length} slots per week found.${r.bad.length?` Skipped unreadable periods: ${esc(r.bad.join(", "))}.`:""}</p>`;
    }catch(x){ttSlots=[];$("tt_edit").innerHTML="";$("tt_prev").innerHTML=`<p class="err">${esc(x.message)}</p>`}
    ttEdit();planPrev();showGo();
  };
  $("tt_plan").onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(/\.pdf$/i.test(file.name)){
        if(!window.pdfjsLib)throw new Error("PDF reader did not load — check your internet connection");
        ttPlan=await pdfPlan(file,$("tt_from").value||todayStr());
        if(!ttPlan)throw new Error("No topics found in this PDF.");
      }else{
        const wb=XLSX.read(await file.arrayBuffer(),{type:"array"});
        ttPlan=parsePlan(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true}));
        if(!ttPlan)throw new Error("No dates found in the first column.");
      }
      $("tt_from").value=ttPlan.min;$("tt_to").value=ttPlan.max;
    }catch(x){ttPlan=null;$("plan_prev").innerHTML=`<p class="err">${esc(x.message)}</p>`;showGo();return}
    planPrev();showGo();
  };
  $("tt_go").onclick=async()=>{
    const from=$("tt_from").value,to=$("tt_to").value;
    if(!from||!to||to<from)return toast("Check the date range");
    const act=ttSlots.filter(s=>!s.off);
    if(ttSlots.length&&!act.length)return toast("All subjects are turned off");
    if(act.some(s=>s.end<=s.start))return toast("A slot's end time must be after its start time");
    const{adds,upd}=buildOps(act,ttPlan,from,to,tasks);
    if(!adds.length&&!upd.length)return toast("Nothing new to add (already exists?)");
    if(!confirm(`Create ${adds.length} tasks and add topics to ${upd.length} existing tasks (${from} → ${to})?`))return;
    try{
      const ops=[...adds.map(a=>["s",a]),...upd.map(u=>["u",u])];
      for(let i=0;i<ops.length;i+=450){const b=writeBatch(db);
        ops.slice(i,i+450).forEach(([k,v])=>k==="s"?b.set(doc(tcol()),{...v,status:"undone",recurring:"weekly",createdAt:serverTimestamp()}):b.update(doc(db,"users",me.uid,"tasks",v.id),{description:v.description}));
        await b.commit()}
      await loadData();toast(`${adds.length} created, ${upd.length} updated`);tab="tasks";render();
    }catch(x){toast(x.message)}
  };
}

// ---- row colours: red = missed, green = happening now (shown first), white = upcoming ----
const isNow=t=>{const n=new Date();return new Date(`${t.date}T${t.startTime||"00:00"}`)<=n&&n<new Date(`${t.date}T${t.deadline||"23:59"}`)};
const rowCls=(t,s)=>s==="done"?"r-done":s==="pending"?"r-red":isNow(t)?"r-now":"";
const sortCur=l=>[...l].sort((a,b)=>(!isDone(b)&&isNow(b))-(!isDone(a)&&isNow(a)));
setInterval(()=>{if(me&&!isAdmin){syncStats();if(["today","upcoming","calendar"].includes(tab))render()}},60000);

// ================= v3: user extras =================
const byNew=(a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0);
function periodCard(){
  const td=todayStr(),ws=addDays(td,-((new Date().getDay()+6)%7)),mo=td.slice(0,8);
  return `<div class="card"><h3>Progress</h3>${[["Today",td,td],["This week",ws,addDays(ws,6)],["This month",mo+"01",mo+"31"]].map(([l,a,b])=>{
    const x=tasks.filter(t=>t.date>=a&&t.date<=b),d=x.filter(isDone).length,p=x.length?Math.round(d/x.length*100):0;
    return `<div class="muted">${l} — ${p}% (${d}/${x.length})</div><div class="bar"><i style="width:${p}%"></i></div>`}).join("")}</div>`;
}
async function feedbackTab(){
  const r=await getDocs(query(collection(db,"feedback"),where("userId","==",me.uid)));
  const my=r.docs.map(d=>d.data()).sort(byNew);
  $("view").innerHTML=`<div class="card"><h3>Send feedback or report a problem</h3><textarea id="fb" style="min-height:90px;font-family:inherit"></textarea><button id="fbs">Send</button>
  <p class="muted">📧 Email notifications when a task goes live — <b>coming soon</b>. For now, press 🔔 at the top for browser reminders.</p></div>
  <div class="card"><h3>Your messages</h3>${my.map(f=>`<div class="task"><div>${esc(f.message)}<div class="muted">${esc(f.status)}${f.reply?" — Admin: "+esc(f.reply):""}</div></div></div>`).join("")||'<p class="muted">None yet.</p>'}</div>`;
  $("fbs").onclick=async()=>{const m=$("fb").value.trim();if(!m)return;
    await addDoc(collection(db,"feedback"),{userId:me.uid,name:me.displayName||"",email:me.email,message:m,status:"open",createdAt:serverTimestamp()});toast("Sent");feedbackTab()};
}

// ================= v3: admin console =================
const col=n=>getDocs(collection(db,n)).then(x=>x.docs.map(d=>({id:d.id,...d.data()})));
const fmtT=t=>t?.toDate?t.toDate().toLocaleString():"—";
const ms=t=>t?.toMillis?t.toMillis():0;
const on=(sel,fn)=>$("view").querySelectorAll(sel).forEach(b=>b.onclick=()=>fn(b));
const ADMIN_TABS=[["overview","Overview"],["users","Users"],["progress","Progress"],["activity","Activity"],["reports","Reports"],["ann","Announcements"],["fb","Feedback"],["cats","Categories"],["admins","Admins"],["settings","Settings"]];
async function renderAdmin(){
  setTabs(ADMIN_TABS);$("view").innerHTML='<p class="muted">Loading…</p>';
  const f={overview:aOverview,users:()=>aUsers(""),progress:aProgress,activity:aActivity,reports:aReports,ann:aAnn,fb:aFb,cats:aCats,admins:aAdmins,settings:aSettings}[tab]||aOverview;
  try{await f()}catch(e){$("view").innerHTML=`<div class="card err">${esc(e.message)}</div>`}
}
async function aOverview(){
  const [U,F,A,L]=await Promise.all([col("users"),col("feedback"),col("announcements"),
    getDocs(query(collection(db,"activityLogs"),orderBy("timestamp","desc"),limit(500))).then(x=>x.docs.map(d=>d.data())).catch(()=>[])]);
  const day=864e5,now=Date.now(),t0=new Date().setHours(0,0,0,0),sum=k=>U.reduce((a,u)=>a+(u.stats?.[k]||0),0),tot=sum("total");
  const kpis=[["👥","Total users",U.length],["🟢","Active today",U.filter(u=>ms(u.lastLogin)>=t0).length],["📅","Active (7 days)",U.filter(u=>ms(u.lastLogin)>now-7*day).length],
    ["🆕","New (7 days)",U.filter(u=>ms(u.createdAt)>now-7*day).length],["📝","Total tasks",tot],["✅","Completion",(tot?Math.round(sum("done")/tot*100):0)+"%"],
    ["⏳","Pending tasks",sum("pending")],["💬","Open feedback",F.filter(f=>f.status==="open").length],["🚫","Deactivated",U.filter(u=>u.accountStatus==="deactivated").length]];
  const days=[];for(let i=6;i>=0;i--)days.push(addDays(todayStr(),-i));
  const lg=days.map(d=>L.filter(l=>l.timestamp?.toDate&&ymd(l.timestamp.toDate())===d).length),mx=Math.max(1,...lg);
  const attn=U.filter(u=>u.stats?.pending>0).sort((a,b)=>b.stats.pending-a.stats.pending).slice(0,5);
  const news=[...U].sort((a,b)=>ms(b.createdAt)-ms(a.createdAt)).slice(0,5);
  const fb=F.filter(f=>f.status==="open").sort(byNew).slice(0,3),an=[...A].sort(byNew).slice(0,3);
  const none='<p class="muted">Nothing here yet.</p>',row=(a,b)=>`<div class="task"><div>${a}</div><div class="muted">${b}</div></div>`;
  $("view").innerHTML=`<div class="card"><h3 style="margin:0">Welcome back, ${esc(me.displayName||"Admin")} 👋</h3>
  <div class="muted">${new Date().toLocaleDateString([],{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>
  <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">${[["ann","📢 New announcement"],["users","👥 Manage users"],["progress","📊 User progress"],["fb","💬 Feedback"]].map(([k,l])=>`<button class="sm ghost" data-go="${k}">${l}</button>`).join("")}</div></div>
  <div class="ov">${kpis.map(([i,l,v])=>`<div class="kpi"><span>${i}</span><b>${v}</b><div class="muted">${l}</div></div>`).join("")}</div>
  <div class="two"><div class="card"><h3>Logins — last 7 days</h3><div class="chart" style="height:110px">${lg.map((n,i)=>`<div class="col" title="${days[i]}: ${n} logins"><div class="colbar"><i style="height:${n/mx*100}%"></i></div><span>${days[i].slice(8)}</span></div>`).join("")}</div></div>
  <div class="card"><h3>Needs attention</h3>${attn.map(u=>row(esc(u.name)+`<br><span class="muted">${esc(u.email)}</span>`,`<span style="color:var(--pending);font-weight:600">${u.stats.pending} pending</span>`)).join("")||'<p class="muted">No pending tasks 🎉</p>'}</div></div>
  <div class="two"><div class="card"><h3>Recent sign-ups</h3>${news.map(u=>row(esc(u.name)+`<br><span class="muted">${esc(u.email)}</span>`,fmtT(u.createdAt))).join("")||none}</div>
  <div class="card"><h3>Open feedback</h3>${fb.map(f=>row(`<b>${esc(f.name||f.email)}</b><br>${esc(f.message.slice(0,90))}`,fmtT(f.createdAt))).join("")||'<p class="muted">No open feedback.</p>'}</div></div>
  <div class="two"><div class="card"><h3>Recent activity</h3>${L.slice(0,6).map(l=>row(esc(l.email),`${esc(l.action)} · ${fmtT(l.timestamp)}`)).join("")||none}</div>
  <div class="card"><h3>Latest announcements</h3>${an.map(a=>row(`<b>${esc(a.title)}</b>${a.important?" ❗":""}<br>${esc(a.message.slice(0,90))}`,fmtT(a.createdAt))).join("")||none}</div></div>`;
  on("[data-go]",b=>{tab=b.dataset.go;render()});
}
async function aUsers(q){
  const U=(await col("users")).filter(u=>((u.name||"")+(u.email||"")).toLowerCase().includes(q.toLowerCase()));
  $("view").innerHTML=`<div class="card"><input id="uq" placeholder="Search name or email, then press Enter" value="${esc(q)}"><div style="overflow-x:auto"><table><tr><th>User</th><th>Status</th><th>Last active</th><th>Done/Total</th><th></th></tr>
  ${U.map(u=>`<tr><td>${esc(u.name)}<br><span class="muted">${esc(u.email)}</span></td><td>${u.accountStatus||"active"}</td><td>${fmtT(u.lastLogin)}</td><td>${u.stats?u.stats.done+"/"+u.stats.total:"—"}</td>
  <td><button class="sm ghost" data-ed="${u.id}">Edit</button> <button class="sm ghost" data-tg="${u.id}">${u.accountStatus==="deactivated"?"Activate":"Deactivate"}</button> <button class="sm danger" data-rm="${u.id}">Delete</button></td></tr>`).join("")}</table></div></div>`;
  $("uq").onchange=e=>aUsers(e.target.value);
  on("[data-ed]",async b=>{const u=U.find(x=>x.id===b.dataset.ed),n=prompt("User name:",u.name);if(n){await updateDoc(doc(db,"users",u.id),{name:n.trim()});aUsers(q)}});
  on("[data-tg]",async b=>{const u=U.find(x=>x.id===b.dataset.tg);await updateDoc(doc(db,"users",u.id),{accountStatus:u.accountStatus==="deactivated"?"active":"deactivated"});aUsers(q)});
  on("[data-rm]",async b=>{if(!confirm("Delete this user's profile? They will be locked out. (Their sign-in account remains in Firebase Authentication.)"))return;await deleteDoc(doc(db,"users",b.dataset.rm));aUsers(q)});
}
async function aActivity(){
  const L=(await getDocs(query(collection(db,"activityLogs"),orderBy("timestamp","desc"),limit(100)))).docs.map(d=>d.data());
  $("view").innerHTML=`<div class="card" style="overflow-x:auto"><table><tr><th>Time</th><th>User</th><th>Action</th></tr>${L.map(l=>`<tr><td>${fmtT(l.timestamp)}</td><td>${esc(l.email)}</td><td>${esc(l.action)}</td></tr>`).join("")||'<tr><td colspan=3 class="muted">No activity yet.</td></tr>'}</table></div>`;
}
async function aReports(){
  const U=await col("users"),days=[];for(let i=13;i>=0;i--)days.push(addDays(todayStr(),-i));
  const reg=days.map(d=>U.filter(u=>u.createdAt?.toDate&&ymd(u.createdAt.toDate())===d).length),mx=Math.max(1,...reg);
  const top=U.filter(u=>u.stats?.total).sort((a,b)=>b.stats.done/b.stats.total-a.stats.done/a.stats.total).slice(0,10);
  $("view").innerHTML=`<div class="card"><h3>New registrations (14 days)</h3><div class="chart">${reg.map((n,i)=>`<div class="col" title="${days[i]}: ${n}"><div class="colbar"><i style="height:${n/mx*100}%"></i></div><span>${days[i].slice(8)}</span></div>`).join("")}</div></div>
  <div class="card"><h3>Completion by user</h3>${top.map(u=>{const p=Math.round(u.stats.done/u.stats.total*100);return `<div class="muted">${esc(u.name)} — ${p}% (${u.stats.done}/${u.stats.total})</div><div class="bar"><i style="width:${p}%"></i></div>`}).join("")||'<p class="muted">No task data yet.</p>'}
  <p class="muted">Only summary counts are shown; individual tasks stay private to each user.</p></div>`;
}
async function aAnn(){
  const A=(await col("announcements")).sort(byNew);
  $("view").innerHTML=`<div class="card"><h3>Announcement / notification</h3><input id="at" placeholder="Title"><textarea id="am" style="min-height:80px;font-family:inherit" placeholder="Message"></textarea>
  <label class="muted"><input id="ai" type="checkbox" style="width:auto"> Important (shown in red to users)</label><br><button id="ap">Publish</button></div>
  <div class="card">${A.map(a=>`<div class="task"><div><h4>${esc(a.title)}${a.important?" ❗":""}</h4><div class="muted">${esc(a.message)} · ${fmtT(a.createdAt)}</div></div><button class="sm danger" data-x="${a.id}">Delete</button></div>`).join("")||'<p class="muted">None.</p>'}</div>`;
  $("ap").onclick=async()=>{const title=$("at").value.trim(),message=$("am").value.trim();if(!title||!message)return toast("Title and message required");
    await addDoc(collection(db,"announcements"),{title,message,important:$("ai").checked,createdAt:serverTimestamp(),createdBy:me.uid});aAnn()};
  on("[data-x]",async b=>{await deleteDoc(doc(db,"announcements",b.dataset.x));aAnn()});
}
async function aFb(){
  const F=(await col("feedback")).sort(byNew);
  $("view").innerHTML=`<div class="card">${F.map(f=>`<div class="task"><div><b>${esc(f.name||f.email)}</b> <span class="badge ${f.status==="open"?"pending":"done"}">${esc(f.status)}</span><br>${esc(f.message)}<div class="muted">${fmtT(f.createdAt)}${f.reply?" · Reply: "+esc(f.reply):""}</div></div>
  <div><button class="sm ghost" data-rp="${f.id}">Reply</button> <button class="sm ghost" data-st="${f.id}">${f.status==="open"?"Resolve":"Reopen"}</button> <button class="sm danger" data-x="${f.id}">Delete</button></div></div>`).join("")||'<p class="muted">No feedback yet.</p>'}</div>`;
  on("[data-rp]",async b=>{const r=prompt("Reply to user:");if(r){await updateDoc(doc(db,"feedback",b.dataset.rp),{reply:r,status:"resolved"});aFb()}});
  on("[data-st]",async b=>{const f=F.find(x=>x.id===b.dataset.st);await updateDoc(doc(db,"feedback",f.id),{status:f.status==="open"?"resolved":"open"});aFb()});
  on("[data-x]",async b=>{await deleteDoc(doc(db,"feedback",b.dataset.x));aFb()});
}
async function aCats(){
  const C=await col("categories");
  $("view").innerHTML=`<div class="card"><h3>Categories</h3><p class="muted">Defaults (always available): ${CATS.join(", ")}. Add more for all users:</p><input id="cn" placeholder="New category"><button id="ca">Add</button></div>
  <div class="card">${C.map(c=>`<div class="task"><div>${esc(c.name)}</div><button class="sm danger" data-x="${c.id}">Delete</button></div>`).join("")||'<p class="muted">No custom categories.</p>'}</div>`;
  $("ca").onclick=async()=>{const n=$("cn").value.trim();if(!n)return;await addDoc(collection(db,"categories"),{name:n,createdAt:serverTimestamp()});aCats()};
  on("[data-x]",async b=>{await deleteDoc(doc(db,"categories",b.dataset.x));aCats()});
}
async function aAdmins(){
  const A=(await col("users")).filter(u=>u.role==="admin");
  $("view").innerHTML=`<div class="card"><h3>Admins</h3><input id="ae" type="email" placeholder="Email of a registered user"><button id="aa">Make admin</button></div>
  <div class="card">${A.map(a=>`<div class="task"><div>${esc(a.email||a.id)}${a.id===me.uid?" (you)":""}</div>${a.id===me.uid?"":`<button class="sm danger" data-x="${a.id}">Revoke</button>`}</div>`).join("")}</div>`;
  $("aa").onclick=async()=>{const em=$("ae").value.trim().toLowerCase(),u=(await col("users")).find(x=>(x.email||"").toLowerCase()===em);
    if(!u)return toast("No registered user with that email");
    await updateDoc(doc(db,"users",u.id),{role:"admin"});aAdmins()};
  on("[data-x]",async b=>{if(!confirm("Revoke admin rights?"))return;await updateDoc(doc(db,"users",b.dataset.x),{role:"user"});aAdmins()});
}
async function aSettings(){
  $("view").innerHTML=`<div class="card"><h3>Website settings</h3><input id="sn" placeholder="Website name" value="${esc(siteCfg.name)}"><input id="sl" placeholder="Logo image URL (optional)" value="${esc(siteCfg.logo||"")}">
  <label class="muted"><input id="sm" type="checkbox" style="width:auto" ${siteCfg.maintenance?"checked":""}> Maintenance mode (users cannot log in; admins can)</label><br><button id="ss">Save</button></div>`;
  $("ss").onclick=async()=>{const c={name:$("sn").value.trim()||"DailyTrack",logo:$("sl").value.trim(),maintenance:$("sm").checked};
    await setDoc(doc(db,"settings","site"),c,{merge:true});applySite(c);toast("Saved")};
}

// ================= v4: progress =================
let pv="day";window.setPv=k=>{pv=k;stats()};
function chartCard(){
  const td=todayStr(),B=[];
  if(pv==="day")for(let i=13;i>=0;i--){const d=addDays(td,-i);B.push([d.slice(8),d,d])}
  else if(pv==="week"){const ws=addDays(td,-((new Date().getDay()+6)%7));for(let i=7;i>=0;i--){const a=addDays(ws,-7*i);B.push([a.slice(5),a,addDays(a,6)])}}
  else{const[y,m]=td.split("-").map(Number);for(let i=5;i>=0;i--){const d=new Date(y,m-1-i,1),k=`${d.getFullYear()}-${pad(d.getMonth()+1)}`;B.push([d.toLocaleString("default",{month:"short"}),k+"-01",k+"-31"])}}
  const cols=B.map(([l,a,b])=>{const x=tasks.filter(t=>t.date>=a&&t.date<=b),d=x.filter(isDone).length,p=x.length?Math.round(d/x.length*100):0;
    return `<div class="col" title="${a}${a!==b?" → "+b:""}: ${d}/${x.length} done (${p}%)"><div class="colbar"><i style="height:${p}%"></i></div><span>${l}</span></div>`}).join("");
  return `<div class="card"><div class="calhead"><h3 style="margin:0">Completion trend</h3><span>${[["day","Daily"],["week","Weekly"],["month","Monthly"]].map(([k,l])=>`<button class="sm ${pv===k?"":"ghost"}" onclick="setPv('${k}')">${l}</button>`).join(" ")}</span></div><div class="chart" style="margin-top:12px">${cols}</div><p class="muted">Bar height = % of that period's tasks marked Done.</p></div>`;
}
async function aProgress(){
  const U=(await col("users")).map(u=>{const st=u.stats||{total:0,done:0,pending:0};return{...u,st,und:st.total-st.done-st.pending,rate:st.total?Math.round(st.done/st.total*100):0}}).sort((a,b)=>(a.st.total?a.rate:101)-(b.st.total?b.rate:101));
  const T=k=>U.reduce((a,u)=>a+u.st[k],0),all=T("total");
  $("view").innerHTML=`<div class="card"><div class="stats"><div><b>${all?Math.round(T("done")/all*100):0}%</b><div class="muted">Overall completion</div></div><div><b>${T("done")}</b><div class="muted">Done</div></div><div><b style="color:var(--pending)">${T("pending")}</b><div class="muted">Pending</div></div><div><b>${T("total")-T("done")-T("pending")}</b><div class="muted">Undone</div></div></div></div>
  <div class="card" style="overflow-x:auto"><table><tr><th>User</th><th>Done</th><th>Pending</th><th>Undone</th><th>Total</th><th style="min-width:110px">Completion</th><th>Updated</th></tr>
  ${U.map(u=>`<tr><td>${esc(u.name)}<br><span class="muted">${esc(u.email)}</span></td><td>${u.st.done}</td><td style="${u.st.pending?"color:var(--pending);font-weight:600":""}">${u.st.pending}</td><td>${u.und}</td><td>${u.st.total}</td>
  <td>${u.st.total?u.rate+"%":'<span class="muted">no tasks</span>'}<div class="bar"><i style="width:${u.rate}%"></i></div></td><td class="muted">${fmtT(u.statsAt)}</td></tr>`).join("")||'<tr><td colspan=7 class="muted">No users yet.</td></tr>'}</table>
  <p class="muted">Sorted lowest completion first. Figures are summary counts refreshed whenever the user has DailyTrack open; individual tasks stay private.</p></div>`;
}
