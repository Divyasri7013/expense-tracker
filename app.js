/**
 * SMART EXPENSE TRACKER — app.js
 * Vanilla JS · Per-User LocalStorage · Chart.js
 */

'use strict';

/* ══ CONSTANTS & LOCAL STORAGE KEYS ══ */
const LS = {
  USER:  'SET_user_v3',
  THEME: 'SET_theme_v3',
};

function sanitizeEmail(email) { return email.toLowerCase().replace(/[^a-z0-9@.]/g, '_'); }
function getTxKey(email)     { return `SET_txs_v3_${sanitizeEmail(email)}`; }
function getBudgetKey(email) { return `SET_budget_v3_${sanitizeEmail(email)}`; }
function getNameKey(email)   { return `SET_name_v3_${sanitizeEmail(email)}`; }

const CAT_EMOJI = {
  Food:'🍔', Travel:'✈️', Shopping:'🛍️', Bills:'💡', Health:'🏥',
  Salary:'💼', Other:'📦', rent:'🏠', emi:'💳', groceries:'🛒', lifestyle:'✨',
};
const CAT_BG = {
  Food:'rgba(251,191,36,.14)', Travel:'rgba(96,165,250,.14)',
  Shopping:'rgba(192,132,252,.14)', Bills:'rgba(248,113,113,.14)',
  Health:'rgba(74,222,128,.14)', Salary:'rgba(52,211,153,.14)',
  Other:'rgba(156,163,175,.14)',
};
const CHART_COLORS = ['#F4B942','#F87171','#60A5FA','#4ADE80','#C084FC','#FB923C','#34D399','#A78BFA'];
const SECTION_LABELS = { home:'Dashboard', addExpense:'Add Transaction', analytics:'Analytics', reports:'Reports', settings:'Settings' };

/* ══ STATE ══ */
const S = {
  txs:        [],
  user:       lsGet(LS.USER, { email:'', name:'' }),
  budget:     0,
  theme:      lsGet(LS.THEME, 'dark'),
  pendingDel: null,
  charts:     { pie:null, bar:null },
};

/* ══ LOCAL STORAGE ══ */
function lsGet(k, def) {
  try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : def; }
  catch { return def; }
}
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

function loadUserData() {
  if (!S.user.email) return;
  S.txs    = lsGet(getTxKey(S.user.email), []);
  S.budget = parseFloat(lsGet(getBudgetKey(S.user.email), 0)) || 0;
}
function saveTxs()   { if (!S.user.email) return; lsSet(getTxKey(S.user.email), S.txs); }
function saveBudget(){ if (!S.user.email) return; lsSet(getBudgetKey(S.user.email), S.budget); }

/* ══ DOM HELPERS ══ */
const ge  = id => document.getElementById(id);
const qs  = s  => document.querySelector(s);
const html = str => { const d = document.createElement('div'); d.textContent = str; return d.innerHTML; };

/* ══ LANDING PAGE FUNCTIONS ══ */
function openLoginModal() {
  ge('loginModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const n = ge('lName'); if(n) n.focus(); }, 120);
}
function closeLoginModal() {
  ge('loginModal').classList.add('hidden');
  document.body.style.overflow = '';
}
function closeMobileMenu() {
  const m = ge('lpMobileMenu');
  if (m) m.classList.add('hidden');
}

/* ══ PARTICLES ══ */
(function initParticles() {
  const canvas = ge('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles = [];
  function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);
  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x=Math.random()*W; this.y=Math.random()*H;
      this.r=Math.random()*1.5+0.4; this.vx=(Math.random()-.5)*.25; this.vy=(Math.random()-.5)*.25;
      this.a=Math.random()*.35+.1;
      this.c=Math.random()>.5?`rgba(0,212,170,${this.a})`:`rgba(244,185,66,${this.a})`;
    }
    update() { this.x+=this.vx; this.y+=this.vy; if(this.x<0||this.x>W||this.y<0||this.y>H) this.reset(); }
    draw() { ctx.beginPath(); ctx.arc(this.x,this.y,this.r,0,Math.PI*2); ctx.fillStyle=this.c; ctx.fill(); }
  }
  for (let i=0;i<90;i++) particles.push(new Particle());
  function connectNearby() {
    for(let i=0;i<particles.length;i++) for(let j=i+1;j<particles.length;j++) {
      const dx=particles[i].x-particles[j].x,dy=particles[i].y-particles[j].y,d=Math.hypot(dx,dy);
      if(d<90) { ctx.beginPath(); ctx.strokeStyle=`rgba(0,212,170,${(1-d/90)*.1})`; ctx.lineWidth=.6; ctx.moveTo(particles[i].x,particles[i].y); ctx.lineTo(particles[j].x,particles[j].y); ctx.stroke(); }
    }
  }
  function loop() { ctx.clearRect(0,0,W,H); particles.forEach(p=>{p.update();p.draw();}); connectNearby(); requestAnimationFrame(loop); }
  loop();
})();

