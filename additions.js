/**
 * additions.js
 * Load this AFTER app.js:  <script src="app.js"></script>
 *                          <script src="additions.js"></script>
 *
 * Features added (zero changes to app.js):
 *   1. Per-user password security — wrong password shows error, blocks login
 *   2. Income / Expense form separation
 *      – Income : title + amount + date + optional source + note (NO category)
 *      – Expense: title + amount + category + date + note
 *   3. Dashboard summary strip: Total Income / Expenses / Remaining Balance
 *   4. Transaction rows visually tagged income (green) vs expense (red)
 */

'use strict';

/* ══════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════ */

function _passKey(email) {
  return 'WW_pass_' + email.toLowerCase().replace(/[^a-z0-9]/g, '_');
}

/** Lightweight non-reversible hash (djb2 variant) */
function _hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h) ^ str.charCodeAt(i);
    h = h >>> 0;
  }
  return h.toString(36);
}

function _savePass(email, pass) {
  localStorage.setItem(_passKey(email), _hash(pass));
}
function _hasPass(email) {
  return !!localStorage.getItem(_passKey(email));
}
function _checkPass(email, pass) {
  return localStorage.getItem(_passKey(email)) === _hash(pass);
}

function _fmt(n) {
  return '$' + (Math.abs(parseFloat(n) || 0)).toLocaleString('en-US', {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  });
}

function _$ (id) { return document.getElementById(id); }


/* ══════════════════════════════════════════════════════
   BOOT — runs after DOM + app.js are both ready
══════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', function () {

  /* ── A. Secure the login button ────────────────────── */
  interceptLogin();

  /* ── B. Wire income / expense form toggle ──────────── */
  wireFormToggle();

  /* ── C. Override the form submit ───────────────────── */
  wireFormSubmit();

  /* ── D. Render summary strip immediately if logged in */
  setTimeout(function () {
    renderSummaryStrip();
    tagRecentRows();
  }, 300);

});


/* ══════════════════════════════════════════════════════
   1. PASSWORD SECURITY
══════════════════════════════════════════════════════ */

function interceptLogin() {
  var btn = _$('loginBtn');
  if (!btn) return;

  /* Remove existing listeners by cloning */
  var fresh = btn.cloneNode(true);
  btn.parentNode.replaceChild(fresh, btn);

  /* Also intercept Enter key on password field */
  var passEl = _$('lPass');
  if (passEl) {
    passEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') secureLogin();
    });
  }

  _$('loginBtn').addEventListener('click', secureLogin);
}

function secureLogin() {
  var nameRaw = (_$('lName')  && _$('lName').value  || '').trim();
  var email   = (_$('lEmail') && _$('lEmail').value || '').trim().toLowerCase();
  var pass    = (_$('lPass')  && _$('lPass').value  || '');

  /* Hide any previous wrong-pass message */
  hideWrongPass();

  /* Basic validation (mirrors app.js) */
  if (!nameRaw || nameRaw.length < 2) { return; /* app.js will show its own error */ }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { return; }
  if (!pass || pass.length < 4) { return; }

  /* Password logic */
  if (_hasPass(email)) {
    /* Returning user — check password */
    if (!_checkPass(email, pass)) {
      showWrongPass();
      return;            /* ← block login */
    }
  } else {
    /* New user — save password for future logins */
    _savePass(email, pass);
  }

  /* Password OK → let app.js doLogin handle the rest */
  if (typeof doLogin === 'function') {
    doLogin();
  }
}

function showWrongPass() {
  var el = _$('wrongPassMsg');
  if (el) el.classList.remove('hidden');

  /* Shake the password input */
  var wrap = _$('lPass') && _$('lPass').closest('.input-wrap');
  if (wrap) {
    wrap.classList.add('shake-field');
    setTimeout(function () { wrap.classList.remove('shake-field'); }, 700);
  }

  /* Focus + select the field */
  var pf = _$('lPass');
  if (pf) { pf.focus(); pf.select(); }

  /* Auto-hide after 5 s */
  setTimeout(hideWrongPass, 5000);
}

function hideWrongPass() {
  var el = _$('wrongPassMsg');
  if (el) el.classList.add('hidden');
}


/* ══════════════════════════════════════════════════════
   2. INCOME / EXPENSE FORM TOGGLE
══════════════════════════════════════════════════════ */

