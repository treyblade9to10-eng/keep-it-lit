// First visit: a shelf of tapes, one per device. Hidden inside the real apps and on the Home Screen.
(function () {
  const REL = 'https://github.com/treyblade9to10-eng/keep-it-lit/releases/latest/download/', ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), inApp = /KeepItLitApp/.test(ua), home = navigator.standalone || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
  if ('serviceWorker' in navigator && !inApp && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => { if (home) r.active.postMessage('save'); }).catch(() => {});
  if (inApp || home) return;
  const me = ios ? 'iphone' : /Android/.test(ua) ? 'android' : /Mac/.test(ua) ? 'mac' : /Windows/.test(ua) ? 'windows' : '';
  const OS = [
    { id: 'windows', name: 'Windows', file: 'KeepItLit-Windows.zip', steps: ['Open the zip and choose <b>Extract all</b>.', 'Open the folder and double-click <b>Keep It Lit</b>.', 'Windows may say it doesn\'t know the app. Click <b>More info</b>, then <b>Run anyway</b>.'] },
    { id: 'mac', name: 'Mac', file: 'KeepItLit-Mac.zip', alt: ['KeepItLit-Mac-Intel.zip', 'Older Mac (Intel)'], steps: ['Open the zip and drag <b>Keep It Lit</b> into Applications.', 'Open it once. Your Mac will block it, so click <b>Done</b>.', 'Go to <b>System Settings</b>, <b>Privacy &amp; Security</b>, scroll down and click <b>Open Anyway</b>.'] },
    { id: 'iphone', name: 'iPhone', steps: ['Open this page in <b>Safari</b>.', 'Tap the <b>Share</b> button (the square with the arrow).', 'Tap <b>Add to Home Screen</b>, then <b>Add</b>.', 'Open it from your Home Screen. It plays full screen.'] },
    { id: 'android', name: 'Android', file: 'KeepItLit-Android.apk', steps: ['Open the file when it finishes downloading.', 'If your phone asks, allow installs from your browser.', 'Tap <b>Install</b>.'] }];
  OS.sort((a, b) => (b.id === me) - (a.id === me));
  const css = document.createElement('style'); css.textContent = `
  #ga{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.8);padding:14px;font-family:VT,monospace;color:#d9d6c8;touch-action:auto}
  #ga .sh{width:min(560px,100%);max-height:96vh;overflow:auto;animation:gain .35s steps(6)}
  #ga h2{font-weight:400;font-size:clamp(34px,8vw,54px);line-height:1;margin:0 0 4px;text-shadow:3px 0 rgba(255,40,40,.6),-3px 0 rgba(40,200,255,.55)} #ga p{font-size:22px;margin:0 0 16px;opacity:.8}
  #ga .tp{position:relative;display:flex;align-items:stretch;width:100%;height:68px;margin:0 0 7px;padding:9px 20px;border:0;box-sizing:border-box;cursor:pointer;color:#17140f;background:linear-gradient(180deg,#2b2b2e,#141416 14%,#0c0c0d 82%,#1d1d20);box-shadow:0 5px 12px #000;transition:transform .16s} #ga .tp::before,#ga .tp::after{content:"";width:9px;margin:4px 11px 4px 0;background:repeating-linear-gradient(180deg,#050505 0 3px,#2c2c30 3px 5px)} #ga .tp::after{margin:4px 0 4px 11px}
  #ga .tp:hover,#ga .tp:focus-visible{transform:translateX(9px);outline:0} #ga .tp:focus-visible .lb{box-shadow:0 0 0 3px #e0a63c}
  #ga .lb{flex:1;display:flex;align-items:center;gap:14px;padding:0 16px;background:linear-gradient(90deg,#8d2417 0 12px,transparent 12px),radial-gradient(ellipse at 80% 100%,rgba(90,55,18,.5),transparent 60%),#cbbf9f;padding-left:28px} #ga .nm{font:27px/1 Marker,cursive} #ga .sm{margin-left:auto;font-size:21px;color:#5a2018}
  #ga .br{font:inherit;font-size:24px;margin-top:9px;padding:11px 24px;background:#d9d6c8;color:#0a0a0a;border:0;cursor:pointer} #ga .bk{background:none;color:#d9d6c8;box-shadow:inset 0 0 0 2px #d9d6c8;margin-left:8px} #ga a.br{display:inline-block;text-decoration:none}
  #ga ol{font-size:23px;line-height:1.3;margin:12px 0 14px;padding-left:28px} #ga li{margin-bottom:9px} #ga li b{font-weight:400;color:#f0c566}
  #gb{position:fixed;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));z-index:9;font:21px VT,monospace;min-height:44px;color:#d9d6c8;background:rgba(0,0,0,.55);border:0;box-shadow:inset 0 0 0 1px rgba(217,214,200,.35);padding:7px 14px;cursor:pointer}
  @keyframes gain{0%{opacity:0;transform:translateX(-14px) skewX(5deg)}50%{opacity:.8;transform:translateX(9px) skewX(-3deg)}100%{opacity:1;transform:none}} @media (prefers-reduced-motion:reduce){#ga .sh{animation:none}}
  @media (max-height:480px){#ga .tp{height:46px;margin-bottom:5px;padding:5px 16px} #ga p{display:none} #ga h2{font-size:32px;margin-bottom:8px}}`; document.head.append(css);
  let el; const btn = document.createElement('button'); btn.id = 'gb'; btn.textContent = 'Get the app'; btn.onclick = list; document.body.append(btn);
  function close() { try { localStorage.kil_app = 1; } catch {} el && el.remove(); el = null; btn.style.display = ''; }
  function show(h) { if (!el) { el = document.createElement('div'); el.id = 'ga'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Get the app'); document.body.append(el); el.addEventListener('pointerdown', e => e.stopPropagation()); el.addEventListener('click', e => { const t = e.target.closest('[data-os]'); if (t) one(t.dataset.os); else if (e.target.closest('[data-x]')) close(); else if (e.target.closest('[data-b]')) list(); }); } btn.style.display = 'none'; el.innerHTML = `<div class="sh">${h}</div>`; }
  function list() { show(`<h2>TAKE THE TAPE HOME</h2><p>Pick your device.</p>${OS.map(o => `<button class="tp" data-os="${o.id}"><span class="lb"><span class="nm">${o.name}</span><span class="sm">${o.id === me ? 'This device' : ''}</span></span></button>`).join('')}<button class="br" data-x>Play in the browser</button>`); }
  function one(id) { const o = OS.find(q => q.id === id); show(`<h2>${o.name}</h2><ol>${o.steps.map(s => `<li>${s}</li>`).join('')}</ol>${o.file ? `<a class="br" href="${REL + o.file}">Download</a>` : ''}${o.alt ? `<a class="br bk" href="${REL + o.alt[0]}">${o.alt[1]}</a>` : ''}<button class="br bk" data-b>Back</button>`); }
  addEventListener('keydown', e => { if (el) { if (e.code === 'Escape') close(); e.stopImmediatePropagation(); } }, true);
  let seen = 0; try { seen = localStorage.kil_app; } catch {} if (!seen) list();
})();