/* ══ PARALLAX ══ */
(function initParallax() {
  const orbs = document.querySelectorAll('.orb');
  let raf;
  document.addEventListener('mousemove', e => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const cx=window.innerWidth/2, cy=window.innerHeight/2;
      const dx=(e.clientX-cx)/cx, dy=(e.clientY-cy)/cy;
      orbs.forEach((o,i) => { const f=(i+1)*8; o.style.transform=`translate(${dx*f}px,${dy*f}px)`; });
    });
  });
})();

/* ══ INIT ══ */
document.addEventListener('DOMContentLoaded', () => {
  applyTheme(S.theme);
  setTodayDate();

  /* Landing page wiring */
  const navLoginBtn    = ge('navLoginBtn');
  const heroSignupBtn  = ge('heroSignupBtn');
  const heroSigninBtn  = ge('heroSigninBtn');
  const mobileLoginBtn = ge('mobileLoginBtn');
  const loginModalClose= ge('loginModalClose');
  const loginModalBg   = ge('loginModalBg');
  const lpHamburger    = ge('lpHamburger');
  const lpMobileMenu   = ge('lpMobileMenu');
  const lpMobFeatures  = ge('lpMobFeatures');
  const lpMobContact   = ge('lpMobContact');

  if (navLoginBtn)     navLoginBtn.addEventListener('click', openLoginModal);
  if (heroSignupBtn)   heroSignupBtn.addEventListener('click', openLoginModal);
  if (heroSigninBtn)   heroSigninBtn.addEventListener('click', openLoginModal);
  if (mobileLoginBtn)  mobileLoginBtn.addEventListener('click', () => { closeMobileMenu(); openLoginModal(); });
  if (loginModalClose) loginModalClose.addEventListener('click', closeLoginModal);
  if (loginModalBg)    loginModalBg.addEventListener('click', closeLoginModal);
  if (lpHamburger)     lpHamburger.addEventListener('click', () => lpMobileMenu.classList.toggle('hidden'));
  if (lpMobFeatures)   lpMobFeatures.addEventListener('click', closeMobileMenu);
  if (lpMobContact)    lpMobContact.addEventListener('click', closeMobileMenu);

  /* Smooth scroll for nav links */
  document.querySelectorAll('.lp-nav-link').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) { e.preventDefault(); target.scrollIntoView({ behavior:'smooth' }); }
    });
  });

  initLogin();
  initNavigation();
  initAddForm();
  initReports();
  initSettings();
  initModals();
  initWelcomePage();

  /* ESC closes login modal */
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLoginModal(); });

  /* Auto-login if session exists */
  if (S.user.email) {
    loadUserData();
    ge('landingPage').classList.add('hidden');
    enterDashboard(false, true);
  }
});

/* ══ THEME ══ */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  const tog = ge('darkToggle');
  if (tog) tog.checked = t === 'dark';
}

/* ══ LOGIN ══ */
function initLogin() {
  ge('loginBtn').addEventListener('click', doLogin);
  ge('lPass').addEventListener('keydown', e => e.key === 'Enter' && doLogin());
  ge('lEmail').addEventListener('keydown', e => e.key === 'Enter' && ge('lPass').focus());
  ge('lName').addEventListener('keydown', e => e.key === 'Enter' && ge('lEmail').focus());
  ge('togglePw').addEventListener('click', () => {
    const p = ge('lPass');
    p.type = p.type === 'password' ? 'text' : 'password';
  });
  ge('lEmail').addEventListener('blur', () => {
    const email = ge('lEmail').value.trim();
    if (email && isEmail(email)) {
      const savedName = lsGet(getNameKey(email), '');
      if (savedName && !ge('lName').value.trim()) ge('lName').value = savedName;
    }
  });
}

function doLogin() {
  const nameRaw = ge('lName').value.trim();
  const email   = ge('lEmail').value.trim();
  const pass    = ge('lPass').value;
  const errEl   = ge('loginErrMsg');
  const sucEl   = ge('loginSuccessMsg');
  errEl.classList.add('hidden'); sucEl.classList.add('hidden');

  if (!nameRaw || nameRaw.length < 2) { showLoginErr('Please enter your full name (2+ characters).'); return; }
  if (!email)                          { showLoginErr('Email is required.'); return; }
  if (!isEmail(email))                 { showLoginErr('Enter a valid email.'); return; }
  if (!pass)                           { showLoginErr('Password is required.'); return; }
  if (pass.length < 4)                 { showLoginErr('Password needs 4+ characters.'); return; }

  const name = capitalize(nameRaw);
  S.user = { email, name };
  lsSet(LS.USER, S.user);
  lsSet(getNameKey(email), name);
  loadUserData();

  sucEl.classList.remove('hidden');
  ge('loginBtn').disabled = true;
  setTimeout(() => {
    closeLoginModal();
    ge('landingPage').classList.add('hidden');
    ge('loginBtn').disabled = false;
    ge('loginSuccessMsg').classList.add('hidden');
    ge('loginErrMsg').classList.add('hidden');
    ge('lEmail').value=''; ge('lPass').value=''; ge('lName').value='';
    enterDashboard(true, false);
  }, 700);
}