function wireFormToggle() {
  /* Run whenever a radio changes */
  document.querySelectorAll('input[name="txType"]').forEach(function (r) {
    r.addEventListener('change', function () {
      applyFormMode(r.value);
    });
  });

  /* Set initial state */
  var checked = document.querySelector('input[name="txType"]:checked');
  applyFormMode(checked ? checked.value : 'Expense');
}

function applyFormMode(type) {
  var fieldCat    = _$('fieldCategory');
  var fieldSrc    = _$('fieldSource');
  var banner      = _$('incomeInfoBanner');
  var submitLabel = _$('submitBtnLabel');

  if (type === 'Income') {
    if (fieldCat) fieldCat.classList.add('hidden');
    if (fieldSrc) fieldSrc.classList.remove('hidden');
    if (banner)   banner.classList.remove('hidden');
    if (submitLabel) submitLabel.textContent = 'Save Income';
  } else {
    if (fieldCat) fieldCat.classList.remove('hidden');
    if (fieldSrc) fieldSrc.classList.add('hidden');
    if (banner)   banner.classList.add('hidden');
    if (submitLabel) submitLabel.textContent = 'Save Expense';
  }
}


/* ══════════════════════════════════════════════════════
   3. FORM SUBMIT OVERRIDE
   Replaces app.js handleTxSubmit with our version
   that handles income (no category) separately
══════════════════════════════════════════════════════ */

function wireFormSubmit() {
  var form = _$('txForm');
  if (!form) return;

  /* Clone to strip app.js submit listener */
  var newForm = form.cloneNode(true);
  form.parentNode.replaceChild(newForm, form);

  /* Re-attach type toggle on the cloned form */
  newForm.querySelectorAll('input[name="txType"]').forEach(function (r) {
    r.addEventListener('change', function () { applyFormMode(r.value); });
  });

  /* Set today's date if empty */
  var txDate = _$('txDate');
  if (txDate && !txDate.value) {
    txDate.value = new Date().toISOString().split('T')[0];
  }

  /* Reset button */
  var resetBtn = _$('resetFormBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', resetFormFull);
  }

  /* New submit */
  newForm.addEventListener('submit', handleSubmitNew);
}

function handleSubmitNew(e) {
  e.preventDefault();
  e.stopImmediatePropagation();

  var title  = (_$('txTitle')  && _$('txTitle').value  || '').trim();
  var amount = parseFloat(_$('txAmount') && _$('txAmount').value);
  var type   = (document.querySelector('input[name="txType"]:checked') || {}).value || 'Expense';
  var date   = _$('txDate')  && _$('txDate').value  || '';
  var note   = (_$('txNote') && _$('txNote').value  || '').trim();
  var eid    = _$('editId')  && _$('editId').value  || '';

  /* Validation */
  if (!title)                { _toast('Enter a title.', 'err');         return; }
  if (isNaN(amount)||amount<=0) { _toast('Enter a valid amount.', 'err'); return; }
  if (!date)                 { _toast('Select a date.', 'err');         return; }

  /* Category: required only for Expense */
  var category = '';
  if (type === 'Expense') {
    category = _$('txCat') && _$('txCat').value || '';
    if (!category) { _toast('Select a category.', 'err'); return; }
  } else {
    /* Income: use source as category label (or default) */
    var src = (_$('txSource') && _$('txSource').value || '').trim();
    category = src || 'Income';
  }

  /* Make sure app.js state object exists */
  if (typeof S === 'undefined') {
    console.error('additions.js: app.js S object not found');
    return;
  }

  if (eid) {
    /* Edit existing */
    var idx = S.txs.findIndex(function (t) { return t.id === eid; });
    if (idx !== -1) {
      S.txs[idx] = Object.assign({}, S.txs[idx], {
        title: title, amount: amount, type: type,
        category: category, date: date, note: note
      });
      if (typeof saveTxs    === 'function') saveTxs();
      if (typeof refreshAll === 'function') refreshAll();
      resetFormFull();
      _showMsg('formSuccessMsg');
      _toast('Transaction updated!', 'ok');
    }
  } else {
    /* New transaction */
    var tx = {
      id:       (typeof uid === 'function') ? uid() : Date.now().toString(36) + Math.random().toString(36).slice(2,8),
      title:    title,
      amount:   amount,
      type:     type,
      category: category,
      date:     date,
      note:     note,
      created:  new Date().toISOString()
    };
    S.txs.unshift(tx);
    if (typeof saveTxs    === 'function') saveTxs();
    if (typeof refreshAll === 'function') refreshAll();
    resetFormFull();
    _showMsg('formSuccessMsg');
    _toast(type + ' saved!', 'ok');
  }

  /* Update strip */
  renderSummaryStrip();
  tagRecentRows();
}