function showLoginErr(m) {
  const e = ge('loginErrMsg');
  e.textContent = m; e.classList.remove('hidden');
}

/* ══ ENTER DASHBOARD ══ */
function enterDashboard(animated, skipWelcome) {
  setUserUI();
  if (skipWelcome) {
    ge('welcomePage').classList.add('hidden');
    ge('dashboard').classList.remove('hidden');
    navigateTo('home');
    refreshAll();
  } else {
    ge('dashboard').classList.add('hidden');
    showWelcomePage();
  }
}

function setUserUI() {
  const { name, email } = S.user;
  const init = (name || 'U').charAt(0).toUpperCase();
  ['sbAvatar','tnAvatar'].forEach(id => { const el=ge(id); if(el) el.textContent=init; });
  ge('sbName').textContent  = name  || 'User';
  ge('sbEmail').textContent = email || '';
}

/* ══ WELCOME PAGE ══ */
function initWelcomePage() {
  ge('goToDashboard').addEventListener('click', e => { e.preventDefault(); dismissWelcome(); });
  ge('skipWelcome').addEventListener('click',   e => { e.preventDefault(); dismissWelcome(); });
  const sw2 = ge('skipWelcome2');
  if (sw2) sw2.addEventListener('click', e => { e.preventDefault(); dismissWelcome(); });
}

function getDateStr(offsetDays=0) {
  const d=new Date(); d.setDate(d.getDate()+offsetDays);
  return d.toISOString().split('T')[0];
}
function fmtDateShort(isoStr) {
  try { const d=new Date(isoStr+'T12:00:00'); return d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}); }
  catch { return isoStr; }
}
function calcForDate(dateStr) {
  let inc=0,exp=0;
  S.txs.forEach(t => {
    if(t.date!==dateStr) return;
    const a=parseFloat(t.amount)||0;
    if(t.type==='Income')  inc+=a;
    if(t.type==='Expense') exp+=a;
  });
  return { inc, exp, hasData: S.txs.some(t=>t.date===dateStr) };
}
function calcMonthSavings() {
  const yymm=new Date().toISOString().substr(0,7);
  let inc=0,exp=0;
  S.txs.forEach(t => {
    if(!t.date||!t.date.startsWith(yymm)) return;
    const a=parseFloat(t.amount)||0;
    if(t.type==='Income')  inc+=a;
    if(t.type==='Expense') exp+=a;
  });
  return { savings:inc-exp, inc, exp };
}

function showWelcomePage() {
  const wp=ge('welcomePage');
  wp.classList.remove('hidden','wl-exit');
  wp.querySelectorAll('.wl-anim').forEach(el=>{ el.style.animation='none'; void el.offsetWidth; el.style.animation=''; });

  const hasAnyTx=S.txs.length>0;
  ge('wlGreeting').innerHTML=hasAnyTx
    ? `Welcome back, <span class="wl-name-highlight">${html(S.user.name||'there')}</span>!`
    : `Welcome, <span class="wl-name-highlight">${html(S.user.name||'there')}</span>!`;

  const todayStr=getDateStr(0), yesterdayStr=getDateStr(-1);
  ge('wlTodayDate').textContent=fmtDateShort(todayStr);
  ge('wlYestDate').textContent=fmtDateShort(yesterdayStr);

  const todayData=calcForDate(todayStr);
  if(todayData.hasData) {
    ge('wlTodayStats').classList.remove('hidden'); ge('wlTodayEmpty').classList.add('hidden');
    ge('wlTodayInc').textContent=fmt(todayData.inc); ge('wlTodayExp').textContent=fmt(todayData.exp);
  } else { ge('wlTodayStats').classList.add('hidden'); ge('wlTodayEmpty').classList.remove('hidden'); }

  const yestData=calcForDate(yesterdayStr);
  if(yestData.hasData) {
    ge('wlYestStats').classList.remove('hidden'); ge('wlYestEmpty').classList.add('hidden');
    ge('wlYestInc').textContent=fmt(yestData.inc); ge('wlYestExp').textContent=fmt(yestData.exp);
  } else { ge('wlYestStats').classList.add('hidden'); ge('wlYestEmpty').classList.remove('hidden'); }

  const arrowEl=ge('wlArrowCircle'), msgEl=ge('wlDiffMsg');
  arrowEl.className='wl-arrow-circle'; msgEl.className='wl-diff-msg';
  if(!todayData.hasData&&!yestData.hasData) { msgEl.textContent='No data yet'; }
  else if(!yestData.hasData) { msgEl.textContent='No data yesterday'; }
  else if(!todayData.hasData) { msgEl.textContent='No data today'; }
  else {
    const diff=todayData.exp-yestData.exp;
    if(diff>0) { arrowEl.classList.add('neg'); msgEl.classList.add('bad'); arrowEl.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`; msgEl.textContent=`+${fmt(diff)} more spent`; }
    else if(diff<0) { arrowEl.classList.add('pos'); msgEl.classList.add('good'); arrowEl.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`; msgEl.textContent=`${fmt(Math.abs(diff))} saved!`; }
    else { msgEl.textContent='Same as yesterday'; }
  }

  const {inc:tInc,exp:tExp,bal}=calcTotals();
  ge('wlBalance').textContent=fmt(bal); ge('wlExpenses').textContent=fmt(tExp);
  const {savings,inc:mInc}=calcMonthSavings();
  ge('wlSavingsRate').textContent=fmt(savings);
  const rate=mInc>0?Math.round(savings/mInc*100):0;
  ge('wlSavingsRatePct').textContent=`${rate}% of income saved`;
  ge('wlTagline').textContent=hasAnyTx
    ? "You have transactions on record. Here's how your spending looks today."
    : "Your personal finance journey starts here. Let's see where you stand.";
}