function resetFormFull() {
  var form = _$('txForm');
  if (form) form.reset();

  var eid = _$('editId');
  if (eid) eid.value = '';

  var lbl = _$('submitBtnLabel');
  if (lbl) lbl.textContent = 'Save Transaction';

  var txDate = _$('txDate');
  if (txDate) txDate.value = new Date().toISOString().split('T')[0];

  /* Reset to Expense mode */
  var expRadio = document.querySelector('input[name="txType"][value="Expense"]');
  if (expRadio) { expRadio.checked = true; applyFormMode('Expense'); }
}


/* ══════════════════════════════════════════════════════
   4. SUMMARY STRIP  (Total Income / Expenses / Balance)
══════════════════════════════════════════════════════ */

function renderSummaryStrip() {
  if (typeof S === 'undefined') return;

  var inc = 0, exp = 0;
  S.txs.forEach(function (t) {
    var a = parseFloat(t.amount) || 0;
    if (t.type === 'Income')  inc += a;
    if (t.type === 'Expense') exp += a;
  });
  var bal = inc - exp;

  var incEl   = _$('stripIncomeVal');
  var expEl   = _$('stripExpenseVal');
  var balEl   = _$('stripBalanceVal');
  var balCard = _$('stripBalanceCard');
  var balSub  = _$('stripBalanceSub');

  if (incEl) incEl.textContent  = _fmt(inc);
  if (expEl) expEl.textContent  = _fmt(exp);
  if (balEl) balEl.textContent  = (bal < 0 ? '-' : '') + _fmt(bal);

  if (balCard) balCard.classList.toggle('bal-neg', bal < 0);
  if (balSub)  balSub.textContent = bal < 0
    ? '⚠ Spending exceeds income'
    : 'Income minus expenses';
}


/* ══════════════════════════════════════════════════════
   5. TAG RECENT TRANSACTION ROWS (income green / expense red)
══════════════════════════════════════════════════════ */

function tagRecentRows() {
  if (typeof S === 'undefined') return;
  setTimeout(function () {
    var rows   = document.querySelectorAll('#recentList .tx-row');
    var recent = S.txs.slice(0, rows.length);
    rows.forEach(function (row, i) {
      var tx = recent[i];
      if (!tx) return;
      row.classList.remove('tx-income', 'tx-expense');
      row.classList.add(tx.type === 'Income' ? 'tx-income' : 'tx-expense');
    });
  }, 80);
}


/* ══════════════════════════════════════════════════════
   6. PATCH refreshAll so strip + tags always stay fresh
══════════════════════════════════════════════════════ */

(function patchRefreshAll() {
  /* Wait for app.js to define refreshAll */
  var attempts = 0;
  var interval = setInterval(function () {
    if (typeof refreshAll === 'function') {
      clearInterval(interval);
      var _orig = refreshAll;
      window.refreshAll = function () {
        _orig();
        renderSummaryStrip();
        tagRecentRows();
      };
    }
    if (++attempts > 50) clearInterval(interval);
  }, 100);
})();


/* ══════════════════════════════════════════════════════
   MICRO HELPERS
══════════════════════════════════════════════════════ */

function _toast(msg, type) {
  if (typeof toast === 'function') { toast(msg, type); return; }
  var t = _$('toast');
  if (!t) return;
  var ico = { ok:'✓', err:'✗', inf:'●' };
  t.innerHTML = '<span>' + (ico[type]||'●') + '</span><span>' + msg + '</span>';
  t.className = 'toast ' + type;
  void t.offsetWidth;
  t.classList.add('show');
  setTimeout(function () { t.classList.remove('show'); }, 3000);
}

function _showMsg(id) {
  var el = _$(id);
  if (!el) return;
  el.classList.remove('hidden');
  setTimeout(function () { el.classList.add('hidden'); }, 3000);
}