function dismissWelcome() {
  const wp=ge('welcomePage');
  wp.classList.add('wl-exit');
  setTimeout(() => {
    wp.classList.add('hidden'); wp.classList.remove('wl-exit');
    ge('dashboard').classList.remove('hidden');
    navigateTo('home'); refreshAll();
  }, 400);
}

/* ══ NAVIGATION ══ */
function initNavigation() {
  document.querySelectorAll('.nav-item[data-sec]').forEach(el => {
    el.addEventListener('click', e => { e.preventDefault(); navigateTo(el.dataset.sec); closeSidebar(); });
  });
  document.querySelectorAll('.ghost-btn[data-sec]').forEach(el => {
    el.addEventListener('click', e => { e.preventDefault(); navigateTo(el.dataset.sec); });
  });
  ge('logoutBtn').addEventListener('click', e => {
    e.preventDefault();
    if(!confirm('Sign out?')) return;
    S.user={email:'',name:''}; S.txs=[]; S.budget=0;
    lsSet(LS.USER,S.user);
    ge('dashboard').classList.add('hidden');
    ge('welcomePage').classList.add('hidden');
    ge('landingPage').classList.remove('hidden');
    ge('loginBtn').disabled=false;
    ge('loginSuccessMsg').classList.add('hidden');
    ge('loginErrMsg').classList.add('hidden');
    ge('lEmail').value=''; ge('lPass').value=''; ge('lName').value='';
  });
  ge('menuBtn').addEventListener('click', openSidebar);
  ge('sbClose').addEventListener('click', closeSidebar);
  ge('sbOverlay').addEventListener('click', closeSidebar);
}

function navigateTo(sec) {
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  document.querySelectorAll('.sec').forEach(s=>s.classList.remove('active'));
  const navEl=qs(`.nav-item[data-sec="${sec}"]`);
  const secEl=ge(`sec-${sec}`);
  if(navEl) navEl.classList.add('active');
  if(secEl) { secEl.classList.add('active'); secEl.style.animation='none'; void secEl.offsetWidth; secEl.style.animation=''; }
  ge('pageTitle').textContent=SECTION_LABELS[sec]||'Dashboard';
  if(sec==='analytics') { setTimeout(renderCharts,60); renderQuickStats(); }
  if(sec==='reports')   renderReports();
  if(sec==='home')      renderHome();
  if(sec==='settings')  { if(ge('budgetInput')&&S.budget>0) ge('budgetInput').value=S.budget; }
}

function openSidebar()  { ge('sidebar').classList.add('open'); ge('sbOverlay').classList.add('show'); }
function closeSidebar() { ge('sidebar').classList.remove('open'); ge('sbOverlay').classList.remove('show'); }

/* ══ CALCULATIONS ══ */
function calcTotals(list=S.txs) {
  let inc=0,exp=0;
  list.forEach(t=>{ const a=parseFloat(t.amount)||0; if(t.type==='Income')inc+=a; if(t.type==='Expense')exp+=a; });
  return { inc, exp, bal:inc-exp, sav:inc-exp };
}
function calcByCategory(list=S.txs) {
  const m={};
  list.filter(t=>t.type==='Expense').forEach(t=>{ const c=t.category||'Other'; m[c]=(m[c]||0)+(parseFloat(t.amount)||0); });
  return m;
}
function calcMonthly(list=S.txs) {
  const m={};
  list.forEach(t=>{ const mo=t.date?t.date.substr(0,7):'n/a'; if(!m[mo])m[mo]={inc:0,exp:0}; const a=parseFloat(t.amount)||0; if(t.type==='Income')m[mo].inc+=a; if(t.type==='Expense')m[mo].exp+=a; });
  return m;
}

/* ══ REFRESH ALL ══ */
function refreshAll() { renderHome(); renderCharts(); renderQuickStats(); renderReports(); renderBudgetProgress(); checkBudgetAlert(); }

/* ══ HOME ══ */
function renderHome() {
  const {inc,exp,bal,sav}=calcTotals();
  animCount(ge('cardIncome'),inc); animCount(ge('cardExpenses'),exp); animCount(ge('cardBalance'),bal); animCount(ge('cardSavings'),sav);
  ge('cardSavings').classList.toggle('neg',sav<0);
  renderRecent(); renderBudgetProgress(); checkBudgetAlert();
}
function renderRecent() {
  const c=ge('recentList'), r=S.txs.slice(0,3);
  if(!r.length) { c.innerHTML=`<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><p>No transactions yet</p></div>`; return; }
  c.innerHTML=r.map(t=>txRowHTML(t)).join('');
}
function txRowHTML(t) {
  const sign=t.type==='Income'?'+':'-';
  const cls=t.type==='Income'?'inc':'exp';
  const bg=CAT_BG[t.category]||'rgba(156,163,175,.14)';
  const emo=CAT_EMOJI[t.category]||'📦';
  return `<div class="tx-row"><div class="tx-emo" style="background:${bg}">${emo}</div><div class="tx-info"><div class="tx-title">${html(t.title)}</div><div class="tx-sub">${html(t.category)} · ${fmtDate(t.date)}</div></div><span class="tx-amt ${cls}">${sign}${fmt(t.amount)}</span></div>`;
}

/* ══ ANIMATED COUNTER ══ */
function animCount(el,target) {
  if(!el) return;
  const from=parseFloat(el.dataset.v||0)||0;
  el.dataset.v=target;
  const dur=600,start=performance.now();
  const run=now=>{ const p=Math.min((now-start)/dur,1),e=1-Math.pow(1-p,3); el.textContent=fmt(from+(target-from)*e); if(p<1)requestAnimationFrame(run); else el.textContent=fmt(target); };
  requestAnimationFrame(run);
}

/* ══ BUDGET ══ */
function renderBudgetProgress() {
  const {exp}=calcTotals();
  const pct=S.budget>0?Math.min(exp/S.budget*100,100):0;
  const fill=ge('bpFill');
  if(fill){fill.style.width=pct+'%';fill.classList.toggle('over',S.budget>0&&exp>S.budget);}
  const lbl=ge('bpLabel'); if(lbl)lbl.textContent=`${fmt(exp)} / ${S.budget>0?fmt(S.budget):'Not set'}`;
  const pEl=ge('bpPct'); if(pEl)pEl.textContent=S.budget>0?`${Math.round(exp/S.budget*100)}% used`:'0% used';
  const rEl=ge('bpLeft'); if(rEl)rEl.textContent=S.budget>0?`${fmt(Math.max(S.budget-exp,0))} remaining`:'—';
}
function checkBudgetAlert() {
  const {exp}=calcTotals();
  const over=S.budget>0&&exp>S.budget;
  ge('homeBudgetAlert').classList.toggle('hidden',!over);
  ge('budgetBadge').classList.toggle('hidden',!over);
  ge('balanceCard').classList.toggle('over-budget',over);
  if(over) ge('budgetAlertText').textContent=`You've spent ${fmt(exp)} of your ${fmt(S.budget)} budget — ${fmt(exp-S.budget)} over.`;
}

/* ══ ADD/EDIT FORM ══ */
function initAddForm() {
  ge('txForm').addEventListener('submit', handleTxSubmit);
  ge('resetFormBtn').addEventListener('click', resetTxForm);
}
function handleTxSubmit(e) {
  e.preventDefault();
  const title=ge('txTitle').value.trim();
  const amt=parseFloat(ge('txAmount').value);
  const type=qs('input[name="txType"]:checked')?.value||'Expense';
  const cat=ge('txCat').value;
  const date=ge('txDate').value;
  const note=ge('txNote').value.trim();
  const eid=ge('editId').value;
  if(!title){toast('Enter a title.','err');return;}
  if(isNaN(amt)||amt<=0){toast('Enter a valid amount.','err');return;}
  if(!cat){toast('Select a category.','err');return;}
  if(!date){toast('Select a date.','err');return;}
  if(eid) {
    const idx=S.txs.findIndex(t=>t.id===eid);
    if(idx!==-1){S.txs[idx]={...S.txs[idx],title,amount:amt,type,category:cat,date,note};saveTxs();refreshAll();resetTxForm();showMsg('formSuccessMsg');toast('Transaction updated!','ok');navigateTo('addExpense');}
  } else {
    S.txs.unshift({id:uid(),title,amount:amt,type,category:cat,date,note,created:new Date().toISOString()});
    fetch("http://localhost:5000/add-expense", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    title: title,
    amount: amt,
    type: type,
    category: cat,
    date: date,
    note: note
  })
});
    saveTxs();refreshAll();resetTxForm();showMsg('formSuccessMsg');toast(`${type} saved!`,'ok');
  }

}
function resetTxForm() {
  ge('txForm').reset(); ge('editId').value=''; ge('submitBtnLabel').textContent='Save Transaction';
  setTodayDate(); qs('input[name="txType"][value="Expense"]').checked=true;
}
function setTodayDate() { const d=ge('txDate'); if(d)d.value=new Date().toISOString().split('T')[0]; }
function showMsg(id) { const el=ge(id); if(!el)return; el.classList.remove('hidden'); setTimeout(()=>el.classList.add('hidden'),3000); }

/* ══ REPORTS ══ */
function initReports() {
  const si=ge('searchInput'), sd=ge('searchDropdown');
  si.addEventListener('input',()=>{
    const q=si.value.trim().toLowerCase();
    if(q.length<1){sd.classList.add('hidden');renderReports();return;}
    const matches=S.txs.filter(t=>t.title.toLowerCase().includes(q)).slice(0,6);
    if(matches.length){
      sd.innerHTML=matches.map(t=>`<div class="dropdown-item" data-title="${html(t.title)}"><span>${highlightMatch(html(t.title),q)}</span><span class="drop-sub">${t.category}·${fmtDate(t.date)}·${fmt(t.amount)}</span></div>`).join('');
      sd.classList.remove('hidden');
      sd.querySelectorAll('.dropdown-item').forEach(item=>item.addEventListener('mousedown',()=>{si.value=item.dataset.title;sd.classList.add('hidden');renderReports();}));
    } else {
      sd.innerHTML='<div class="dropdown-item" style="cursor:default;color:var(--text-m)">No matches</div>';
      sd.classList.remove('hidden');
    }
    renderReports();
  });
  si.addEventListener('blur',()=>setTimeout(()=>sd.classList.add('hidden'),150));
  ge('filterCat').addEventListener('change',renderReports);
  ge('filterType').addEventListener('change',renderReports);
  ge('filterDate').addEventListener('change',renderReports);
  ge('clearFilters').addEventListener('click',()=>{ si.value='';ge('filterCat').value='';ge('filterType').value='';ge('filterDate').value='';sd.classList.add('hidden');renderReports(); });
}
function highlightMatch(str,q) { return str.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})`, 'gi'), '<mark>$1</mark>'); }
function renderReports() {
  const q=ge('searchInput').value.trim().toLowerCase();
  const cat=ge('filterCat').value,type=ge('filterType').value,date=ge('filterDate').value;
  const tbody=ge('reportsTbody');
  let list=S.txs.filter(t=>{
    const ms=!q||t.title.toLowerCase().includes(q)||(t.note||'').toLowerCase().includes(q);
    const mc=!cat||t.category===cat,mt=!type||t.type===type,md=!date||t.date===date;
    return ms&&mc&&mt&&md;
  });
  ge('reportCount').textContent=`${list.length} transaction${list.length!==1?'s':''}`;
  const fi=list.filter(t=>t.type==='Income').reduce((s,t)=>s+parseFloat(t.amount||0),0);
  const fe=list.filter(t=>t.type==='Expense').reduce((s,t)=>s+parseFloat(t.amount||0),0);
  ge('filtIncome').textContent=fmt(fi); ge('filtExp').textContent=fmt(fe);
  if(!list.length){tbody.innerHTML='<tr><td colspan="6" class="empty-cell">No transactions match your filters.</td></tr>';return;}
  tbody.innerHTML=list.map(t=>`<tr><td><div style="display:flex;align-items:center;gap:8px"><span style="font-size:1.05rem">${CAT_EMOJI[t.category]||'📦'}</span><div><div style="font-weight:600;color:var(--text)">${html(t.title)}</div>${t.note?`<div style="font-size:.7rem;color:var(--text-m)">${html(t.note)}</div>`:''}</div></div></td><td><span class="cat-pill">${html(t.category)}</span></td><td style="white-space:nowrap;color:var(--text-m)">${fmtDate(t.date)}</td><td><span class="type-badge ${t.type==='Income'?'inc':'exp'}">${t.type}</span></td><td style="font-family:'Lora',serif;font-weight:600;color:${t.type==='Income'?'var(--inc)':'var(--exp)'}">${t.type==='Income'?'+':'-'}${fmt(t.amount)}</td><td><div class="act-group"><button class="btn-tbl edit" data-id="${t.id}">Edit</button><button class="btn-tbl del" data-id="${t.id}">Delete</button></div></td></tr>`).join('');
  tbody.querySelectorAll('.btn-tbl.edit').forEach(b=>b.addEventListener('click',()=>openEditModal(b.dataset.id)));
  tbody.querySelectorAll('.btn-tbl.del').forEach(b=>b.addEventListener('click',()=>openDelModal(b.dataset.id)));
}

/* ══ CHARTS ══ */
function renderCharts() { renderPie(); renderBar(); }
function chartTheme() {
  const dark=document.documentElement.getAttribute('data-theme')==='dark';
  return { grid:dark?'rgba(255,255,255,.07)':'rgba(0,0,0,.06)', tick:dark?'#909BBC':'#3D4A6B' };
}
function renderPie() {
  const cvs=ge('pieChart'); if(!cvs)return;
  const cat=calcByCategory(),labels=Object.keys(cat),vals=Object.values(cat);
  const leg=ge('pieLegend'),{tick}=chartTheme();
  if(S.charts.pie){S.charts.pie.destroy();S.charts.pie=null;}
  if(!labels.length){cvs.style.display='none';leg.innerHTML=`<div style="color:var(--text-m);font-size:.82rem;text-align:center;padding:16px 0">No expense data yet</div>`;return;}
  cvs.style.display='';
  S.charts.pie=new Chart(cvs.getContext('2d'),{type:'doughnut',data:{labels,datasets:[{data:vals,backgroundColor:CHART_COLORS.map(c=>c+'CC'),borderColor:CHART_COLORS,borderWidth:2,hoverOffset:10}]},options:{responsive:true,maintainAspectRatio:false,cutout:'63%',plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>{const tot=vals.reduce((a,b)=>a+b,0);return ` ${ctx.label}: ${fmt(ctx.raw)} (${(ctx.raw/tot*100).toFixed(1)}%)`;}}}},animation:{animateRotate:true,duration:600}}});
  const tot=vals.reduce((a,b)=>a+b,0);
  leg.innerHTML=labels.map((l,i)=>`<div class="leg-item"><div class="leg-dot" style="background:${CHART_COLORS[i%CHART_COLORS.length]}"></div>${html(l)} ${(vals[i]/tot*100).toFixed(0)}%</div>`).join('');
}
function renderBar() {
  const cvs=ge('barChart'); if(!cvs)return;
  const mo=calcMonthly(),srt=Object.keys(mo).sort().slice(-6);
  const {grid,tick}=chartTheme();
  const incVals=srt.map(m=>mo[m].inc),expVals=srt.map(m=>mo[m].exp);
  const lbls=srt.map(m=>{if(!m||m==='n/a')return m;try{const d=new Date(m+'-02');return d.toLocaleString('default',{month:'short',year:'2-digit'});}catch{return m;}});
  if(S.charts.bar){S.charts.bar.destroy();S.charts.bar=null;}
  S.charts.bar=new Chart(cvs.getContext('2d'),{type:'bar',data:{labels:lbls.length?lbls:['No data'],datasets:[{label:'Income',data:incVals.length?incVals:[0],backgroundColor:'rgba(74,222,128,.7)',borderColor:'#4ADE80',borderWidth:2,borderRadius:8},{label:'Expenses',data:expVals.length?expVals:[0],backgroundColor:'rgba(248,113,113,.7)',borderColor:'#F87171',borderWidth:2,borderRadius:8}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:tick,font:{size:12},padding:16}},tooltip:{callbacks:{label:c=>` ${c.dataset.label}: ${fmt(c.raw)}`}}},scales:{x:{grid:{color:grid},ticks:{color:tick}},y:{grid:{color:grid},ticks:{color:tick,callback:v=>'$'+v.toLocaleString()},beginAtZero:true}},animation:{duration:500}}});
}
function renderQuickStats() {
  if(!ge('sec-analytics').classList.contains('active'))return;
  const {inc,exp}=calcTotals();
  const all=S.txs,cnt=all.length;
  const avg=cnt?all.reduce((s,t)=>s+parseFloat(t.amount||0),0)/cnt:0;
  const maxE=all.filter(t=>t.type==='Expense').reduce((m,t)=>Math.max(m,parseFloat(t.amount||0)),0);
  const rate=inc>0?(inc-exp)/inc*100:0;
  ge('qTotal').textContent=cnt; ge('qAvg').textContent=fmt(avg);
  ge('qMax').textContent=fmt(maxE); ge('qRate').textContent=rate.toFixed(1)+'%';
}

/* ══ MODALS ══ */
function initModals() {
  ge('closeEdit').addEventListener('click',closeEditModal);
  ge('cancelEdit').addEventListener('click',closeEditModal);
  ge('editModal').addEventListener('click',e=>{if(e.target===ge('editModal'))closeEditModal();});
  ge('editForm').addEventListener('submit',handleEditSubmit);
  ge('closeDelModal').addEventListener('click',closeDelModal);
  ge('cancelDel').addEventListener('click',closeDelModal);
  ge('delModal').addEventListener('click',e=>{if(e.target===ge('delModal'))closeDelModal();});
  ge('confirmDel').addEventListener('click',doDelete);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeEditModal();closeDelModal();}});
}
function openEditModal(id) {
  const t=S.txs.find(x=>x.id===id); if(!t)return;
  ge('mEditId').value=t.id; ge('mTitle').value=t.title; ge('mAmount').value=t.amount;
  ge('mType').value=t.type; ge('mCat').value=t.category; ge('mDate').value=t.date; ge('mNote').value=t.note||'';
  ge('editModal').classList.remove('hidden');
}
function closeEditModal(){ge('editModal').classList.add('hidden');}
function handleEditSubmit(e) {
  e.preventDefault();
  const id=ge('mEditId').value,ttl=ge('mTitle').value.trim(),amt=parseFloat(ge('mAmount').value);
  const typ=ge('mType').value,cat=ge('mCat').value,dt=ge('mDate').value,nte=ge('mNote').value.trim();
  if(!ttl||isNaN(amt)||amt<=0||!cat||!dt){toast('Fill all required fields.','err');return;}
  const idx=S.txs.findIndex(t=>t.id===id);
  if(idx!==-1){S.txs[idx]={...S.txs[idx],title:ttl,amount:amt,type:typ,category:cat,date:dt,note:nte};saveTxs();refreshAll();closeEditModal();toast('Updated!','ok');}
}
function openDelModal(id){S.pendingDel=id;ge('delModal').classList.remove('hidden');}
function closeDelModal(){S.pendingDel=null;ge('delModal').classList.add('hidden');}
function doDelete(){if(!S.pendingDel)return;S.txs=S.txs.filter(t=>t.id!==S.pendingDel);saveTxs();refreshAll();closeDelModal();toast('Deleted.','inf');}

/* ══ SETTINGS ══ */
function initSettings() {
  const tog=ge('darkToggle');
  if(tog){
    tog.checked=S.theme==='dark';
    tog.addEventListener('change',()=>{
      S.theme=tog.checked?'dark':'light'; applyTheme(S.theme); lsSet(LS.THEME,S.theme);
      if(ge('sec-analytics').classList.contains('active'))renderCharts();
    });
  }
  ge('saveBudgetBtn').addEventListener('click',()=>{
    const v=parseFloat(ge('budgetInput').value);
    if(isNaN(v)||v<0){toast('Enter a valid budget.','err');return;}
    S.budget=v; saveBudget(); renderBudgetProgress(); checkBudgetAlert(); showMsg('budgetSaved'); toast(`Budget set to ${fmt(S.budget)}`,'ok');
  });
  ge('exportBtn').addEventListener('click',exportCSV);
  ge('clearDataBtn').addEventListener('click',()=>{
    if(!confirm('Delete ALL transactions? This cannot be undone.'))return;
    S.txs=[]; saveTxs(); refreshAll(); toast('All data cleared.','inf');
  });
  renderBudgetProgress();
  if(ge('budgetInput')&&S.budget>0)ge('budgetInput').value=S.budget;
}
function exportCSV() {
  if(!S.txs.length){toast('No data to export.','err');return;}
  const head=['Title','Amount','Type','Category','Date','Note'];
  const rows=S.txs.map(t=>[`"${(t.title||'').replace(/"/g,'""')}"`,t.amount,t.type,t.category,t.date,`"${(t.note||'').replace(/"/g,'""')}"`].join(','));
  const csv=[head.join(','),...rows].join('\n');
  const blob=new Blob([csv],{type:'text/csv'});
  const url=URL.createObjectURL(blob);
  const a=Object.assign(document.createElement('a'),{href:url,download:`smarttrack-${todayStr()}.csv`});
  a.click(); URL.revokeObjectURL(url); toast('CSV exported!','ok');
}

/* ══ TOAST ══ */
let _tTimer;
function toast(msg,type='ok') {
  const t=ge('toast'); clearTimeout(_tTimer);
  const ico={ok:'✓',err:'✗',inf:'●'};
  t.innerHTML=`<span style="font-size:1.1rem">${ico[type]||'●'}</span><span>${msg}</span>`;
  t.className=`toast ${type}`; void t.offsetWidth; t.classList.add('show');
  _tTimer=setTimeout(()=>t.classList.remove('show'),3000);
}

/* ══ HELPERS ══ */
function fmt(n)    { return '$'+(parseFloat(n)||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function fmtDate(s){ if(!s)return'—';try{const d=new Date(s+'T12:00:00');return d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}catch{return s;} }
function todayStr(){ return new Date().toISOString().split('T')[0]; }
function isEmail(e){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
function capitalize(s){ return s?s.charAt(0).toUpperCase()+s.slice(1):s; }
function uid()     { return Date.now().toString(36)+Math.random().toString(36).substr(2,8); }


