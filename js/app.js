// =============================================================
// 畫面與流程
// =============================================================
(function () {
  const app = document.getElementById('app');
  const C = CONFIG;
  const NAME = C.kidCharacter;
  Lang.observe(app);

  // ---------- 小工具 ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function md(text) {
    const lines = esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/\n/);
    let out = '', list = false;
    lines.forEach(l => {
      const m = l.match(/^\s*(?:[-•]|\d+\.)\s+(.*)/);
      if (m) { if (!list) { out += '<ul>'; list = true; } out += '<li>' + m[1] + '</li>'; }
      else { if (list) { out += '</ul>'; list = false; } if (l.trim()) out += '<p>' + l + '</p>'; }
    });
    if (list) out += '</ul>';
    return out;
  }
  function go(path) { location.hash = '#' + path; }
  function toast(t) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = Lang.conv(t);
    document.body.appendChild(d); setTimeout(() => d.remove(), 2800);
  }
  function timeStr(t) {
    const d = new Date(t);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function top(title, back, right) {
    return '<div class="top">' + (back ? '<button class="back" data-back="' + esc(back) + '" aria-label="返回">‹</button>' : '<span style="width:8px"></span>') +
      '<h1>' + esc(title) + '</h1><div class="right">' + (right || '') + '</div></div>';
  }
  function speakBtn(text, label) {
    if (!Voice.canSpeak) return '';
    return '<button class="speak" data-speak="' + esc(text) + '" aria-label="念出來"><span class="spk-ic">🔈</span>' + (label === '' ? '' : '<span>' + (label || '念給我聽') + '</span>') + '</button>';
  }
  // 轉轉：圓臉羅盤，想事情時頭上的指針會慢慢轉
  function buddy(size, thinking) {
    size = size || 44;
    return '<svg class="buddy-svg' + (thinking ? ' thinking' : '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 120 120" aria-hidden="true">' +
      '<g class="needle"><path d="M60 8 L66 26 L54 26 Z" fill="#E24B4A"/><rect x="56" y="22" width="8" height="6" rx="2" fill="#1D9E75"/></g>' +
      '<circle cx="60" cy="66" r="42" fill="#5DCAA5"/><circle cx="60" cy="66" r="34" fill="#fff"/>' +
      '<circle cx="60" cy="66" r="34" fill="none" stroke="#1D9E75" stroke-width="2" stroke-dasharray="2 7"/>' +
      '<circle cx="47" cy="62" r="4.5" fill="#2C2C2A"/><circle cx="73" cy="62" r="4.5" fill="#2C2C2A"/>' +
      '<circle cx="48.5" cy="60.5" r="1.5" fill="#fff"/><circle cx="74.5" cy="60.5" r="1.5" fill="#fff"/>' +
      '<ellipse cx="40" cy="73" rx="5" ry="3" fill="#F4C0D1"/><ellipse cx="80" cy="73" rx="5" ry="3" fill="#F4C0D1"/>' +
      '<path d="M53 74 Q60 81 67 74" fill="none" stroke="#2C2C2A" stroke-width="2.5" stroke-linecap="round"/></svg>';
  }
  // 大人版：心中一盞燈（綠色燈座），思考時光暈一明一暗
  function lamp(size, thinking, glow) {
    size = size || 44;
    const g = glow == null ? { r: 26, o: .5 } : glow;
    return '<svg class="lamp-svg' + (thinking ? ' thinking' : '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 120 120" aria-hidden="true">' +
      '<rect width="120" height="120" rx="28" fill="#E6F4EE"/><circle class="glow" cx="60" cy="52" r="' + g.r + '" fill="#FAC775" opacity="' + g.o + '"/>' +
      '<circle cx="60" cy="52" r="15" fill="#EF9F27"/><rect x="51" y="72" width="18" height="7" rx="3.5" fill="#0F6E56"/>' +
      '<rect x="53" y="82" width="14" height="6" rx="3" fill="#0F6E56"/></svg>';
  }
  // 跳出視窗
  function modal(title, text, buttons) {
    const d = document.createElement('div'); d.className = 'celebrate';
    d.innerHTML = '<div class="cel-box modal-box"><div class="modal-t">' + esc(title) + '</div><div class="modal-x">' + esc(text) + '</div>' +
      buttons.map((b, i) => '<button class="btn ' + (b.cls || 'ghost') + '" data-mi="' + i + '">' + esc(b.label) + '</button>').join('') + '</div>';
    document.body.appendChild(d); Lang.localize(d);
    d.onclick = e => { const b = e.target.closest('[data-mi]'); if (b) { d.remove(); const f = buttons[+b.dataset.mi].fn; if (f) f(); } else if (e.target === d) d.remove(); };
  }
  // 使用須知
  const TERMS = [
    ['僅供參考', '回答由 AI 自動產生，目的是陪你整理想法、從不同角度思考，不代表本網站的立場，也不是任何形式的專業意見。'],
    ['AI 可能出錯', 'AI 的回答可能不完整、不準確，或不適合你的實際情況，請自行判斷。'],
    ['決定由你負責', '所有決定和行動都由使用者自行判斷並承擔責任。對於因使用本網站內容而產生的任何直接或間接後果，本網站及開發者不負任何責任。'],
    ['不能取代專業協助', '涉及法律、醫療、心理健康、財務等重要問題，請諮詢合格的專業人士，例如律師、醫生、心理諮商師。'],
    ['緊急情況', '如果你或身邊的人有立即的危險，請立刻撥打 110；心裡很難受需要有人聽時，可以撥打心理援助熱線 12356。'],
    ['兒童使用', '小孩版應在家長同意和陪伴下使用。']
  ];
  // 大人版隱私說明（第一次聊天前跳出）
  const PRIVACY_HTML =
    '<p class="pv-lead">想說什麼都可以，不用整理、不用怕說錯。</p>' +
    '<div class="pv-h">🔒 我們這樣保護你：</div><ul class="pv-list">' +
    '<li>不用註冊，不問你的名字</li>' +
    '<li>對話只在這支手機上，除非你按「保留」，離開就刪除</li>' +
    '<li>保留的對話要輸入密碼才能打開</li>' +
    '<li>不會通知任何人</li></ul>' +
    '<div class="pv-h">誠實告訴你一件事：</div>' +
    '<p class="pv-x">為了回答你，你寫的話會交給 AI（DeepSeek）處理，對方可能會保存一段時間。所以建議用「我同事」「我朋友」代替真實名字，AI 一樣能好好陪你想。</p>';
  function privacyModal(force) {
    const d = document.createElement('div'); d.className = 'celebrate';
    d.innerHTML = '<div class="cel-box modal-box pv-box"><div class="pv-title">' + lamp(34) + '<span>說說心裡話，照照心底事</span></div>' + PRIVACY_HTML +
      '<button class="btn accent" id="pvOk">我知道了，開始聊</button>' +
      (force ? '' : '<label class="pv-check"><input type="checkbox" id="pvNo">下次不用再提醒</label>') +
      '<p class="pv-foot">AI 的回答僅供參考，決定由你自己判斷。<a href="#/about">使用須知</a></p></div>';
    document.body.appendChild(d); Lang.localize(d);
    const ab = d.querySelector('.pv-foot a'); if (ab) ab.onclick = () => d.remove();
    d.querySelector('#pvOk').onclick = () => {
      const cb = d.querySelector('#pvNo'); if (cb && cb.checked) Store.set('privacyAck', true);
      d.remove();
    };
  }
  // 離開保護：對話還沒保留時，離開前先問
  let guard = null;
  function render(html, opts) {
    guard = null;
    Voice.stop();
    opts = opts || {};
    const kid = opts.kid || null;
    Lang.setZone(opts.zone || (kid ? 'kid' : 'adult'), kid && kid.pinyin);
    document.body.classList.toggle('has-help', !!kid && !!opts.help);
    document.body.classList.toggle('zone-kid', (opts.zone || (kid ? 'kid' : 'adult')) === 'kid');
    app.innerHTML = html + (kid && opts.help ? '<div class="helpbar"><button data-go="/kid/' + kid.id + '/help">找爸爸媽媽幫忙</button></div>' : '');
    if (kid && !opts.noHelp && !opts.noPal) Pal.mount(kid);
    else if (!kid && !opts.noPal && isAdultPage()) Pal.mount(ADULT);
    else Pal.unmount();
    fullLight();
    window.scrollTo(0, 0);
  }
  const levelName = { urgent: '需要關心', concern: '一般煩惱', normal: '聊天' };
  const MOOD = {
    happy: ['😊', 'good'], proud: ['😄', 'good'], calm: ['😌', 'good'], surprised: ['😮', 'mid'],
    worried: ['😟', 'mid'], sad: ['😢', 'bad'], scared: ['😨', 'bad'], angry: ['😠', 'bad']
  };
  function feelingsHtml(list) {
    return '<div class="feelings">' + list.map(f => {
      const m = MOOD[f.mood] || MOOD.calm;
      return '<div class="feel ' + m[1] + '"><div class="face">' + m[0] + '</div><div class="who">' + esc(f.who) + '</div><div class="ft">' + esc(f.text) + '</div></div>';
    }).join('') + '</div>';
  }
  function parseFeel(arr) { return (arr || []).map(s => { const [who, mood, text] = s.split('|'); return { who, mood, text }; }); }
  // 右上角的星星：點一下進星星商店（顯示還可以用的星星）
  function starPill(kid) { return '<button class="stars" id="starCount" data-go="/kid/' + kid.id + '/shop" aria-label="星星商店">⭐ ' + Pal.wallet(kid.id) + '</button>'; }
  function giveStars(kid, n) {
    const r = Store.addStars(kid.id, n);
    const sc = document.getElementById('starCount');
    if (sc) {
      sc.textContent = '⭐ ' + Pal.wallet(kid.id); sc.classList.remove('pop'); void sc.offsetWidth; sc.classList.add('pop');
      const f = document.createElement('div'); f.className = 'star-fly'; f.textContent = '+' + n + ' ⭐';
      const b = sc.getBoundingClientRect(); f.style.left = (b.left + b.width / 2) + 'px'; f.style.top = (b.bottom + 4) + 'px';
      document.body.appendChild(f); setTimeout(() => f.remove(), 1300);
    }
    if (r.special) celebrate(r.special, '集滿 10 顆星，得到一張特別貼紙！');
  }
  function celebrate(sticker, text) {
    const d = document.createElement('div'); d.className = 'celebrate';
    d.innerHTML = '<div class="cel-box"><div class="cel-st pop">' + sticker + '</div><div>' + esc(text) + '</div><button class="btn" style="margin-top:14px">好耶！</button></div>';
    document.body.appendChild(d); Lang.localize(d);
    d.querySelector('button').onclick = () => d.remove();
  }
  // 夥伴開心：出現笑臉，解鎖配件時慶祝
  function palHappy(kid, msg) {
    const it = Pal.happy(kid, msg);
    if (it) setTimeout(() => celebrate(it.icon, '你的夥伴開心了 ' + it.need + ' 次，得到新配件：' + it.name + '！'), 1600);
  }
  // 孩子說的話存成紀錄，需要時通知家長
  function saveKidRecord(kid, record, text, r, extra) {
    if (r.silly && r.level !== 'urgent') return record;
    if (!record) record = { id: Store.uid(), type: 'kid-talk', kidId: kid.id, kidName: kid.name, time: Date.now(), level: 'normal', kidText: '' };
    record.kidText = (record.kidText ? record.kidText + '\n' : '') + text;
    const rank = { normal: 0, concern: 1, urgent: 2 };
    if ((rank[r.level] || 0) > (rank[record.level] || 0)) record.level = r.level;
    if (r.summary) record.summary = r.summary;
    if (r.parent_tip) record.parentTip = r.parent_tip;
    Object.assign(record, extra || {});
    Store.saveRecord(record);
    if (record.level === 'urgent' && !record.notified) Notify.urgent(record);
    else Notify.dailyIfDue();
    return record;
  }

  // 共用點擊處理
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-back],[data-go],[data-speak]');
    if (!b) return;
    const dest = b.dataset.back || b.dataset.go;
    if (dest && guard && guard.needs()) { e.preventDefault(); guard.show(dest); return; }
    if (b.dataset.back) go(b.dataset.back);
    else if (b.dataset.go) go(b.dataset.go);
    else if (b.dataset.speak) { e.stopPropagation(); Voice.speak(b.dataset.speak, b); }
  });

  // ---------- 首頁 ----------
  function home() {
    const mode = Store.settings().deviceMode;
    if (mode === 'kid') return kidPick();
    if (mode === 'adult') return adultHome();
    render(
      '<div class="screen"><div class="hero"><div class="logo-buddy">' + buddy(76) + '</div>' +
      '<h2>' + esc(C.appName) + '</h2><p>' + esc(C.appSubtitle) + '</p></div>' +
      '<button class="choice" data-go="/kid"><span class="ic">🧒</span><span><div class="t">我是小朋友</div><div class="d">和' + esc(NAME) + '一起想一想</div></span><span class="arrow">›</span></button>' +
      '<button class="choice" data-go="/adult"><span class="ic" style="background:#f1efe8">🧭</span><span><div class="t">我是大人</div><div class="d">把兩難的事想清楚</div></span><span class="arrow">›</span></button>' +
      '<div class="foot-note"><a href="#/parent" style="color:inherit">家長專區</a> · <a href="#/about" style="color:inherit">原則與使用須知</a><br><span class="ver">版本 ' + esc(C.version) + '</span></div></div>'
    );
  }

  const PRIVACY_ROWS = [
    ['不用註冊', '不問你的名字，也不需要帳號。'],
    ['離開就刪除', '大人的對話只在這支手機上，除非你按「保留」，離開就刪除。'],
    ['密碼保護', '保留的對話和孩子的紀錄，都要輸入家長密碼才能打開。'],
    ['不會通知任何人', '大人的對話不會傳送任何通知。'],
    ['孩子的紀錄', '孩子的對話會存在這支手機上，需要關心時會通知家長，讓家長能適時關心。'],
    ['誠實告訴你', '為了回答你，你寫的話會交給 AI（DeepSeek）處理，對方可能會保存一段時間。建議用「我同事」「我朋友」代替真實名字。']
  ];
  function rowsCard(items, foot) {
    return '<div class="terms">' + items.map((t, i) => '<div class="term"><span class="term-n">' + (i + 1) + '</span><div><b>' + esc(t[0]) + '</b>' + (t[1] ? '<div>' + esc(t[1]) + '</div>' : '') + '</div></div>').join('') +
      (foot ? '<p class="small muted" style="margin:10px 0 0">' + esc(foot) + '</p>' : '') + '</div>';
  }
  function about() {
    const terms = TERMS.map(t => t[0] === '緊急情況' ? ['緊急情況', '如果有立即的危險，請使用下方的求助電話。'] : t);
    render(top('原則與使用須知', '/') +
      '<div class="screen"><p class="muted small" style="margin:4px 0 0">這裡不替你下判斷，而是陪你想清楚。不管選哪一種回答方式，背後都是同一組良知底線。</p>' +
      '<div class="label">我們的原則</div>' + rowsCard(C.principles.map(p => [p, ''])) +
      '<div class="label">隱私</div>' + rowsCard(PRIVACY_ROWS) +
      '<div class="label">使用須知</div>' + rowsCard(terms, '使用本網站，即表示你已了解並同意以上說明。') +
      '<div class="label">求助電話</div><div class="terms">' + C.hotlines.map(h =>
        '<div class="term hl"><div><b>' + esc(h.name) + '</b><div>' + esc(h.note) + '</div></div><a class="hl-n" href="tel:' + h.number + '">' + h.number + '</a></div>').join('') + '</div>' +
      '<div class="foot-note">版本 ' + esc(C.version) + '</div></div>');
  }
  function hotlinesHtml() {
    return C.hotlines.map(h => '<div class="hotline"><span><b>' + esc(h.name) + '</b><br><span class="small">' + esc(h.note) + '</span></span><a href="tel:' + h.number + '">' + h.number + '</a></div>').join('');
  }

  // ---------- 小孩：選擇是誰 ----------
  function kidPick() {
    const kids = Store.kids();
    const kidMode = Store.settings().deviceMode === 'kid';
    render(top('', kidMode ? '' : '/') +
      '<div class="screen"><div class="center" style="margin:16px 0 8px">' + buddy(88) + '</div>' +
      '<p class="center" style="font-size:18px;margin:0 0 24px">嗨！我是' + esc(NAME) + '，<br>點一下你的名字吧！</p>' +
      '<div class="kid-grid">' + kids.map(k => {
        const pp = Pal.get(k.id);
        return '<div class="kid-card2" style="--kc:' + k.color + '">' +
          '<button class="kc-main" data-go="/kid/' + k.id + (pp ? '' : '/palset') + '">' +
          '<span class="kc-art' + (Pal.isAnimal(pp) ? ' is-cat' : '') + '">' + (pp ? Pal.svg(pp, 'blank') : '<span class="kc-empty">🐾</span>') + '</span>' +
          '<span class="kc-ground"></span><span class="kc-name">' + esc(k.name) + '</span></button>' +
          '<button class="kc-pal" data-go="/kid/' + k.id + '/palset">' + (pp ? '換夥伴' : '先選夥伴') + '</button></div>';
      }).join('') +
      '</div>' + '<div class="foot-note">' + (kidMode ? '<a href="#/parent" style="color:inherit">家長專區</a> · ' : '') + '<a href="#/about" style="color:inherit">原則與使用須知</a><br><span class="ver">版本 ' + esc(C.version) + '</span></div>' + '</div>', { zone: 'kid' });
  }

  function dailyScene(kid) {
    const list = SCENARIOS.kid, played = Store.played(kid.id);
    const fresh = list.filter(s => !played.includes(s.id));
    const pool = fresh.length ? fresh : list;
    const day = Math.floor((Date.now() + 8 * 3600e3) / 86400e3);
    let h = day; for (const c of kid.id) h = (h * 31 + c.charCodeAt(0)) % 100000;
    return pool[h % pool.length];
  }

  // ---------- 每天心情打卡 ----------
  const MOODS = [['happy', '😄', '開心'], ['calm', '😌', '平靜'], ['sad', '😢', '難過'], ['angry', '😠', '生氣'], ['scared', '😨', '害怕'], ['worried', '😟', '擔心']];
  const dayKey = t => { const d = new Date(t || Date.now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function todayMood(kidId) { return Store.records().find(r => r.type === 'kid-mood' && r.kidId === kidId && dayKey(r.time) === dayKey()); }
  function moodCheck(kid, force) {
    if (!force && (todayMood(kid.id) || sessionStorage.getItem('lz_moodskip_' + kid.id) === dayKey())) return;
    const d = document.createElement('div'); d.className = 'celebrate';
    d.innerHTML = '<div class="cel-box mood-box"><div class="buddy" style="justify-content:center">' + buddy(44) + '</div>' +
      '<div class="modal-t" style="margin:8px 0 12px">' + esc(kid.name) + '，你今天心情怎麼樣？</div>' +
      '<div class="mood-grid">' + MOODS.map(m => '<button class="mood-card" data-m="' + m[0] + '"><span class="mood-emo">' + m[1] + '</span>' + m[2] + '</button>').join('') + '</div>' +
      '<button class="link-btn" data-skip style="margin:12px auto 0">等一下再說</button></div>';
    document.body.appendChild(d); Lang.localize(d);
    d.querySelector('[data-skip]').onclick = () => { sessionStorage.setItem('lz_moodskip_' + kid.id, dayKey()); d.remove(); };
    d.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
      const m = MOODS.find(x => x[0] === b.dataset.m), label = m[1] + ' ' + m[2];
      const old = todayMood(kid.id);
      const rec = old || { id: Store.uid(), type: 'kid-mood', kidId: kid.id, kidName: kid.name, level: 'normal' };
      Object.assign(rec, { time: Date.now(), mood: m[0], moodLabel: label, summary: '今天的心情：' + label, notified: false, inSummary: false });
      Store.saveRecord(rec); Notify.dailyIfDue();
      const hard = ['sad', 'angry', 'scared', 'worried'].includes(m[0]);
      const box = d.querySelector('.cel-box');
      box.innerHTML = '<div class="mood-emo big pop">' + m[1] + '</div>' +
        '<div class="modal-x" style="margin:10px 0 14px">' + (hard ? '謝謝你告訴我。' + m[2] + '的時候，說出來會好一點喔。想跟我說說發生什麼事嗎？' : (m[0] === 'happy' ? '太好了！看到你開心，我也好開心！' : '平平靜靜的也很好喔！')) + '</div>' +
        (hard ? '<button class="btn accent" data-talk>好，說說看</button><button class="btn ghost" data-close>現在不想說</button>' : '<button class="btn" data-close>好！</button>');
      Lang.localize(box);
      const c = box.querySelector('[data-close]'); if (c) c.onclick = () => { d.remove(); kidHome(kid, true); };
      const t = box.querySelector('[data-talk]'); if (t) t.onclick = () => { d.remove(); go('/kid/' + kid.id + '/talk'); };
    });
  }

  // 家長專區：最近 7 天的心情
  function moodWeek(kidId) {
    const recs = Store.records().filter(r => r.type === 'kid-mood' && r.kidId === kidId);
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const t = Date.now() - i * 86400000, r = recs.find(x => dayKey(x.time) === dayKey(t)), dt = new Date(t);
      days.push('<div class="mw-d"><div class="mw-e">' + (r ? r.moodLabel.split(' ')[0] : '·') + '</div><div class="mw-l">' + (i === 0 ? '今天' : (dt.getMonth() + 1) + '/' + dt.getDate()) + '</div></div>');
    }
    return '<div class="mood-week"><div class="small muted">最近 7 天的心情</div><div class="mw-row">' + days.join('') + '</div></div>';
  }

  function kidHome(kid, noAsk) {
    const n = Store.stickers(kid.id).length;
    const tm = todayMood(kid.id);
    const pal = Pal.get(kid.id);
    render(top('', Store.settings().deviceMode === 'kid' ? '/' : '/kid', starPill(kid)) +
      '<div class="screen"><div class="buddy">' + buddy(48) + '<div style="padding-top:4px"><b>嗨，' + esc(kid.name) + '！</b><br>今天想做什麼呢？</div></div>' +
      '<button class="mood-today" id="moodToday">' + (tm ? '今天的心情：' + esc(tm.moodLabel) + ' <span class="muted small">點一下可以改</span>' : '🙂 選一下今天的心情') + '</button>' +
      '<button class="choice" data-go="/kid/' + kid.id + '/scenes"><span class="ic" style="background:#faeeda">🎲</span><span><div class="t">玩一玩</div><div class="d">選一張情境卡，看看你會怎麼做</div></span><span class="arrow">›</span></button>' +
      '<button class="choice" data-go="/kid/' + kid.id + '/talk"><span class="ic">💬</span><span><div class="t">說說我的煩惱</div><div class="d">' + esc(NAME) + '陪你一起想</div></span><span class="arrow">›</span></button>' +
      '<button class="choice" data-go="/kid/' + kid.id + '/create"><span class="ic" style="background:#edf1fb">🎨</span><span><div class="t">畫出心裡的樣子</div><div class="d">練習把想像描述得更清楚</div></span><span class="arrow">›</span></button>' +
      '<button class="choice" data-go="/kid/' + kid.id + '/stickers"><span class="ic" style="background:#fbeaf0">📒</span><span><div class="t">我的貼紙冊</div><div class="d">已經收集 ' + n + ' 張</div></span><span class="arrow">›</span></button>' +
      '<button class="choice" data-go="/kid/' + kid.id + '/pal"><span class="ic pal-ic">' + (pal ? Pal.svg(pal, 'blank') : '🐾') + '</span><span><div class="t">' + (pal ? '我的夥伴' : '選一個小夥伴') + '</div><div class="d">' + (pal ? Pal.moodInfo(pal).short : '火柴人或小貓，陪你走來走去') + '</div></span><span class="arrow">›</span></button>' +
      '</div>', { kid });
    document.getElementById('moodToday').onclick = () => moodCheck(kid, true);
    if (!noAsk) setTimeout(() => { if (location.hash.replace(/^#/, '') === '/kid/' + kid.id) moodCheck(kid); }, 500);
  }

  const promptDetailPatterns = {
    zh: [
      /紅|红|橙|黃|黄|綠|绿|藍|蓝|紫|粉|黑|白|灰|棕|金色|銀|银|彩色/,
      /大|小|高|矮|長|长|短|胖|瘦|巨大|迷你/,
      /長毛|长毛|短毛|卷毛|直毛|斑點|斑点|條紋|条纹|尾巴|翅膀|角|耳朵|毛茸茸/,
      /開心|开心|快樂|快乐|傷心|伤心|生氣|生气|害怕|可愛|可爱|溫柔|温柔|好奇|微笑|笑/,
      /跑|跳|飛|飞|坐|躺|看|追|玩|走|游泳|爬|唱歌|揮手|挥手/,
      /森林|海邊|海边|山上|公園|公园|房間|房间|天空|草地|花園|花园|城市|樹林|树林|沙灘|沙滩|海底|教室|街道|屋頂|屋顶|月球/,
      /晴|雨|下雪|雪|晚上|早上|傍晚|日出|日落|春天|冬天|夜晚|陽光|阳光|天氣|天气/,
      /風格|风格|卡通|水彩|漫畫|漫画|照片|寫實|写实|夢幻|梦幻|像素|黏土|粘土|剪紙|剪纸|油畫|油画/,
    ],
    en: [
      /\b(red|orange|yellow|green|blue|purple|pink|black|white|gray|grey|brown|gold|colorful)\b/i,
      /\b(big|small|tiny|huge|tall|short|long|wide|round|thin|fat)\b/i,
      /\b(fur|fluffy|hair|spotted|striped|feathers|wings|tail|ears|horns|scales)\b/i,
      /\b(happy|sad|angry|scared|curious|gentle|smiling|sleepy|brave)\b/i,
      /\b(running|run|jumping|jump|flying|fly|sitting|sit|playing|play|chasing|swimming|waving|walking)\b/i,
      /\b(forest|beach|mountain|park|room|sky|garden|city|woods|desert|ocean|lake|classroom|street|rooftop|space|moon|field|island|river|waterfall)\b/i,
      /\b(sunny|rainy|snowy|rain|snow|night|morning|evening|sunset|sunrise|spring|winter|summer|autumn|windy)\b/i,
      /\b(cartoon|watercolor|watercolour|comic|photo|realistic|dreamy|pixel|style|painting)\b/i
    ]
  };
  function promptUsesLanguage(text, language) {
    return language === 'en' ? /[a-z]/i.test(text) : /[\u3400-\u9fff]/.test(text);
  }
  function promptIsDetailed(text, language) {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const cjk = (text.match(/[\u3400-\u9fff]/g) || []).length;
    if (!promptUsesLanguage(text, language)) return false;
    const enoughWords = language === 'en' ? words.length >= 12 : cjk >= 12;
    const details = promptDetailPatterns[language].filter(pattern => pattern.test(text)).length;
    return enoughWords && details >= 3;
  }
  function promptWorkshop(kid) {
    render(top('畫出心裡的樣子', '/kid/' + kid.id) +
      '<div class="screen"><div class="story prompt-intro">先想一想，你想畫一張圖，還是設計一個專屬小夥伴？</div>' +
      '<button class="choice" data-prompt-kind="picture"><span class="ic" style="background:#edf1fb">🖼️</span><span><div class="t">畫一張圖</div><div class="d">可以是風景，也可以是你想到的畫面</div></span><span class="arrow">›</span></button>' +
      '<button class="choice" data-prompt-kind="pal"><span class="ic" style="background:#fbeaf0">🐾</span><span><div class="t">設計一個小夥伴</div><div class="d">可以生成一張小夥伴圖，暫時還不能讓它動起來</div></span><span class="arrow">›</span></button>' +
      '<div class="notice info">按下「生成圖片」後，描述才會送到 AI 服務。每次生成會用一次家庭圖片次數；暫時不能生成時，請找爸爸媽媽。</div></div>', { kid });
    app.querySelectorAll('[data-prompt-kind]').forEach(button => {
      button.onclick = () => go('/kid/' + kid.id + '/create/' + button.dataset.promptKind);
    });
  }
  function promptPractice(kid, kind, language, value) {
    const isPal = kind === 'pal';
    const placeholder = language === 'en' ? 'Write or dictate your idea in English...' : '用自己的話，描述你心裡想畫的樣子……';
    const inputHint = language === 'en' ? 'Use your keyboard’s English dictation if you want to speak.' : '可以用手機鍵盤的聽寫功能，不用按麥克風。';
    render(top('畫出心裡的樣子', '/kid/' + kid.id + '/create') +
      '<div class="screen prompt-screen"><div class="prompt-kind">' + (isPal ? '🐾 設計一個小夥伴' : '🖼️ 畫一張圖') + '</div>' +
      '<div class="prompt-lang"><button class="tab' + (language === 'zh' ? ' on' : '') + '" data-prompt-lang="zh">中文描述</button><button class="tab' + (language === 'en' ? ' on' : '') + '" data-prompt-lang="en">English</button></div>' +
      '<p class="muted">' + (language === 'en' ? 'Try to describe the picture in your mind as clearly as you can.' : '試著把你心裡的畫面說清楚。你可以慢慢想，不用急。') + '</p>' +
      '<textarea id="promptText" class="prompt-text" lang="' + (language === 'en' ? 'en' : 'zh') + '" aria-label="' + (language === 'en' ? 'Describe your picture or companion in English' : '描述你想畫的圖或小夥伴') + '" placeholder="' + placeholder + '">' + esc(value) + '</textarea>' +
      '<div class="hint">' + inputHint + '</div>' +
      '<button class="btn accent" id="promptCheck">' + (language === 'en' ? 'Check my description' : '檢查描述') + '</button>' +
      '<div id="promptFeedback" aria-live="polite"></div>' +
      '<div class="notice info prompt-free">' + (language === 'en'
        ? 'When you choose to generate, your description is sent to an AI service to draw the picture. Do not include your full name, address, or phone number. Each generation uses one family picture turn.'
        : '按下生成後，你寫的描述會傳給 AI 服務來畫圖。請不要寫全名、住址或電話。每生成一次會用一次家庭圖片次數。') + '</div></div>', { kid });
    app.querySelectorAll('[data-prompt-lang]').forEach(button => {
      button.onclick = () => promptPractice(kid, kind, button.dataset.promptLang, document.getElementById('promptText').value);
    });
    document.getElementById('promptCheck').onclick = () => {
      const text = document.getElementById('promptText').value.trim();
      const feedback = document.getElementById('promptFeedback');
      if (!promptUsesLanguage(text, language)) {
        feedback.innerHTML = '<div class="notice prompt-nudge">' + (language === 'en'
          ? 'Please describe your idea in English in this mode.'
          : '請用中文描述你的想法。') + '</div>';
        return;
      }
      if (!promptIsDetailed(text, language)) {
        feedback.innerHTML = '<div class="notice prompt-nudge">' + (language === 'en'
          ? 'I still need a clearer picture of what you imagine. Try describing it with more detail, then check again.'
          : '我還不太看得見你心裡的畫面。試著把想要的樣子描述得更細、更具體，再看看吧。') + '</div>';
        return;
      }
      feedback.innerHTML = '<div class="prompt-preview"><div class="prompt-preview-title">' + (language === 'en' ? 'Your picture idea' : '你想畫的樣子') + '</div><div class="prompt-preview-art" aria-hidden="true">' + (isPal ? '🐾' : '🖼️') + '</div><blockquote>' + esc(text) + '</blockquote><button class="btn accent" id="generateImage">' + (language === 'en' ? 'Generate picture' : '生成圖片') + '</button><div class="small muted">' + (language === 'en' ? 'The picture will use a childlike crayon-drawing style.' : '圖片會固定使用可愛的兒童蠟筆手繪風格。') + '</div></div>';
      document.getElementById('generateImage').onclick = async event => {
        const button = event.currentTarget;
        const settings = Store.settings();
        button.disabled = true;
        feedback.innerHTML = '<div class="notice info" role="status">' + (language === 'en' ? 'Turning your idea into a picture…' : '轉轉正在幫你畫，請等一下……') + '</div>';
        try {
          if (!settings.imageEndpoint || !settings.imageToken) throw new Error('not_configured');
          const endpoint = new URL(settings.imageEndpoint);
          if (endpoint.protocol !== 'https:' && !(endpoint.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(endpoint.hostname))) throw new Error('invalid_endpoint');
          const response = await fetch(endpoint.href, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + settings.imageToken },
            body: JSON.stringify({ prompt: text, language, kind: isPal ? 'pal' : 'picture' })
          });
          if (!response.ok) throw new Error(response.status === 429 ? 'limit_reached' : 'unavailable');
          const result = await response.json();
          const imageUrl = new URL(result.imageUrl);
          if (imageUrl.protocol !== 'https:') throw new Error('invalid_image');
          feedback.innerHTML = '<div class="prompt-preview"><div class="prompt-preview-title">' + (language === 'en' ? 'Your crayon picture' : '你的蠟筆畫') + '</div><img class="prompt-generated-image" id="generatedImage" referrerpolicy="no-referrer" alt="' + (language === 'en' ? 'Your generated crayon-style picture' : '根據你的描述生成的蠟筆風格圖片') + '"><div class="small muted">' + (language === 'en' ? 'Press and hold the picture to save it.' : '可以長按圖片，把它存到手機裡。') + '</div></div>';
          document.getElementById('generatedImage').src = imageUrl.href;
        } catch (error) {
          feedback.innerHTML = '<div class="notice prompt-nudge">' + (language === 'en'
            ? 'Picture making is temporarily unavailable. Please ask your parent for help.'
            : '暫時不能生成，請找爸爸媽媽幫忙。') + '</div>';
          if (settings.imageEndpoint && settings.imageToken) {
            const today = new Date().toDateString();
            const noticeKey = 'imageGenerationNotice_' + kid.id;
            if (Store.get(noticeKey, '') !== today) {
              const parentMessage = error && error.message === 'limit_reached'
                ? '網站設定的生圖次數上限已到，圖片功能已停止；若要繼續，請先檢查預算。'
                : '生圖服務目前無法使用，請檢查後端與百煉額度。';
              const sent = await Notify.post('**【畫圖功能通知】**\\n> ' + kid.name + '：' + parentMessage + ' 通知沒有附上孩子寫的描述內容。');
              if (sent) Store.set(noticeKey, today);
            }
          }
        }
      };
    };
  }

  // 選夥伴（在選名字的首頁進來）：火柴人或小貓、顏色
  function palSet(kid, fromPal) {
    const old = Pal.get(kid.id);
    let p = old ? JSON.parse(JSON.stringify(old)) : { type: 'stick', color: 'blue', happy: 0, wear: {} };
    let savedNote = false;
    function draw() {
      const back = fromPal ? '/kid/' + kid.id + '/pal' : '/kid';
      const swatches = p.type === 'stick'
        ? Pal.STICK_COLORS.map(c => '<button class="sw' + (p.color === c[0] ? ' on' : '') + '" data-c="' + c[0] + '" style="background:' + c[2] + '" aria-label="' + c[1] + '"></button>').join('')
        : Pal.COLORS[p.type].map(c => '<button class="sw-cat' + (p.color === c[0] ? ' on' : '') + '" data-c="' + c[0] + '"><span class="sw-mini">' + Pal.svg({ type: p.type, color: c[0] }, 'blank') + '</span>' + c[1] + '</button>').join('');
      render(top(kid.name + '的夥伴', back, '') +
        '<div class="screen"><div class="pal-preview ' + (Pal.isAnimal(p) ? 'is-cat' : '') + '">' + Pal.svg(p, 'blank') + '</div>' +
        '<p class="center muted small" style="margin:4px 0 0">選一個陪你的小夥伴吧！</p>' +
        '<div class="label">夥伴</div><div class="seg seg4" id="ptype">' + Pal.TYPES.map(t => '<button data-t="' + t[0] + '" class="' + (p.type === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>' +
        '<div class="label">顏色</div><div class="swatches">' + swatches + '</div>' +
        '<button class="btn accent" id="palDone" style="margin-top:20px">就是它了！</button>' +
        (savedNote ? '<div class="saved-note">✓ 選好了！想再換也可以繼續改。</div><button class="btn" data-go="' + (fromPal ? back : '/kid/' + kid.id) + '" style="margin-top:10px">' + (fromPal ? '回到我的夥伴' : '進去玩囉 ›') + '</button>' : '') + '</div>', { zone: 'kid' });
      app.querySelectorAll('#ptype [data-t]').forEach(b => b.onclick = () => {
        if (p.type === b.dataset.t) return;
        p.type = b.dataset.t; p.color = Pal.DEFAULT_COLOR[p.type]; savedNote = false; draw();
      });
      app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { p.color = b.dataset.c; savedNote = false; draw(); });
      document.getElementById('palDone').onclick = () => { const cur = Pal.get(kid.id); if (cur) { cur.type = p.type; cur.color = p.color; p = cur; } Pal.save(kid.id, Pal.fixWear(p)); savedNote = true; draw(); window.scrollTo(0, document.body.scrollHeight); };
    }
    draw();
  }

  // 我的夥伴：看心情、喝水、換裝備
  function palPage(kid) {
    let p = Pal.get(kid.id);
    function draw(anim) {
      p = Pal.get(kid.id);
      const n = p.happy || 0, mi = Pal.moodInfo(p), w = p.wear || {};
      const drank = Pal.drankToday(p);
      const worn = Pal.ALL.filter(it => w[it.slot] === it.id && Pal.fits(it, p));
      const itemBtn = (it, got, sub) => {
        const on = w[it.slot] === it.id;
        return '<button class="item' + (got ? '' : ' locked') + (on ? ' on' : '') + '" data-it="' + it.id + '"' + (got ? '' : ' disabled') + '><span class="item-ic">' + (got ? it.icon : '🔒') + '</span><span>' + it.name + '</span><span class="item-d">' + (got ? (on ? '穿戴中' : '點一下穿上') : sub) + '</span></button>';
      };
      render(top('我的夥伴', '/kid/' + kid.id, starPill(kid)) +
        '<div class="screen"><div class="pal-stage"><div class="pal-say">' + esc(mi.say) + '</div>' +
        '<div class="pal-preview ' + (Pal.isAnimal(p) ? 'is-cat' : '') + (anim ? ' ' + anim : '') + '">' + Pal.svg(p, mi.face) + '</div></div>' +
        '<div class="mood-row"><span class="mood-tag">' + mi.icon + ' ' + mi.name + '</span><span class="mood-dots">' + [0, 1, 2].map(i => '<i class="' + (i <= mi.level ? 'on' : '') + '"></i>').join('') + '</span></div>' +
        '<button class="btn water" id="water"' + (drank ? ' disabled' : '') + '>' + (drank ? '💧 今天喝過水了，明天再來' : '💧 給它喝一口水') + '</button>' +
        '<p class="small muted center" style="margin:8px 0 0">玩完情境卡、跟轉轉說完煩惱，夥伴也會變開心喔！</p>' +
        '<div class="label">現在的裝備</div><div class="worn">' + (worn.length ? worn.map(it => '<span class="worn-tag">' + it.icon + ' ' + it.name + '</span>').join('') : '<span class="small muted">還沒有穿戴，從下面選一件吧</span>') + '</div>' +
        '<button class="shop-entry" data-go="/kid/' + kid.id + '/shop"><span class="se-ic">🛍️</span><span><b>星星商店</b><br><span class="small muted">你有 ' + Pal.wallet(kid.id) + ' 顆星可以用</span></span><span class="arrow">›</span></button>' +
        '<div class="label">免費裝備</div><div class="items">' + Pal.freeFor(p).map(it => itemBtn(it, true)).join('') + '</div>' +
        ((p.owned || []).length ? '<div class="label">我買的裝備</div><div class="items">' + Pal.SHOP.filter(it => p.owned.includes(it.id)).map(it => itemBtn(it, true)).join('') + '</div>' : '') +
        '<div class="label">解鎖裝備（讓夥伴開心就能解鎖）</div><div class="items">' + Pal.ITEMS.map(it => itemBtn(it, n >= it.need, '再開心 ' + (it.need - n) + ' 次')).join('') + '</div>' +
        '<button class="btn" data-go="/kid/' + kid.id + '/palset?from=pal" style="margin-top:16px">換夥伴或顏色</button>' +
        '<button class="btn accent" id="palDone" style="margin-top:10px">好了</button></div>', { kid, noPal: true });
      app.querySelectorAll('[data-it]').forEach(b => b.onclick = () => {
        const it = Pal.ALL.find(x => x.id === b.dataset.it); p.wear = p.wear || {};
        p.wear[it.slot] = p.wear[it.slot] === it.id ? '' : it.id; Pal.save(kid.id, p); draw();
      });
      const wb = document.getElementById('water');
      if (wb && !drank) wb.onclick = () => { Pal.drink(kid.id); draw('drink'); };
      document.getElementById('palDone').onclick = () => go('/kid/' + kid.id);
    }
    draw();
  }

  // ---------- 星星商店（我的夥伴頁和右上角星星都能進來） ----------
  function shopPage(kid) {
    const p = Pal.get(kid.id);
    if (!p) return go('/kid/' + kid.id + '/palset');
    function draw(anim) {
      const q = Pal.get(kid.id), w = q.wear || {}, have = Pal.wallet(kid.id);
      render(top('星星商店', '/kid/' + kid.id + '/pal', starPill(kid)) +
        '<div class="screen"><div class="shop-head"><div class="pal-preview ' + (Pal.isAnimal(q) ? 'is-cat' : '') + (anim ? ' ' + anim : '') + '">' + Pal.svg(q, 'happy') + '</div>' +
        '<div><div class="shop-wallet">⭐ ' + have + '</div><div class="small muted">可以用的星星</div></div></div>' +
        '<p class="small muted">用星星幫你的夥伴買新裝備！買東西不會影響特別貼紙喔。 <a data-go="/kid/' + kid.id + '/rules" class="lk">📖 規則</a></p>' +
        '<div class="items">' + Pal.SHOP.map(it => {
          const own = (q.owned || []).includes(it.id), on = w[it.slot] === it.id, can = have >= it.price;
          if (own) return '<button class="item' + (on ? ' on' : '') + '" data-wear="' + it.id + '"><span class="item-ic">' + it.icon + '</span><span>' + it.name + '</span><span class="item-d">' + (on ? '穿戴中' : '已經有了 · 點一下穿上') + '</span></button>';
          return '<button class="item shop' + (can ? '' : ' locked') + '" data-buy="' + it.id + '"' + (can ? '' : ' disabled') + '><span class="item-ic">' + it.icon + '</span><span>' + it.name + '</span><span class="item-d">⭐ ' + it.price + (can ? ' 買' : ' · 還差 ' + (it.price - have)) + '</span></button>';
        }).join('') + '</div>' +
        '<button class="btn" data-go="/kid/' + kid.id + '/pal" style="margin-top:16px">回到我的夥伴</button></div>', { kid, noPal: true });
      app.querySelectorAll('[data-wear]').forEach(b => b.onclick = () => {
        const it = Pal.SHOP.find(x => x.id === b.dataset.wear), r = Pal.get(kid.id); r.wear = r.wear || {};
        r.wear[it.slot] = r.wear[it.slot] === it.id ? '' : it.id; Pal.save(kid.id, r); draw();
      });
      app.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
        const it = Pal.SHOP.find(x => x.id === b.dataset.buy);
        const have = Pal.wallet(kid.id);
        modal('要買' + it.name + '嗎？', '你現在有 ' + have + ' 顆星。\n' + have + ' − ' + it.price + ' = ' + (have - it.price) + '\n買了以後會剩下 ' + (have - it.price) + ' 顆星。\n確定要買「' + it.name + '」嗎？', [
          { label: '確定購買', cls: 'accent', fn: () => { if (Pal.buy(kid.id, it.id)) { draw('drink'); celebrate(it.icon, '你的夥伴有新裝備了：' + it.name + '！'); } } },
          { label: '再想想' }]);
      });
    }
    draw();
  }

  // ---------- 說明卡：星星和貼紙怎麼拿（小孩看得懂的版本） ----------
  const KID_RULES = [
    ['⭐', '怎麼拿星星？', '玩情境卡，每一關得到 1 顆星。跟轉轉聊天，每次最多得到 2 顆星。'],
    ['📒', '一般貼紙', '第一次玩完一張情境卡，得到 1 張貼紙。挑戰版也算一張！重玩只有星星，沒有貼紙。'],
    ['🏆', '特別貼紙', '每拿到 10 顆星，就送你 1 張大大的特別貼紙！'],
    ['🛍️', '星星商店', '星星可以幫夥伴買新裝備。買了以後星星會變少，可是特別貼紙不會少拿喔！'],
    ['💧', '讓夥伴開心', '給夥伴喝水、玩情境卡、跟轉轉說話，夥伴都會變開心。開心很多次，可以解鎖新裝備！']
  ];
  function kidRules(kid) {
    const all = KID_RULES.map(r => r[1] + '。' + r[2]).join('');
    render(top('星星和貼紙怎麼拿', '/kid/' + kid.id + '/stickers', starPill(kid)) +
      '<div class="screen"><div class="center" style="margin:-4px 0 12px">' + speakBtn(all, '全部念給我聽') + '</div>' +
      KID_RULES.map(r => '<div class="rule-card"><div class="rule-ic">' + r[0] + '</div><div><div class="rule-t">' + r[1] + '</div><div class="rule-d">' + r[2] + '</div></div></div>').join('') +
      '<button class="btn" data-go="/kid/' + kid.id + '/stickers" style="margin-top:14px">看我的貼紙冊</button>' +
      '<button class="btn ghost" data-go="/kid/' + kid.id + '/shop" style="margin-top:10px">去星星商店</button></div>', { kid });
  }

  function stickerBook(kid) {
    const have = Store.stickers(kid.id);
    const slots = (list, kind) => list.map(s => {
      const got = have.some(h => h.s === s && h.kind === kind);
      return '<div class="slot' + (got ? ' got' : '') + (kind === 'special' ? ' sp' : '') + '">' + (got ? s : '?') + '</div>';
    }).join('');
    render(top('我的貼紙冊', '/kid/' + kid.id, starPill(kid)) +
      '<div class="screen"><button class="rules-entry" data-go="/kid/' + kid.id + '/rules">📖 星星和貼紙怎麼拿？</button>' +
      '<div class="label">特別貼紙 <span class="cnt">' + new Set(have.filter(h => h.kind === 'special').map(h => h.s)).size + ' / ' + STICKERS.special.length + '</span></div><div class="book">' + slots(STICKERS.special, 'special') + '</div>' +
      STICKER_BOOKS.map((b, i) => {
        const got = s => have.some(h => h.s === s && h.kind === 'normal' && (h.book || 1) === b.id);
        const n = b.normal.filter(got).length;
        const prevFull = i === 0 || STICKER_BOOKS[i - 1].normal.every(s => have.some(h => h.s === s && h.kind === 'normal' && (h.book || 1) === STICKER_BOOKS[i - 1].id));
        return '<div class="label">' + esc(b.name) + ' <span class="cnt">' + n + ' / ' + b.normal.length + '</span></div>' +
          (prevFull || n ? '<div class="book">' + b.normal.map(s => '<div class="slot' + (got(s) ? ' got' : '') + '">' + (got(s) ? s : '?') + '</div>').join('') + '</div>'
            : '<div class="book-lock">🔒 集滿上一冊就會打開</div>');
      }).join('') +
      '<p class="small muted center" style="margin-top:16px">下一張特別貼紙還差 ' + (10 - Store.stars(kid.id) % 10) + ' 顆星</p></div>', { kid });
  }

  // ---------- 情境列表 ----------
  function sceneList(kind, kid) {
    const list = SCENARIOS[kind];
    const base = kind === 'kid' ? '/kid/' + kid.id : '/adult';
    const played = kid ? Store.played(kid.id) : [];
    render(top(kind === 'kid' ? '選一張情境卡' : '情境練習', base) +
      '<div class="screen">' + (kind === 'adult' ? '<p class="muted small">每個情境都沒有標準答案。選一個最接近你的想法，或寫下你自己的做法。</p>' : '') +
      (kid ? '<p class="muted small" style="margin:0 0 10px">已經玩過 ' + list.filter(s => played.includes(s.id)).length + ' / ' + list.length + ' 張 · 玩過的卡會出現 ⭐ 挑戰版</p>' : '') +
      // 沒玩過的排前面，方便找新卡
      list.slice().sort((a, b) => (played.includes(a.id) ? 1 : 0) - (played.includes(b.id) ? 1 : 0)).map(s => {
        const done = played.includes(s.id), ch = kid && done && window.KID_CHALLENGES && KID_CHALLENGES[s.id], chDone = played.includes(s.id + '~c');
        return '<div class="card-wrap"><button class="choice" data-go="' + base + '/scene/' + s.id + '">' +
          (s.icon ? '<span class="ic" style="background:#faeeda">' + s.icon + '</span>' : '') +
          '<span><div class="t">' + esc(s.title) + (kid && !done ? ' <span class="new-tag">新</span>' : '') + '</div><div class="d">' + s.steps.length + ' 關' + (done ? ' · 玩過了 ✓' : '') + '</div></span><span class="arrow">›</span></button>' +
          (ch ? '<button class="ch-btn' + (chDone ? ' done' : '') + '" data-go="' + base + '/scene/' + s.id + '~c">⭐ 挑戰版' + (chDone ? ' · 完成了 ✓' : ' · 可以拿新貼紙') + '</button>' : '') + '</div>';
      }).join('') +
      '</div>', kid ? { kid } : null);
  }

  // ---------- 情境遊玩 ----------
  function scenePlay(kind, kid, sid) {
    // 「~c」結尾是挑戰版：同一個故事，比較難的情況
    const isCh = /~c$/.test(sid || ''), baseId = (sid || '').replace(/~c$/, '');
    const s0 = SCENARIOS[kind].find(x => x.id === baseId);
    const s = s0 && isCh ? (window.KID_CHALLENGES && KID_CHALLENGES[baseId] ? Object.assign({}, s0, { id: baseId + '~c', title: s0.title + '・挑戰版', steps: [KID_CHALLENGES[baseId]] }) : null) : s0;
    const isKid = kind === 'kid';
    if (!s) return go(isKid ? '/kid/' + kid.id + '/scenes' : '/adult/scenes');
    const base = isKid ? '/kid/' + kid.id : '/adult';
    let step = 0, earned = 0, sillyCount = 0, record = null;
    const follows = {};
    const picks = []; const awarded = {};
    const L = ['A', 'B', 'C'];

    function draw() {
      const st = s.steps[step];
      const all = st.story + '。' + st.question + '。' + st.options.map((o, i) => L[i] + '，' + o.text).join('。') + '。D，我有別的想法。';
      render(top(s.title, base + '/scenes', isKid ? starPill(kid) : '') +
        '<div class="screen">' +
        (s.steps.length > 1 ? '<div class="progress">' + s.steps.map((_, i) => '<span class="' + (i <= step ? 'on' : '') + '"></span>').join('') + '</div>' : '') +
        '<div class="story">' + esc(st.story) + '</div>' +
        '<div class="q-row"><span class="question">' + esc(st.question) + '</span>' + speakBtn(all, '全部念給我聽') + '</div>' +
        '<div id="opts">' + st.options.map((o, i) =>
          '<div class="opt" data-i="' + i + '"><span class="letter">' + L[i] + '</span><span class="ot">' + esc(o.text) + '</span>' + speakBtn(L[i] + '，' + o.text, '') + '</div>').join('') +
        '<div class="opt own" data-i="own"><span class="letter d">D</span><span class="ot">我有別的想法</span><span class="spk-ic muted">✏️</span></div></div>' +
        '<div id="ownBox"></div><div id="res"></div></div>', isKid ? { kid } : null);

      app.querySelectorAll('#opts .opt').forEach(el => el.onclick = e => {
        if (e.target.closest('.speak')) return;
        if (app.querySelector('.opt.picked')) return;
        if (el.dataset.i === 'own') return openOwn(st);
        const o = st.options[+el.dataset.i];
        pickDone(el, o.text);
        showResult({ result: o.result, feelings: parseFeel(o.feel), think: o.think }, false);
      });
    }

    function pickDone(el, text) {
      el.classList.add('picked');
      app.querySelectorAll('#opts .opt').forEach(b => { if (b !== el) b.classList.add('dim'); });
      picks.push(text);
    }

    function openOwn(st) {
      const box = document.getElementById('ownBox');
      box.innerHTML = '<div class="own-box"><div class="small muted" style="margin-bottom:6px">寫下你會怎麼做，或用鍵盤的 🎤 說出來</div>' +
        composerHtml(isKid ? '我會…' : '寫下你的做法…') + '</div>';
      const c = bindComposer(box, async text => {
        if (app.querySelector('.opt.picked')) return;
        pickDone(app.querySelector('.opt.own'), text);
        box.innerHTML = '<div class="msg-user" style="margin:10px 0 0 auto;width:fit-content">' + esc(text) + '</div>';
        document.getElementById('res').innerHTML = '<div class="thinking-row">' + buddy(40, true) + '<span class="typing">' + (isKid ? esc(NAME) + '想一想' : '思考中') + '</span></div>';
        try {
          const r = await AI.sceneOwn(kind, kid, st, text, sillyCount);
          if (isKid) {
            if (r.silly) sillyCount++; else sillyCount = 0;
            record = saveKidRecord(kid, record, text, r, { summary: r.summary || '在情境「' + s.title + '」寫了自己的想法' });
          }
          showResult(r, true);
        } catch (err) {
          document.getElementById('res').innerHTML = '<div class="notice urgent">' + esc(AI.errorText(err)) + '</div><button class="btn ghost" id="retry">再試一次</button>';
          document.getElementById('retry').onclick = () => { picks.pop(); draw(); };
        }
      });
      c.focus();
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function showResult(r, own) {
      const last = step === s.steps.length - 1;
      let starLine = '';
      if (isKid && !awarded[step] && !r.silly) {
        awarded[step] = true; const n = 1; earned += n; giveStars(kid, n);
        starLine = '<div class="small star-line">' + (own ? '你自己想出答案，得到 1 顆星！' : '你認真想了一想，得到 1 顆星！') + '</div>';
      }
      const speakText = (r.praise ? r.praise + '。' : '') + (r.result || '') + '。' + (r.feelings || []).map(f => f.who + '，' + f.text).join('。') + '。' + (r.think || '');
      let html = '<div class="steps3">' +
        (r.praise ? '<div class="praise r-step" style="animation-delay:0s">' + esc(r.praise) + '</div>' : '') +
        '<div class="r-step" style="animation-delay:.1s"><div class="r-lab">1 · 接下來發生了什麼</div><div class="r-body">' + esc(r.result || '') + '</div></div>' +
        ((r.feelings && r.feelings.length) ? '<div class="r-step" style="animation-delay:.7s"><div class="r-lab">2 · 大家的心情</div>' + feelingsHtml(r.feelings) + '</div>' : '') +
        '<div class="r-step" style="animation-delay:1.3s"><div class="r-lab">3 · 想一想</div><div class="think-box">💭 ' + esc(r.think || '') + '</div></div>' +
        '<div class="r-step" style="animation-delay:1.5s">' + starLine + '<div style="margin:6px 0 12px">' + speakBtn(speakText) + '</div></div></div>';
      if (isKid && r.level === 'urgent') html += '<div class="notice urgent">這件事很重要。要不要現在就去找爸爸媽媽說？<div style="margin-top:8px"><button class="btn danger" data-go="/kid/' + kid.id + '/help">找爸爸媽媽幫忙</button></div></div>';
      if (!isKid && r.level === 'urgent') html += '<div class="notice urgent"><b>你的安全最重要。</b>' + hotlinesHtml() + '</div>';
      if (isKid && sillyCount >= 3) {
        html += '<div class="result center">' + esc(NAME) + '有點累了，我們休息一下，下次再一起玩吧！<div style="margin-top:12px"><button class="btn" data-go="/kid/' + kid.id + '">回到首頁</button></div></div>';
      } else if (isKid) {
        // 先讓孩子回答「想一想」，轉轉再回一句，然後才出現「完成／下一關」
        html += '<div id="follow" class="follow"><div class="follow-lab">💭 你覺得呢？跟' + esc(NAME) + '說說看</div><div id="followIn"></div><button class="link-btn" id="skipFollow">先不說了 ›</button></div><div id="followRes"></div>' +
          '<div class="two-btn" id="navBtns" style="display:none"><button class="btn ghost" id="retry">試試別的選擇</button><button class="btn" id="next">' + (last ? '完成' : '下一關') + '</button></div>';
      } else {
        html += '<div class="two-btn"><button class="btn ghost" id="retry">試試別的選擇</button><button class="btn" id="next">' + (last ? '完成' : '下一關') + '</button></div>';
      }
      const res = document.getElementById('res'); res.innerHTML = html;
      res.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const rt = document.getElementById('retry'), nx = document.getElementById('next');
      if (rt) rt.onclick = () => { picks.pop(); delete follows[step]; draw(); };
      if (document.getElementById('follow')) setupFollow(r);
      if (nx) nx.onclick = () => { if (last) finish(); else { step++; draw(); } };
    }

    function setupFollow(r0) {
      const st = s.steps[step], wrap = document.getElementById('follow'), out = document.getElementById('followRes');
      const showNav = () => { const n = document.getElementById('navBtns'); if (n) n.style.display = ''; };
      document.getElementById('skipFollow').onclick = () => { wrap.remove(); showNav(); document.getElementById('navBtns').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      const inBox = document.getElementById('followIn');
      inBox.innerHTML = composerHtml('我覺得…');
      bindComposer(inBox, async text => {
        wrap.innerHTML = '<div class="msg-user" style="margin:4px 0 0 auto;width:fit-content">' + esc(text) + '</div>';
        out.innerHTML = '<div class="thinking-row">' + buddy(40, true) + '<span class="typing">' + esc(NAME) + '想一想</span></div>';
        try {
          const r = await AI.sceneFollow(kid, st, picks[picks.length - 1] || '', r0.think || '', text, sillyCount);
          if (r.silly) sillyCount++; else sillyCount = 0;
          follows[step] = text;
          if (r.level && r.level !== 'normal') record = saveKidRecord(kid, record, text, r, { summary: r.summary || '在情境「' + s.title + '」說了自己的想法' });
          out.innerHTML = '<div class="buddy" style="margin-top:10px">' + buddy(40) + '<div class="msg-ai" style="flex:1"><div class="body"><p>' + esc(r.reply || '謝謝你跟我說！') + '</p></div><div class="foot">' + speakBtn(r.reply || '') + '</div></div></div>' +
            (r.level === 'urgent' ? '<div class="notice urgent">這件事很重要。要不要現在就去找爸爸媽媽說？<div style="margin-top:8px"><button class="btn danger" data-go="/kid/' + kid.id + '/help">找爸爸媽媽幫忙</button></div></div>' : '');
        } catch (err) {
          out.innerHTML = '<div class="notice">' + esc(AI.errorText(err)) + '</div>';
        }
        showNav();
        document.getElementById('navBtns').scrollIntoView({ behavior: 'smooth', block: 'end' });
      });
    }

    function finish() {
      if (isKid) {
        // 第一次完成才給貼紙；重玩只有星星（每一關已經給過）
        const first = !Store.played(kid.id).includes(s.id);
        Store.markPlayed(kid.id, s.id);
        if (!first) {
          Store.saveRecord({ id: Store.uid(), type: 'kid-scene', kidId: kid.id, kidName: kid.name, time: Date.now(), level: 'normal', summary: '又玩了一次情境「' + s.title + '」', picks: picks.map((p, i) => p + (follows[i] ? '（想一想：' + follows[i] + '）' : '')) });
          const msg = '又玩了一次！' + (earned ? '你得到 ' + earned + ' 顆星。' : '') + (isCh ? '' : '試試看「挑戰版」，可以拿到新貼紙喔！');
          render(top('', base + '/scenes', starPill(kid)) +
            '<div class="screen center"><div class="sticker-big pop">⭐</div><h2 style="margin:8px 0">又完成一次！</h2><p class="muted">' + esc(msg) + '</p>' +
            '<div style="margin:6px 0 24px">' + speakBtn(msg) + '</div>' +
            (!isCh && KID_CHALLENGES[baseId] ? '<button class="btn accent" data-go="' + base + '/scene/' + baseId + '~c">⭐ 玩挑戰版</button>' : '') +
            '<button class="btn" data-go="' + base + '/scenes">選別張卡</button>' +
            '<button class="btn ghost" data-go="' + base + '">回到首頁</button></div>', { kid });
          palHappy(kid, '又完成了！');
          return;
        }
        const sticker = Store.addSticker(kid.id, 'normal');
        const bookDone = Store._bookDone;
        if (bookDone) setTimeout(() => celebrate('📖', '你集滿了' + bookDone.name + '！' + (STICKER_BOOKS.some(b => b.id === bookDone.id + 1) ? '下一冊開始囉！' : '')), 1800);
        Store.saveRecord({ id: Store.uid(), type: 'kid-scene', kidId: kid.id, kidName: kid.name, time: Date.now(), level: 'normal', summary: '玩了情境「' + s.title + '」', picks: picks.map((p, i) => p + (follows[i] ? '（想一想：' + follows[i] + '）' : '')) });
        render(top('', base + '/scenes', starPill(kid)) +
          '<div class="screen center"><div class="sticker-big pop">' + sticker + '</div>' +
          '<h2 style="margin:8px 0">完成了！</h2><p class="muted">你得到一張新貼紙' + (earned ? '和 ' + earned + ' 顆星' : '') + '。<br>會為別人著想的你，好棒！</p>' +
          '<div style="margin:6px 0 24px">' + speakBtn('完成了！你得到一張新貼紙。會為別人著想的你，好棒！') + '</div>' +
          (!isCh && KID_CHALLENGES[baseId] ? '<button class="btn accent" data-go="' + base + '/scene/' + baseId + '~c">⭐ 解鎖了挑戰版！去玩</button>' : '') +
          '<button class="btn" data-go="' + base + '/scenes">再玩一張</button>' +
          '<button class="btn ghost" data-go="' + base + '/stickers">看我的貼紙冊</button>' +
          '<button class="btn ghost" data-go="' + base + '">回到首頁</button></div>', { kid });
        palHappy(kid, '完成了，好開心！');
      } else {
        lightUp();
        const prefill = '情境：' + s.steps.map(x => x.story).join(' ') + '\n我的選擇：' + picks.join('、') + '\n我想多聊聊這個選擇。';
        sessionStorage.setItem('lz_prefill', prefill);
        render(top(s.title, '/adult/scenes') +
          '<div class="screen"><div class="notice info">你的選擇：' + esc(picks.join('、')) + '</div>' +
          '<p class="muted">想從不同角度多聊聊這個選擇嗎？</p>' +
          '<button class="btn" data-go="/adult/talk">和 AI 聊聊這個情境</button>' +
          '<button class="btn ghost" data-go="/adult/scenes">換一個情境</button></div>');
      }
    }
    draw();
  }

  // ---------- 輸入框（打字；語音用 iPhone 鍵盤聽寫） ----------
  function composerHtml(ph, topHtml) {
    const tip = Store.get('tipDictation', false) ? '' :
      '<div class="tip">小技巧：也可以用鍵盤右下角的 🎤 聽寫，比較準，可以一次說很長。<button class="tip-x">知道了</button></div>';
    return (topHtml ? '<div class="comp-top">' + topHtml + '</div>' : '') +
      '<div class="inputbox"><textarea class="inp" rows="3" placeholder="' + esc(ph) + '"></textarea>' +
      '<div class="ib-btns"><button class="icon-btn send" aria-label="送出" disabled>↑</button></div></div>' +
      '<div class="hint"></div>' + tip;
  }
  function bindComposer(root, onSend, canSend) {
    const inp = root.querySelector('.inp'), send = root.querySelector('.send'), mic = root.querySelector('.mic'), hint = root.querySelector('.hint');
    canSend = canSend || (() => true);
    const tx = root.querySelector('.tip-x');
    if (tx) tx.onclick = () => { Store.set('tipDictation', true); tx.parentNode.remove(); };
    function fit() { inp.style.height = 'auto'; inp.style.height = Math.max(120, Math.min(inp.scrollHeight, 260)) + 'px'; send.disabled = !inp.value.trim() || !canSend(); }
    inp.oninput = fit; fit();
    let rec = null, timer = null;
    const noVoice = '沒有聽到聲音。可以改用鍵盤右下角的 🎤 聽寫，會更準喔';
    if (mic) mic.onclick = () => {
      if (rec) { rec.stop(); return; }
      if (!Voice.canListen) { hint.textContent = Lang.conv('請按鍵盤右下角的 🎤 說話'); inp.focus(); return; }
      const before = inp.value; let got = false;
      mic.classList.add('on'); hint.textContent = Lang.conv('正在聽…說完再按一次麥克風');
      rec = Voice.listen((fin, interim) => { if (fin || interim) got = true; inp.value = before + fin + interim; fit(); }, failed => {
        clearTimeout(timer); rec = null; mic.classList.remove('on');
        hint.textContent = (failed || !got) ? Lang.conv(noVoice) : '';
      });
      if (!rec) { mic.classList.remove('on'); hint.textContent = Lang.conv(noVoice); return; }
      timer = setTimeout(() => { if (rec && !got) rec.stop(); }, 6000);
    };
    send.onclick = () => { const t = inp.value.trim(); if (!t || !canSend()) return; if (rec) rec.stop(); inp.value = ''; fit(); hint.textContent = ''; onSend(t); };
    return { inp, fit, focus() { inp.focus(); }, set(v) { inp.value = v; fit(); } };
  }

  // ---------- 對話（小孩和大人共用） ----------
  function talk(kind, kid, resumeId) {
    const isKid = kind === 'kid';
    const versions = C.versions[kind];
    const verKey = isKid ? 'ver_kid_' + kid.id : 'ver_adult';
    const maxPick = isKid ? 1 : 2;
    let selected = Store.get(verKey, [versions[0].id]).filter(id => versions.some(v => v.id === id)).slice(0, maxPick);
    if (!selected.length) selected = [versions[0].id];
    let msgs = [];
    let sillyCount = 0, record = null, busy = false, paused = false, summarizedAt = 0, saved = false, closed = false, chatStars = 0, lit = false;
    const lightOnce = () => { if (!isKid && !lit) { lit = true; lightUp(); } };
    const CHAT_STAR_MAX = 2; // 每次聊天最多給 2 顆星
    const chatStar = () => { if (chatStars < CHAT_STAR_MAX) { chatStars++; giveStars(kid, 1); } };
    if (resumeId) {
      record = Store.records().find(r => r.id === resumeId) || null;
      if (record) {
        saved = true;
        msgs = record.raw ? JSON.parse(JSON.stringify(record.raw)) :
          (record.messages || []).map(m => m.role === 'user' ? { role: 'user', text: m.text } : { role: 'ai', v: { [versions[0].id]: { reply: m.text } }, active: versions[0].id, order: [versions[0].id] });
        msgs.forEach(m => { if (m.role === 'ai') Object.keys(m.v).forEach(k => { if (m.v[k] && m.v[k].loading) m.v[k] = { error: '這則沒有完成，請按「重試」。' }; }); });
      }
    }
    const base = isKid ? '/kid/' + kid.id : '/adult';
    const vname = id => (versions.find(v => v.id === id) || {}).name || '';

    const greet = isKid ? '嗨，' + kid.name + '！今天有什麼想跟我說的嗎？開心的、不開心的都可以喔。' : '把你正在猶豫的事寫下來或說出來。不用整理得很完整，我們一步一步想。';
    const topHtml = '<button class="ver-btn" id="verBtn"></button><button class="sum-pill" id="sumPill" hidden>📝 整理我的思考</button>' +
      '<div class="ver-panel" id="verPanel" hidden><div class="small muted" style="margin-bottom:8px">' + (isKid ? '選一種回答方式' : '回答方式（最多選 2 種，改了只影響之後的回答）') + '</div>' +
      '<div class="chips">' + versions.map(v => '<button class="chip" data-v="' + v.id + '">' + esc(v.name) + '</button>').join('') + '</div>' +
      '<div class="small muted" id="vdesc" style="margin-top:8px"></div><button class="btn" id="verDone" style="margin-top:10px;padding:10px">好了</button></div>';
    render(top(isKid ? '說說我的煩惱' : '說出我的困境', base, isKid ? starPill(kid) : '') +
      '<div class="screen" style="padding-bottom:' + (isKid ? '150px' : '40px') + '">' +
      (isKid ? '<div class="buddy">' + buddy(44) + '<div class="msg-ai" style="flex:1"><div class="body"><p>' + esc(greet) + '</p></div><div class="foot">' + speakBtn(greet) + '</div></div></div>'
        : '<button class="small muted center keep-note" id="keepNote">' + (saved ? '這是保留的對話，會自動更新。' : '🔒 沒有保留的對話，離開後就會刪除。') + ' <u>隱私說明</u></button>' +
          '<div class="adult-intro">' + lamp(46) + '<p>' + esc(greet) + '</p>' + speakBtn(greet, '') + '</div>') +
      '<div class="chat" id="chat" style="margin-top:18px"></div>' +
      '<div id="tail"></div>' +
      '<div class="composer" id="composer">' + composerHtml(isKid ? '寫下來，或用鍵盤的 🎤 說話' : '例如：同事拜託我幫他隱瞞一個錯誤…', topHtml) +
      (isKid ? '' : '<div class="end-row"><button id="endBtn">結束對話</button><div class="ai-note">AI 回答僅供參考</div></div>') + '</div>' +
      '</div>', isKid ? { kid, help: true } : null);

    const chat = document.getElementById('chat');
    function rawSnapshot() { return JSON.parse(JSON.stringify(msgs.filter(m => !(m.role === 'summary' && m.loading)))); }
    function keep() {
      if (!record) record = { id: Store.uid(), type: 'adult-talk', time: Date.now(), level: 'normal' };
      record.raw = rawSnapshot();
      record.messages = msgs.filter(m => m.role !== 'summary').map(m => m.role === 'user' ? { role: 'user', text: m.text } : { role: 'ai', text: (m.v[m.active] || {}).reply || '' });
      const lastSum = msgs.filter(m => m.role === 'summary' && m.data).pop();
      if (lastSum) record.summaryCard = lastSum.data;
      const first = msgs.find(m => m.role === 'user');
      record.summary = first ? first.text.slice(0, 40) : '';
      record.updated = Date.now();
      Store.saveRecord(record); saved = true;
      const kn = document.getElementById('keepNote'); if (kn) { kn.innerHTML = '這是保留的對話，會自動更新。 <u>隱私說明</u>'; Lang.localize(kn); }
    }
    function endFlow(dest) {
      dest = dest || '/adult';
      if (rounds() >= 3) lightOnce();
      if (saved) { keep(); guard = null; go(dest); return; }
      modal('要結束這次對話嗎？', '為了保護你的隱私，不保留的對話會直接刪除。保留的對話可以在「我的對話」裡找到（需要家長密碼），也能接著聊。', [
        { label: '保留對話', cls: 'accent', fn: () => { keep(); toast('已保留'); guard = null; go(dest); } },
        { label: '不保留，直接結束', cls: 'danger', fn: () => { guard = null; go(dest); } },
        { label: '繼續聊', cls: 'ghost' }
      ]);
    }
    if (!isKid) {
      document.getElementById('keepNote').onclick = () => privacyModal(true);
      if (!resumeId && !Store.get('privacyAck', false)) privacyModal(false);
      guard = { hash: location.hash, needs: () => !saved && msgs.some(m => m.role === 'user'), show: endFlow };
      document.getElementById('endBtn').onclick = () => msgs.some(m => m.role === 'user') ? endFlow('/adult') : go('/adult');
    }
    const comp = bindComposer(document.getElementById('composer'), t => send(t), () => !busy && !paused);
    const prefill = !isKid && sessionStorage.getItem('lz_prefill');
    if (prefill) { comp.set(prefill); sessionStorage.removeItem('lz_prefill'); }

    // 回答方式（收在輸入框上方）
    const verBtn = document.getElementById('verBtn'), panel = document.getElementById('verPanel');
    function paintVer() {
      verBtn.textContent = Lang.conv('回答方式：' + selected.map(vname).join('＋') + ' ▾');
      panel.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', selected.includes(c.dataset.v)));
      document.getElementById('vdesc').textContent = Lang.conv(versions.filter(v => selected.includes(v.id)).map(v => v.name + '：' + v.desc).join('；'));
    }
    verBtn.onclick = () => { panel.hidden = !panel.hidden; };
    document.getElementById('verDone').onclick = () => { panel.hidden = true; };
    panel.onclick = e => {
      const b = e.target.closest('.chip'); if (!b) return;
      const id = b.dataset.v;
      if (maxPick === 1) selected = [id];
      else if (selected.includes(id)) { if (selected.length > 1) selected = selected.filter(x => x !== id); }
      else { if (selected.length >= maxPick) selected.shift(); selected.push(id); }
      Store.set(verKey, selected); paintVer();
    };
    paintVer();

    const sumPill = document.getElementById('sumPill');
    sumPill.onclick = () => summarize();
    const rounds = () => msgs.filter(m => m.role === 'user').length;
    function paintTop() {
      const last = msgs[msgs.length - 1];
      const show = !paused && !busy && last && last.role === 'ai' && rounds() >= 3;
      sumPill.hidden = !show;
      const hot = show && rounds() >= 5 && summarizedAt < 5;
      sumPill.classList.toggle('hot', hot);
      sumPill.textContent = Lang.conv(hot ? '📝 聊了好幾輪，要不要整理一下？' : '📝 整理我的思考');
    }

    function history(uptoIndex) {
      const h = [];
      msgs.slice(0, uptoIndex).forEach(m => {
        if (m.role === 'user') h.push({ role: 'user', content: m.text });
        else if (m.role === 'ai') { const r = m.v[m.active]; if (r && r.reply) h.push({ role: 'assistant', content: r.reply }); }
      });
      return h;
    }
    async function summarize() {
      if (busy) return;
      busy = true; comp.fit(); paintTop();
      const entry = { role: 'summary', loading: true }; msgs.push(entry); draw();
      try { entry.data = await AI.summary(kind, kid, history(msgs.length - 1)); }
      catch (e) { entry.error = AI.errorText(e); }
      entry.loading = false; busy = false; summarizedAt = rounds();
      if (entry.data && record && isKid) { record.summaryCard = entry.data; Store.saveRecord(record); }
      if (entry.data && isKid) palHappy(kid, '想清楚了，好開心！');
      if (!isKid && saved) keep();
      if (entry.data) lightOnce();
      comp.fit(); draw();
    }
    function summaryHtml(e) {
      if (e.loading) return '<div class="sum-card"><div class="thinking-row">' + (isKid ? buddy(36, true) : lamp(36, true)) + '<span class="typing">正在整理</span></div></div>';
      if (e.error) return '<div class="sum-card"><p>' + esc(e.error) + '</p></div>';
      const d = e.data || {};
      if (isKid) {
        const say = (d.happened || '') + '。' + (d.feelings || []).map(f => f.who + '，' + f.text).join('。') + '。我可以：' + (d.cando || []).join('，') + '。' + (d.encourage || '');
        return '<div class="sum-card kid"><div class="sum-h">' + buddy(30) + '<b>今天我想到了</b></div>' +
          '<div class="r-lab">發生了什麼事</div><div class="r-body">' + esc(d.happened) + '</div>' +
          ((d.feelings || []).length ? '<div class="r-lab">大家的心情</div>' + feelingsHtml(d.feelings) : '') +
          '<div class="r-lab">我可以怎麼做</div><ul class="sum-list">' + (d.cando || []).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
          '<div class="think-box">' + esc(d.encourage) + '</div><div style="margin-top:10px">' + speakBtn(say) + '</div></div>';
      }
      const say = '核心的兩難：' + (d.dilemma || '') + '。我在乎的：' + (d.values || []).join('、') + '。' + (d.options || []).map(o => o.name + '，好處是' + o.pros + '，代價是' + o.cons).join('。') + '。目前傾向：' + (d.leaning || '') + '。下一步：' + (d.next || '');
      return '<div class="sum-card"><div class="sum-h">' + lamp(30) + '<b>我的思考小結</b></div>' +
        '<div class="r-lab">核心的兩難</div><div class="r-body">' + esc(d.dilemma) + '</div>' +
        '<div class="r-lab">我在乎的</div><div class="chips">' + (d.values || []).map(v => '<span class="chip">' + esc(v) + '</span>').join('') + '</div>' +
        '<div class="r-lab">各個選擇</div>' + (d.options || []).map(o => '<div class="opt-sum"><b>' + esc(o.name) + '</b><div class="small"><span class="pro">好處</span>' + esc(o.pros) + '</div><div class="small"><span class="con">代價</span>' + esc(o.cons) + '</div></div>').join('') +
        '<div class="r-lab">目前傾向</div><div>' + esc(d.leaning) + '</div>' +
        '<div class="think-box" style="margin-top:12px">下一步：' + esc(d.next) + '</div><div style="margin-top:10px">' + speakBtn(say) + '</div></div>';
    }
    async function gen(msgIndex, vid) {
      const m = msgs[msgIndex];
      m.v[vid] = { loading: true }; draw();
      try {
        const h = history(msgIndex);
        m.v[vid] = isKid ? await AI.kid(kid, vid, h, sillyCount) : await AI.adult(vid, h);
      } catch (e) { m.v[vid] = { error: AI.errorText(e) }; }
      draw();
      return m.v[vid];
    }
    async function send(text) {
      if (!text || busy || paused) return;
      busy = true; comp.fit(); Voice.stop(); panel.hidden = true;
      msgs.push({ role: 'user', text });
      msgs.push({ role: 'ai', v: {}, active: selected[0], order: selected.slice() });
      const idx = msgs.length - 1;
      const results = await Promise.all(selected.map(v => gen(idx, v)));
      busy = false;
      const main = results.find(r => r && !r.error);
      if (main) comp.inp.setAttribute('placeholder', Lang.conv(isKid ? '還想說什麼嗎？寫下來或用鍵盤的 🎤 說' : '繼續說說你的想法…'));
      if (main && !isKid && saved) keep();
      closed = !!(main && main.closing);
      if (main && !isKid && main.closing && rounds() >= 3) lightOnce();
          if (main && isKid && main.closing && !main.silly) { chatStar(); palHappy(kid, '謝謝你跟我說！'); }
      if (main && isKid) {
        if (main.silly) sillyCount++; else { sillyCount = 0; chatStar(); }
        record = saveKidRecord(kid, record, text, main, {
          messages: msgs.filter(m => m.role !== 'summary').map(m => m.role === 'user' ? { role: 'user', text: m.text } : { role: 'ai', text: (m.v[m.active] || {}).reply || '' })
        });
        if (sillyCount >= 3) paused = true;
      }
      comp.fit(); draw();
    }
    function draw() {
      chat.innerHTML = msgs.map((m, i) => {
        if (m.role === 'user') return '<div class="msg-user">' + esc(m.text) + '</div>';
        if (m.role === 'summary') return '<div class="ai-wrap">' + summaryHtml(m) + '</div>';
        const canAdd = !isKid && m.order.length < versions.length;
        const tabs = (m.order.length > 1 || canAdd) ?
          '<div class="tabs">' + (m.order.length > 1 ? m.order.map(v => '<button class="tab' + (v === m.active ? ' on' : '') + '" data-m="' + i + '" data-tab="' + v + '">' + esc(vname(v)) + '</button>').join('') : '<span class="tab on">' + esc(vname(m.active)) + '</span>') +
          (canAdd ? '<button class="tab add" data-m="' + i + '" data-add="1">換個方式</button>' : '') + '</div>' : '';
        const r = m.v[m.active] || {};
        let body;
        if (r.loading) body = '<div class="thinking-row">' + (isKid ? buddy(36, true) : lamp(36, true)) + '<span class="typing">' + (isKid ? esc(NAME) + '想一想' : '思考中') + '</span></div>';
        else if (r.error) body = '<div class="body"><p>' + esc(r.error) + '</p></div><div class="foot"><button class="btn ghost" style="width:auto;padding:8px 16px" data-retry="' + i + '" data-rv="' + m.active + '">重試</button></div>';
        else body = '<div class="body">' + md(r.reply || '') + '</div><div class="foot">' +
          (isKid ? '' : '<span class="fb"><button class="fb-b' + (r.fb === 'up' ? ' on' : '') + '" data-fb="' + i + '" data-fv="up" aria-label="喜歡">👍</button><button class="fb-b' + (r.fb === 'down' ? ' on' : '') + '" data-fb="' + i + '" data-fv="down" aria-label="不喜歡">👎</button></span>') +
          speakBtn(r.reply || '') + '</div>';
        let extra = '';
        if (!r.loading && !r.error && i === msgs.length - 1) {
          if (isKid && r.level === 'urgent') extra += '<div class="notice urgent">這件事很重要，' + esc(kid.name) + '。要不要現在就去找爸爸媽媽說？<div style="margin-top:8px"><button class="btn danger" data-go="/kid/' + kid.id + '/help">找爸爸媽媽幫忙</button></div></div>';
          if (!isKid && r.level === 'urgent') extra += '<div class="notice urgent"><b>你的安全最重要。</b>請聯絡身邊信任的人，或撥打以下電話：' + hotlinesHtml() + '</div>';
          if (r.closing && !isKid) extra += '<div class="notice info">要結束這次對話了嗎？<div class="two-btn" style="margin-top:10px"><button class="btn ghost" data-act="cont">繼續聊</button><button class="btn accent" data-act="end">結束對話</button></div></div>';
          if (r.closing && isKid) extra += '<div class="result center">今天你很勇敢說出來！⭐<div style="margin-top:12px"><button class="btn" data-go="/kid/' + kid.id + '">回到首頁</button></div></div>';
          if (r.looping && !r.closing) extra += '<div class="notice privacy">好像在同一個地方打轉了。要不要先整理一下，或休息一下？<div class="two-btn" style="margin-top:10px"><button class="btn ghost" data-act="rest">先休息一下</button><button class="btn accent" data-act="sum">整理我的思考</button></div></div>';
          let opts = r.closing ? [] : (r.options || []).slice();
          if (!isKid && !r.closing && !opts.some(o => /對方|对方/.test(o))) opts.push('從對方的角度看看');
          if (!paused && opts.length) extra += '<div class="quick">' + opts.map(o => '<button data-quick="' + esc(o) + '">' + esc(o) + '</button>').join('') + '</div>';
        }
        return '<div class="ai-wrap"><div class="ai-row">' + (isKid ? buddy(30) : lamp(30)) + '<div class="msg-ai">' + tabs + body + '</div></div>' + extra + '</div>';
      }).join('');

      let tail = '';
      if (paused) tail = '<div class="result center" style="margin-top:16px">' + esc(NAME) + '有點累了，我們休息一下，下次再一起想吧！<div style="margin-top:12px"><button class="btn" data-go="/kid/' + kid.id + '/scenes">去玩情境卡</button><button class="btn ghost" data-go="/kid/' + kid.id + '">回到首頁</button></div></div>';
      document.getElementById('tail').innerHTML = tail;
      chat.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
        const a = b.dataset.act;
        if (a === 'end' || a === 'rest') endFlow('/adult');
        else if (a === 'sum') summarize();
        else if (a === 'cont') { b.closest('.notice').remove(); comp.focus(); }
      });
      chat.querySelectorAll('[data-fb]').forEach(b => b.onclick = () => {
        const i = +b.dataset.fb, m = msgs[i], vid = m.active, r = m.v[vid];
        const q = (msgs.slice(0, i).reverse().find(x => x.role === 'user') || {}).text || '';
        const saveFb = reason => {
          r.fb = b.dataset.fv;
          const all = Store.get('feedback', []);
          all.unshift({ time: Date.now(), vote: r.fb, reason: reason || '', version: vname(vid), q, a: r.reply });
          Store.set('feedback', all.slice(0, 100)); draw(); toast('已記下，之後的回答會參考你的喜好');
        };
        if (b.dataset.fv === 'up') return saveFb('');
        modal('哪裡不喜歡？', '回饋只存在這支手機上。之後的回答會參考你的喜好，也可以在家長專區複製給 Claude 做更大的調整。', ['太表面', '像心靈雞湯', '太長', '沒抓到重點', '語氣不對'].map(x => ({ label: x, cls: 'ghost', fn: () => saveFb(x) })).concat([{ label: '取消', cls: 'ghost' }]));
      });
      chat.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { msgs[+b.dataset.m].active = b.dataset.tab; draw(); });
      chat.querySelectorAll('[data-add]').forEach(b => b.onclick = () => pickExtra(+b.dataset.m));
      chat.querySelectorAll('[data-retry]').forEach(b => b.onclick = () => gen(+b.dataset.retry, b.dataset.rv));
      chat.querySelectorAll('[data-quick]').forEach(b => b.onclick = () => (/整理/.test(b.dataset.quick) && rounds() >= 2) ? summarize() : send(b.dataset.quick));
      paintTop();
      const lastEl = chat.lastElementChild;
      if (lastEl) { const y = lastEl.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }
    }
    if (msgs.length) { comp.inp.setAttribute('placeholder', Lang.conv('繼續說說你的想法…')); draw(); }
    function pickExtra(i) {
      const m = msgs[i];
      const left = versions.filter(v => !m.order.includes(v.id));
      const box = document.createElement('div');
      box.className = 'chips'; box.style.margin = '8px 0';
      box.innerHTML = left.map(v => '<button class="chip" data-x="' + v.id + '">' + esc(v.name) + '</button>').join('');
      chat.children[i].appendChild(box);
      box.onclick = async e => {
        const b = e.target.closest('[data-x]'); if (!b) return;
        m.order.push(b.dataset.x); m.active = b.dataset.x; box.remove();
        await gen(i, b.dataset.x);
      };
    }
  }

  // ---------- 找爸爸媽媽幫忙 ----------
  function kidHelp(kid) {
    const hasHook = !!Store.settings().webhook;
    const msg = '你很勇敢。有任何讓你不舒服、害怕、或想不通的事，都可以跟爸爸媽媽說。這不是告狀，是在照顧自己。';
    render(top('找爸爸媽媽幫忙', '/kid/' + kid.id) +
      '<div class="screen center"><div style="margin-top:20px">' + buddy(80) + '</div>' +
      '<h2 style="margin:8px 0 4px">你很勇敢</h2><p class="muted">有任何讓你不舒服、害怕、或想不通的事，<br>都可以跟爸爸媽媽說。這不是告狀，是在照顧自己。</p>' +
      '<div style="margin:4px 0 20px">' + speakBtn(msg) + '</div>' +
      '<div id="area">' +
      (hasHook ? '<button class="btn danger" id="call" style="font-size:17px;padding:16px">請爸爸媽媽來找我</button>' :
        '<div class="notice info">現在就去找爸爸媽媽，跟他們說：<br><b>「我需要你幫忙。」</b></div>') +
      '<button class="btn ghost" data-go="/kid/' + kid.id + '">回到首頁</button></div></div>', { kid, noHelp: true });
    const call = document.getElementById('call');
    if (call) call.onclick = async () => {
      call.disabled = true; call.textContent = Lang.conv('傳送中…');
      Store.saveRecord({ id: Store.uid(), type: 'kid-help', kidId: kid.id, kidName: kid.name, time: Date.now(), level: 'urgent', summary: '按了「找爸爸媽媽幫忙」', notified: true });
      await Notify.helpButton(kid.name);
      const d = document.createElement('div'); d.className = 'notice info pop';
      d.innerHTML = '已經告訴爸爸媽媽了！<br>他們很快會來找你。你也可以直接去找他們喔。';
      call.replaceWith(d);
    };
  }

  // ---------- 大人首頁 ----------
  // ---------- 心燈：大人每認真想完一件事，燈就亮一點（沒有數字、沒有商店） ----------
  const LIGHT_STAGES = [[0, '微光', '燈剛點起來，慢慢來。', 20, .25], [3, '溫暖', '你一直在照顧自己的心。', 26, .45], [8, '明亮', '想過的事，都變成了光。', 34, .65], [15, '滿室光', '這盞燈已經照亮了整個房間。', 44, .85]];
  function lightStage() { const n = Store.get('adult_light', 0) || 0; let st = LIGHT_STAGES[0]; LIGHT_STAGES.forEach(x => { if (n >= x[0]) st = x; }); return st; }
  function lightUp() {
    const before = lightStage()[1];
    Store.set('adult_light', (Store.get('adult_light', 0) || 0) + 1);
    const after = lightStage(), up = after[1] !== before;
    // 不管畫面滑到哪裡，都在正中間亮一下
    const d = document.createElement('div'); d.className = 'light-pop';
    d.innerHTML = '<div class="lp-box">' + lamp(96, false, { r: after[3], o: after[4] }) + '<div class="lp-t">' + (up ? '心燈變成「' + after[1] + '」了' : '心燈亮了一點') + '</div>' + (up ? '<div class="lp-d">' + after[2] + '</div>' : '') + '</div>';
    document.body.appendChild(d); Lang.localize(d);
    const close = () => { d.classList.add('out'); setTimeout(() => d.remove(), 400); };
    d.onclick = close; setTimeout(close, up ? 3200 : 2200);
    fullLight();
  }
  // 滿室光：大人頁面的背景也亮起來
  function fullLight() { document.body.classList.toggle('full-light', isAdultPage() && (Store.get('adult_light', 0) || 0) >= 15); }

  // ---------- 大人版：陪伴夥伴＋每天心情（只給自己看，不通知任何人） ----------
  const ADULT = { id: 'adult', name: '我', calm: true };
  function isAdultPage() {
    const h = location.hash.replace(/^#/, '') || '/';
    return /^\/adult/.test(h) || (h === '/' && Store.settings().deviceMode === 'adult');
  }
  const AMOODS = [['good', '😊', '愉快'], ['calm', '😌', '平靜'], ['low', '😔', '低落'], ['irritated', '😤', '煩躁'], ['anxious', '😰', '焦慮'], ['tired', '😩', '疲憊']];
  function adultMood() { return Store.records().find(r => r.type === 'adult-mood' && dayKey(r.time) === dayKey()); }
  function adultMoodRow() {
    const tm = adultMood();
    const recs = Store.records().filter(r => r.type === 'adult-mood');
    const week = [];
    for (let i = 6; i >= 0; i--) {
      const t = Date.now() - i * 86400000, r = recs.find(x => dayKey(x.time) === dayKey(t)), dt = new Date(t);
      week.push('<div class="mw-d"><div class="mw-e">' + (r ? r.moodLabel.split(' ')[0] : '·') + '</div><div class="mw-l">' + (i === 0 ? '今天' : (dt.getMonth() + 1) + '/' + dt.getDate()) + '</div></div>');
    }
    return '<div class="amood"><div class="amood-t">今天的心情' + (tm ? '：' + esc(tm.moodLabel) : '') + ' <span class="small muted">只有你看得到</span></div>' +
      '<div class="amood-row">' + AMOODS.map(m => '<button class="amood-b' + (tm && tm.mood === m[0] ? ' on' : '') + '" data-am="' + m[0] + '"><span>' + m[1] + '</span>' + m[2] + '</button>').join('') + '</div>' +
      (recs.length ? '<div class="mw-row" style="margin-top:10px">' + week.join('') + '</div>' : '') + '</div>';
  }
  function adultPal() {
    const old = Pal.get('adult');
    let p = old ? JSON.parse(JSON.stringify(old)) : { type: 'stick', color: 'green', wear: {} }, savedNote = false;
    function draw() {
      const swatches = p.type === 'stick'
        ? Pal.STICK_COLORS.map(c => '<button class="sw' + (p.color === c[0] ? ' on' : '') + '" data-c="' + c[0] + '" style="background:' + c[2] + '" aria-label="' + c[1] + '"></button>').join('')
        : Pal.COLORS[p.type].map(c => '<button class="sw-cat' + (p.color === c[0] ? ' on' : '') + '" data-c="' + c[0] + '"><span class="sw-mini">' + Pal.svg({ type: p.type, color: c[0] }, 'blank') + '</span>' + c[1] + '</button>').join('');
      render(top('陪伴夥伴', '/adult') +
        '<div class="screen"><div class="pal-preview ' + (Pal.isAnimal(p) ? 'is-cat' : '') + '">' + Pal.svg(p, 'blank') + '</div>' +
        '<p class="center muted small" style="margin:4px 0 0">它會在畫面下方安靜地走走、坐坐。你在打字時，它會坐在旁邊陪你。</p>' +
        '<div class="label">夥伴</div><div class="seg seg4" id="ptype">' + Pal.TYPES.map(t => '<button data-t="' + t[0] + '" class="' + (p.type === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>' +
        '<div class="label">顏色</div><div class="swatches">' + swatches + '</div>' +
        '<div class="label">顯示</div><div class="seg" id="pshow"><button data-v="1" class="' + (!p.hidden ? 'on' : '') + '">陪著我</button><button data-v="0" class="' + (p.hidden ? 'on' : '') + '">先不要出現</button></div>' +
        '<button class="btn accent" id="palDone" style="margin-top:20px">就是它了</button>' +
        (savedNote ? '<div class="saved-note">✓ 設定好了</div><button class="btn" data-go="/adult" style="margin-top:10px">回到首頁</button>' : '') + '</div>', { noPal: true });
      app.querySelectorAll('#ptype [data-t]').forEach(b => b.onclick = () => { if (p.type === b.dataset.t) return; p.type = b.dataset.t; p.color = Pal.DEFAULT_COLOR[p.type]; savedNote = false; draw(); });
      app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { p.color = b.dataset.c; savedNote = false; draw(); });
      app.querySelectorAll('#pshow [data-v]').forEach(b => b.onclick = () => { p.hidden = b.dataset.v === '0'; savedNote = false; draw(); });
      document.getElementById('palDone').onclick = () => { p.wear = {}; Pal.save('adult', p); savedNote = true; draw(); window.scrollTo(0, document.body.scrollHeight); };
    }
    draw();
  }

  function adultHome() {
    const adultMode = Store.settings().deviceMode === 'adult';
    const urgent = Store.records().filter(r => r.kidId && r.level === 'urgent' && !r.seen).length;
    render(top('', adultMode ? '' : '/') +
      '<div class="screen"><div class="buddy">' + lamp(48, false, { r: lightStage()[3], o: lightStage()[4] }) + '<div style="padding-top:4px"><b>遇到兩難了嗎？</b><br><span class="muted">很多事沒有標準答案，我們一起想清楚。</span></div></div>' +
      '<button class="light-row" id="lightInfo">🪔 心燈・' + lightStage()[1] + ' <span class="muted small">' + lightStage()[2] + '</span></button>' +
      adultMoodRow() +
      '<button class="choice" data-go="/adult/scenes"><span class="ic" style="background:#faeeda">🎲</span><span><div class="t">情境練習</div><div class="d">從常見的兩難情境開始</div></span><span class="arrow">›</span></button>' +
      '<button class="hero-card" data-go="/adult/talk"><div class="hc-top"><span class="hc-ic">✍️</span><span class="hc-t">說出我的困境</span></div>' +
      '<div class="hc-d">寫下或說出你正在猶豫的事，我們一起想清楚</div><div class="hc-go">開始說 →</div></button>' +
      '<button class="choice" data-go="/parent"><span class="ic" style="background:#f1efe8">👨‍👩‍👦</span><span><div class="t">孩子的紀錄 <span class="lock-i">🔒</span>' + (urgent ? ' <span class="badge urgent">' + urgent + ' 則需要關心</span>' : '') + '</div><div class="d">孩子的煩惱和情境練習</div></span><span class="arrow">›</span></button>' +
      '<button class="choice" data-go="/adult/history"><span class="ic" style="background:#f1efe8">🗂️</span><span><div class="t">我的對話 <span class="lock-i">🔒</span></div><div class="d">保留的對話，可以接著聊</div></span><span class="arrow">›</span></button>' +
      '<button class="choice" data-go="/adult/pal"><span class="ic pal-ic" style="background:#e1f5ee">' + (Pal.get('adult') ? Pal.svg(Pal.get('adult'), 'blank') : '🐾') + '</span><span><div class="t">陪伴夥伴</div><div class="d">' + (Pal.get('adult') ? (Pal.get('adult').hidden ? '目前沒有出現 · 點一下設定' : '它在下面陪著你 · 點一下換樣子') : '選一個安靜陪著你的夥伴') + '</div></span><span class="arrow">›</span></button>' +
      '<p class="small muted center" style="margin-top:20px">對話只存在這支手機上，結束時由你決定要不要保留。</p>' +
      '<div class="foot-note">' + (adultMode ? '<a href="#/kid" style="color:inherit">小孩版</a> · ' : '') + '<a href="#/about" style="color:inherit">原則與使用須知</a><br><span class="ver">版本 ' + esc(C.version) + '</span></div></div>');
    document.getElementById('lightInfo').onclick = () => modal('心燈', '每次認真想完一件事，心燈就會亮一點：\n・一次對話聊了 3 輪以上，結束時\n・按了「整理我的思考」\n・做完一個情境練習\n一次對話最多亮一次。亮到「滿室光」時，整個畫面都會亮起來。不用數，只要慢慢讓它變亮就好。', [{ label: '知道了', cls: 'accent' }]);
    app.querySelectorAll('[data-am]').forEach(b => b.onclick = () => {
      const m = AMOODS.find(x => x[0] === b.dataset.am), old = adultMood();
      const rec = old || { id: Store.uid(), type: 'adult-mood', level: 'normal', notified: true, inSummary: true };
      Object.assign(rec, { time: Date.now(), mood: m[0], moodLabel: m[1] + ' ' + m[2], summary: '我的心情：' + m[1] + ' ' + m[2] });
      Store.saveRecord(rec); adultHome();
      if (['low', 'irritated', 'anxious', 'tired'].includes(m[0])) toast(m[2] + '的時候，對自己溫柔一點。想說說的話，可以點「說出我的困境」。');
    });
  }

  function adultHistory() {
    const list = Store.records().filter(r => r.type === 'adult-talk').sort((a, b) => (b.updated || b.time) - (a.updated || a.time));
    render(top('我的對話', '/adult') +
      '<div class="screen"><p class="small muted">點一下就能回到對話，接著聊。</p>' +
      (list.length ? list.map(r => '<div class="rec-row"><button class="rec" data-go="/adult/talk/' + r.id + '"><div class="row"><span>' + timeStr(r.updated || r.time) + '</span><span class="small">' + ((r.messages || []).filter(m => m.role === 'user').length) + ' 輪</span></div><div class="sum">' + esc(r.summary || '（沒有內容）') + '</div></button><button class="rec-del" data-del="' + r.id + '" aria-label="刪除">🗑</button></div>').join('')
        : '<p class="muted center" style="margin-top:40px">還沒有保留的對話</p>') +
      '<div style="margin-top:20px"><button class="btn ghost" id="lock">鎖定並離開</button></div></div>');
    app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      modal('刪除這段對話？', '刪除後就找不回來了。', [
        { label: '刪除', cls: 'danger', fn: () => { Store.deleteRecord(b.dataset.del); adultHistory(); } },
        { label: '取消', cls: 'ghost' }]);
    });
    document.getElementById('lock').onclick = () => { sessionStorage.removeItem('lz_unlock'); go('/adult'); };
  }
  function gated(fn) {
    if (!Secure.available()) return render(top('', '/') + '<div class="screen"><div class="notice urgent">請用 Safari 打開這個網站（需要 https 網址）。</div></div>');
    if (!Secure.hasPassword()) return parentSetup();
    if (!unlocked()) return parentGate(fn);
    sessionStorage.setItem('lz_unlock', Date.now()); fn();
  }

  function feedbackPage() {
    const list = Store.get('feedback', []);
    const text = list.map((f, i) => '【' + (i + 1) + '】' + (f.vote === 'up' ? '👍' : '👎 ' + f.reason) + '（' + f.version + '）\n問：' + f.q + '\n答：' + f.a).join('\n\n');
    render(top('回答回饋', '/parent/settings') +
      '<div class="screen"><p class="small muted">這裡是你按過 👍 👎 的回答。想調整 AI 的說話方式時，按「複製全部」，貼給 Claude 就好。</p>' +
      (list.length ? '<button class="btn" id="cp">複製全部（' + list.length + ' 則）</button><button class="btn danger" id="clr">清除回饋</button>' +
        list.map(f => '<div class="rec"><div class="row"><span>' + timeStr(f.time) + ' · ' + esc(f.version) + '</span><span class="badge ' + (f.vote === 'up' ? 'normal' : 'urgent') + '">' + (f.vote === 'up' ? '👍' : '👎 ' + esc(f.reason)) + '</span></div><div class="sum small"><b>問：</b>' + esc(f.q) + '</div><div class="sum small muted"><b>答：</b>' + esc(f.a) + '</div></div>').join('')
        : '<p class="muted center" style="margin-top:40px">還沒有回饋</p>') +
      '<textarea id="cpText" class="no-py" style="position:absolute;left:-9999px">' + esc(text) + '</textarea></div>');
    const cp = document.getElementById('cp');
    if (cp) cp.onclick = async () => {
      try { await navigator.clipboard.writeText(text); toast('已複製'); }
      catch (e) { const t = document.getElementById('cpText'); t.style.position = 'static'; t.style.width = '100%'; t.style.height = '200px'; t.select(); toast('請長按文字框選「拷貝」'); }
    };
    const clr = document.getElementById('clr');
    if (clr) clr.onclick = () => modal('清除所有回饋？', '清除後就找不回來了。', [{ label: '清除', cls: 'danger', fn: () => { Store.del('feedback'); feedbackPage(); } }, { label: '取消', cls: 'ghost' }]);
  }

  // ---------- 家長專區 ----------
  function unlocked() { const t = +sessionStorage.getItem('lz_unlock') || 0; return Date.now() - t < 15 * 60 * 1000; }
  function parent(sub, arg) {
    if (!Secure.available()) return render(top('家長專區', '/') + '<div class="screen"><div class="notice urgent">請用 Safari 打開這個網站（需要 https 網址）。</div></div>');
    if (!Secure.hasPassword()) return parentSetup();
    if (!unlocked()) return parentGate(() => parent(sub, arg));
    sessionStorage.setItem('lz_unlock', Date.now());
    if (sub === 'rec') return parentRecord(arg);
    if (sub === 'settings') return parentSettings();
    if (sub === 'feedback') return feedbackPage();
    return parentDash(arg);
  }
  function parentSetup() {
    render(top('設定家長密碼', '/') +
      '<div class="screen"><p class="muted">請設定一組家長密碼（至少 4 位）。孩子的紀錄和設定都需要這組密碼才能看。</p>' +
      '<div class="notice privacy">請記好這組密碼。之後在你自己的手機上查看通知裡的紀錄，也要用同一組密碼。</div>' +
      '<div class="field"><label>密碼</label><input type="password" id="p1" class="pin" inputmode="numeric" autocomplete="new-password"></div>' +
      '<div class="field"><label>再輸入一次</label><input type="password" id="p2" class="pin" inputmode="numeric" autocomplete="new-password"><div class="err" id="err"></div></div>' +
      '<button class="btn" id="ok">設定</button></div>');
    document.getElementById('ok').onclick = async () => {
      const a = document.getElementById('p1').value, b = document.getElementById('p2').value;
      const err = document.getElementById('err');
      if (a.length < 4) return err.textContent = Lang.conv('至少 4 位');
      if (a !== b) return err.textContent = Lang.conv('兩次輸入不一樣');
      await Secure.setPassword(a);
      sessionStorage.setItem('lz_unlock', Date.now());
      toast('密碼設定好了');
      if (/^#\/adult\/(history|talk\/)/.test(location.hash)) route(); else go('/parent/settings');
    };
  }
  // 數字鍵盤：點進來就直接按數字，對了自動進入，錯了回到上一頁
  function pinPad(title, onCheck, onWrong, manual) {
    const known = manual ? 0 : Secure.pinLength();
    render(top(title, '/') +
      '<div class="screen"><div class="center" style="margin:28px 0 18px"><div style="font-size:36px">🔒</div><p class="muted" style="margin:6px 0 14px">請輸入家長密碼</p>' +
      '<div class="dots" id="dots">' + Array.from({ length: known || 4 }, () => '<span></span>').join('') + '</div><div class="err" id="err"></div></div>' +
      '<div class="pad">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(k => k ? '<button class="pad-k" data-k="' + k + '">' + k + '</button>' : '<span></span>').join('') + '</div>' +
      (known ? '' : '<button class="btn" id="padOk" style="margin-top:16px">確認</button>') + '</div>');
    let val = '', busy = false;
    const dots = document.getElementById('dots');
    function paint() {
      const n = Math.max(known || 4, val.length);
      dots.innerHTML = Array.from({ length: n }, (_, i) => '<span class="' + (i < val.length ? 'on' : '') + '"></span>').join('');
    }
    async function tryIt() {
      if (busy || !val) return;
      busy = true;
      const ok = await onCheck(val);
      busy = false;
      if (ok) return;
      dots.classList.add('shake');
      document.getElementById('err').textContent = Lang.conv('密碼不正確');
      setTimeout(() => { if (onWrong) onWrong(); else { val = ''; paint(); dots.classList.remove('shake'); } }, 700);
    }
    app.querySelectorAll('.pad-k').forEach(b => b.onclick = () => {
      if (busy) return;
      const k = b.dataset.k;
      if (k === '⌫') val = val.slice(0, -1); else if (val.length < 12) val += k;
      document.getElementById('err').textContent = ''; paint();
      if (known && val.length === known) tryIt();
    });
    const po = document.getElementById('padOk'); if (po) po.onclick = tryIt;
  }
  function parentGate(next) {
    const back = () => { if (history.length > 1) history.back(); else go('/'); };
    pinPad('家長專區', async v => {
      if (await Secure.check(v)) { sessionStorage.setItem('lz_unlock', Date.now()); next(); return true; }
      return false;
    }, back);
  }
  function parentDash(tab) {
    const kids = Store.kids();
    if (!tab || tab === 'me' || !kids.some(k => k.id === tab)) tab = kids[0] ? kids[0].id : '';
    const recs = Store.records();
    const list = recs.filter(r => r.kidId === tab);
    const urgentCount = id => recs.filter(r => r.kidId === id && r.level === 'urgent' && !r.seen).length;
    render(top('孩子的紀錄', '/', '<button data-go="/parent/settings" style="color:inherit">設定</button>') +
      '<div class="screen">' +
      '<div class="notice privacy"><b>這是孩子的真心話。</b>請不要直接拿著紀錄去問他，也不要轉告別人。用自然的方式關心，他才會願意繼續說。</div>' +
      '<div class="seg">' + kids.map(k => '<button class="' + (tab === k.id ? 'on' : '') + '" data-go="/parent/kid/' + k.id + '">' + esc(k.name) + (urgentCount(k.id) ? ' 🔴' : '') + '</button>').join('') +
      '</div>' +
      '<div class="small muted" style="margin:-6px 0 10px">⭐ 剩 ' + Pal.wallet(tab) + ' 顆星（總共拿過 ' + Store.stars(tab) + '）· 📒 ' + Store.stickers(tab).length + ' 張貼紙 · 玩過 ' + Store.played(tab).length + ' 張情境卡</div>' +
      moodWeek(tab) +
      (list.length ? list.map(r =>
        '<button class="rec" data-go="' + (r.type === 'adult-talk' ? '/adult/talk/' : '/parent/rec/') + r.id + '"><div class="row"><span>' + timeStr(r.time) + '</span><span class="badge ' + (r.level || 'normal') + '">' +
        (r.type === 'kid-scene' ? '情境練習' : r.type === 'kid-mood' ? '心情' : r.type === 'kid-help' ? '找你幫忙' : levelName[r.level] || '紀錄') + '</span></div>' +
        '<div class="sum">' + esc(r.summary || (r.kidText || '').slice(0, 40) || '（沒有內容）') + '</div></button>').join('')
        : '<p class="muted center" style="margin-top:40px">還沒有紀錄</p>') +
      '<div style="margin-top:24px">' + (Store.settings().deviceMode === 'kid' ? '<button class="btn ghost" data-go="/adult">前往大人版</button>' : '') +
      '<button class="btn ghost" id="lock">鎖定並離開</button></div></div>');
    document.getElementById('lock').onclick = () => { sessionStorage.removeItem('lz_unlock'); go('/'); };
  }
  function parentRecord(id) {
    const r = Store.records().find(x => x.id === id);
    if (!r) return go('/parent');
    r.seen = true; Store.saveRecord(r);
    const back = r.kidId ? '/parent/kid/' + r.kidId : '/parent/kid/me';
    render(top(r.kidName || '我的紀錄', back) +
      '<div class="screen"><div class="row muted small" style="margin-bottom:8px">' + timeStr(r.time) + ' · <span class="badge ' + (r.level || 'normal') + '">' + (levelName[r.level] || '') + '</span></div>' +
      (r.summary ? '<div class="notice info"><b>摘要：</b>' + esc(r.summary) + '</div>' : '') +
      (r.parentTip ? '<div class="notice privacy"><b>怎麼開口：</b>' + esc(r.parentTip) + '</div>' : '') +
      (r.summaryCard ? '<div class="label">整理的小結</div><div class="story" style="font-size:15px">' + esc(Object.values(r.summaryCard).map(v => Array.isArray(v) ? v.map(x => typeof x === 'object' ? Object.values(x).join('：') : x).join('、') : v).join('\n')).replace(/\n/g, '<br>') + '</div>' : '') +
      (r.picks ? '<div class="label">孩子的選擇</div><div class="story" style="font-size:15px">' + r.picks.map(esc).join('<br>') + '</div>' : '') +
      (r.kidText && !r.messages ? '<div class="label">孩子說的話</div><div class="story" style="font-size:15px;white-space:pre-wrap">' + esc(r.kidText) + '</div>' : '') +
      (r.messages ? '<div class="label">對話內容</div><div class="chat">' + r.messages.map(m =>
        m.role === 'user' ? '<div class="msg-user">' + esc(m.text) + '</div>' : '<div class="msg-ai"><div class="body">' + md(m.text) + '</div></div>').join('') + '</div>' : '') +
      '<div style="margin-top:24px"><button class="btn danger" id="del">刪除這則紀錄</button></div></div>');
    document.getElementById('del').onclick = () => { if (confirmBox()) { Store.deleteRecord(id); go(back); } };
  }
  let delArmed = 0;
  function confirmBox() {
    if (Date.now() - delArmed < 4000) { delArmed = 0; return true; }
    delArmed = Date.now(); toast('再按一次確認'); return false;
  }
  function parentSettings() {
    const s = Store.settings(); const kids = Store.kids();
    const hours = Array.from({ length: 24 }, (_, h) => '<option value="' + h + '"' + (h === +s.summaryHour ? ' selected' : '') + '>' + h + ':00</option>').join('');
    const seg = (id, val, opts) => '<div class="seg" id="' + id + '">' + opts.map(o => '<button data-val="' + o[0] + '" class="' + (val === o[0] ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>';
    render(top('設定', '/parent') +
      '<div class="screen">' +
      '<div class="label">這支手機給誰用</div>' + seg('deviceMode', s.deviceMode, [['kid', '孩子'], ['adult', '大人'], ['normal', '一般']]) +
      '<div class="help small muted" style="margin-top:-6px">孩子：打開就直接選孩子的名字。大人：打開就是大人版和孩子的紀錄。一般：先選小朋友或大人。</div>' +

      '<div class="label">文字</div>' +
      '<div class="field"><label>小孩版</label>' + seg('kidScript', s.kidScript, [['hans', '簡體'], ['hant', '繁體']]) + '</div>' +
      '<div class="field"><label>大人版和家長專區</label>' + seg('adultScript', s.adultScript, [['hans', '簡體'], ['hant', '繁體']]) + '</div>' +

      '<div class="label">朗讀聲音</div>' +
      '<div class="field"><label>速度</label>' + seg('speechRate', String(s.speechRate), [['0.85', '慢'], ['1', '正常'], ['1.2', '快'], ['1.4', '很快']]) + '</div>' +
      '<div class="field"><label>聲音</label><select id="voiceSel"><option value="">自動（優先台灣口音）</option>' + Voice.list().map(v => '<option value="' + esc(v.name) + '"' + (v.name === s.voiceName ? ' selected' : '') + '>' + esc(v.label) + '</option>').join('') + '</select></div>' +
      '<button class="btn" id="voiceTest" style="margin-top:4px">🔈 試聽</button>' +
      '<div class="help small muted">想要更自然順暢的聲音：iPhone「設定 → 輔助使用 → 朗讀內容 → 聲音 → 中文（台灣）」，下載「美佳（增強版）」，再回來這裡選它。</div>' +

      '<div class="label">孩子</div><div id="kids">' + kids.map((k, i) =>
        '<div class="kid-row"><span class="avatar" style="background:' + k.color + ';width:36px;height:36px;font-size:15px">' + esc(k.name.slice(0, 1)) + '</span>' +
        '<input data-kid="' + i + '" value="' + esc(k.name) + '">' +
        '<label class="py-toggle"><input type="checkbox" data-py="' + i + '"' + (k.pinyin ? ' checked' : '') + '>拼音</label>' +
        (kids.length > 1 ? '<button class="small muted" data-rm="' + i + '">移除</button>' : '') + '</div>').join('') + '</div>' +
      '<button class="btn ghost" id="addKid">＋ 新增孩子</button>' +

      '<div class="label">AI 設定</div>' +
      '<div class="field"><label>DeepSeek API 金鑰</label><input id="key" type="password" value="' + esc(s.apiKey) + '" placeholder="sk-..." autocomplete="off"><div class="help">在 platform.deepseek.com 申請，只存在這支手機上。</div></div>' +
      '<button class="btn ghost" id="testAI">測試 AI 連線</button>' +

      '<div class="label">AI 畫圖服務</div>' +
      '<div class="field"><label>後端網址</label><input id="imageEndpoint" type="url" value="' + esc(s.imageEndpoint) + '" placeholder="https://你的函數網址/generate" autocomplete="off"><div class="help">部署好後端後再填，網址要以 /generate 結尾。不要把百煉 API 金鑰填在這裡。</div></div>' +
      '<div class="field"><label>家長服務通行碼</label><input id="imageToken" type="password" value="' + esc(s.imageToken) + '" autocomplete="off"><div class="help">只存在這支手機，並須與後端的 IMAGE_ACCESS_TOKEN 相同。孩子使用的手機也要在家長專區填入同一組。</div></div>' +
      '<button class="btn ghost" id="newImageToken">產生安全通行碼</button><button class="btn ghost" id="copyImageToken" style="margin-top:8px">複製通行碼</button>' +
      '<div class="help small muted">通行碼只用來呼叫你自己的後端，不是百煉金鑰。請勿貼到公開地方；若外洩，可在後端更換並同步更新各手機。</div>' +

      '<div class="label">企業微信通知</div>' +
      '<div class="field"><label>消息推送網址（Webhook）</label><input id="hook" type="password" value="' + esc(s.webhook) + '" placeholder="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..." autocomplete="off"><div class="help">通知只會寫「誰有新紀錄」，不會寫出內容。點通知裡的連結並輸入家長密碼才看得到。</div></div>' +
      '<div class="switch"><span>開啟通知</span><input type="checkbox" id="notifyOn"' + (s.notifyOn ? ' checked' : '') + '></div>' +
      '<div class="field" style="margin-top:12px"><label>每日小結時間</label><select id="hour">' + hours + '</select><div class="help">到了這個時間之後，孩子第一次打開網站時送出。</div></div>' +
      '<button class="btn ghost" id="testHook">傳送測試通知</button>' +
      '<button class="btn ghost" id="sumNow">現在傳送今日小結</button>' +

      '<div style="margin-top:24px"><button class="btn" id="save">儲存設定</button></div>' +
      '<div class="label" style="margin-top:32px">其他</div>' +
      '<button class="btn ghost" data-go="/parent/feedback">回答回饋（' + Store.get('feedback', []).length + ' 則）</button>' +
      '<button class="btn ghost" id="chpw">更改家長密碼</button>' +
      '<button class="btn danger" id="wipe">清除這支手機上的所有資料</button>' +
      '<div class="foot-note">' + esc(C.appName) + ' 版本 ' + esc(C.version) + '</div></div>');

    app.querySelectorAll('.seg[id]').forEach(g => g.onclick = e => {
      const b = e.target.closest('[data-val]'); if (!b) return;
      g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    });
    const segVal = id => { const b = document.querySelector('#' + id + ' .on'); return b ? b.dataset.val : null; };
    function collect() {
      const k = Store.kids();
      document.querySelectorAll('[data-kid]').forEach(inp => { const v = inp.value.trim(); if (v) k[+inp.dataset.kid].name = v; });
      document.querySelectorAll('[data-py]').forEach(cb => { k[+cb.dataset.py].pinyin = cb.checked; });
      Store.setKids(k);
      Store.saveSettings(Object.assign(Store.settings(), {
        apiKey: document.getElementById('key').value.trim(), webhook: document.getElementById('hook').value.trim(),
        imageEndpoint: document.getElementById('imageEndpoint').value.trim(), imageToken: document.getElementById('imageToken').value.trim(),
        notifyOn: document.getElementById('notifyOn').checked, summaryHour: +document.getElementById('hour').value,
        deviceMode: segVal('deviceMode'), kidScript: segVal('kidScript'), adultScript: segVal('adultScript'), speechRate: +segVal('speechRate'), voiceName: document.getElementById('voiceSel').value
      }));
    }
    document.getElementById('save').onclick = () => { collect(); toast('已儲存'); parentSettings(); };
    document.getElementById('newImageToken').onclick = () => {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const binary = Array.from(bytes, value => String.fromCharCode(value)).join('');
      document.getElementById('imageToken').value = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      collect();
      toast('已產生並儲存通行碼，請複製到後端設定');
    };
    document.getElementById('copyImageToken').onclick = async () => {
      collect();
      const token = Store.settings().imageToken;
      if (!token) return toast('請先產生通行碼');
      try {
        await navigator.clipboard.writeText(token);
        toast('通行碼已複製');
      } catch (error) {
        toast('無法自動複製，請確認 Safari 的剪貼簿權限');
      }
    };
    document.getElementById('addKid').onclick = () => {
      collect(); const k = Store.kids(); const colors = ['#534AB7', '#D4537E', '#185FA5', '#BA7517'];
      k.push({ id: 'k' + Store.uid(), name: '孩子' + (k.length + 1), color: colors[k.length % colors.length], pinyin: false });
      Store.setKids(k); parentSettings();
    };
    document.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
      if (!confirmBox()) return;
      collect(); const k = Store.kids(); k.splice(+b.dataset.rm, 1); Store.setKids(k); parentSettings();
    });
    document.getElementById('testAI').onclick = async e => {
      collect(); const b = e.currentTarget; b.disabled = true;
      try { await AI.test(); toast('AI 連線成功'); } catch (err) { toast(AI.errorText(err)); }
      b.disabled = false;
    };
    document.getElementById('testHook').onclick = async () => {
      collect(); if (!Store.settings().webhook) return toast('請先填入網址');
      await Notify.post('**' + C.appName + '**\n> 測試通知。如果你看到這則訊息，就設定成功了！');
      toast('已送出，請到企業微信查看');
    };
    document.getElementById('voiceTest').onclick = () => { collect(); Voice.stop(); Voice.speak('你好，我是轉轉。今天過得怎麼樣？有什麼想跟我說的嗎？', null); };
    document.getElementById('sumNow').onclick = async () => {
      collect(); const ok = await Notify.dailyIfDue(true);
      if (ok) return toast('已送出今日小結');
      const any = Store.records().some(r => r.type && r.type.indexOf('kid') === 0);
      modal('目前沒有新的紀錄要傳送', any ? '這支手機上的孩子紀錄都已經通知過了。' : '孩子的紀錄只存在孩子用的那支手機上。請在孩子的手機打開「家長專區 → 設定」，再按一次「現在傳送今日小結」。', [{ label: '知道了', cls: 'accent' }]);
    };
    document.getElementById('chpw').onclick = () => parentSetup();
    document.getElementById('wipe').onclick = () => {
      if (!confirmBox()) return;
      Store.clearAll(); sessionStorage.clear(); toast('已清除'); go('/');
    };
  }

  // ---------- 家長在自己手機上看通知裡的紀錄 ----------
  function viewShared(token) {
    const showIt = d => {
        render(top(d.kid + ' 的紀錄', '/') +
          '<div class="screen"><div class="notice privacy"><b>這是孩子的真心話。</b>請不要直接拿著紀錄去問他，也不要轉告別人。</div>' +
          '<div class="muted small">' + timeStr(d.t) + ' · <span class="badge ' + (d.level || 'normal') + '">' + (levelName[d.level] || '') + '</span></div>' +
          (d.summary ? '<div class="notice info"><b>摘要：</b>' + esc(d.summary) + '</div>' : '') +
          (d.text ? '<div class="label">孩子說的話</div><div class="story" style="font-size:15px;white-space:pre-wrap">' + esc(d.text) + '</div>' : '') +
          (d.tip ? '<div class="notice privacy" style="margin-top:14px"><b>怎麼開口：</b>' + esc(d.tip) + '</div>' : '') +
          '<p class="small muted" style="margin-top:20px">完整對話在孩子用的手機上，可以在那邊的家長專區查看。</p></div>');
    };
    // 一次看全部：列表跟孩子手機上的家長專區一樣，並自動存到這支手機
    const showBatch = list => {
      const recs = list.map(o => ({ id: o.i, type: o.y, kidId: o.k, kidName: o.n, time: o.t, level: o.l, summary: o.s || '', parentTip: o.p || '', kidText: o.x || '', picks: o.c, mood: o.m, moodLabel: o.ml, notified: true, inSummary: true, imported: true }));
      const have = new Set(Store.records().map(r => r.id));
      let added = 0;
      recs.slice().sort((a, b) => a.time - b.time).forEach(r => { if (r.id && !have.has(r.id)) { Store.saveRecord(r); added++; } });
      const names = [...new Set(recs.map(r => r.kidName))];
      let tab = names[0];
      const draw = () => {
        const list2 = recs.filter(r => r.kidName === tab).sort((a, b) => b.time - a.time);
        render(top('孩子的紀錄', '/') +
          '<div class="screen"><div class="notice privacy"><b>這是孩子的真心話。</b>請不要直接拿著紀錄去問他，也不要轉告別人。用自然的方式關心，他才會願意繼續說。</div>' +
          (names.length > 1 ? '<div class="seg">' + names.map(n => '<button class="' + (n === tab ? 'on' : '') + '" data-tab="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>' : '') +
          '<div class="small muted" style="margin:-4px 0 10px">共 ' + list2.length + ' 則' + (added ? ' · 已存到這支手機，之後在「家長專區」也看得到' : ' · 這支手機已經存過了') + '</div>' +
          list2.map((r, i) => '<details class="rec rec-open"><summary><div class="row"><span>' + timeStr(r.time) + '</span><span class="badge ' + (r.level || 'normal') + '">' +
            (r.type === 'kid-scene' ? '情境練習' : r.type === 'kid-mood' ? '心情' : r.type === 'kid-help' ? '找你幫忙' : levelName[r.level] || '紀錄') + '</span></div>' +
            '<div class="sum">' + esc(r.summary || (r.kidText || '').slice(0, 40) || '（沒有內容）') + '</div></summary>' +
            (r.parentTip ? '<div class="notice privacy" style="margin-top:10px"><b>怎麼開口：</b>' + esc(r.parentTip) + '</div>' : '') +
            (r.picks ? '<div class="label">孩子的選擇</div><div class="small">' + r.picks.map(esc).join('<br>') + '</div>' : '') +
            (r.kidText ? '<div class="label">孩子說的話</div><div class="small" style="white-space:pre-wrap">' + esc(r.kidText) + '</div>' : '') +
            '</details>').join('') +
          '<p class="small muted" style="margin-top:16px">點一則可以展開看詳細。完整的對話內容在孩子用的手機上。</p>' +
          '<button class="btn" data-go="/parent">到家長專區</button></div>');
        app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
      };
      draw();
    };
    pinPad('查看紀錄', async v => {
      try { const d = await Secure.open(token, v); if (d.batch) showBatch(d.batch); else showIt(d); return true; } catch (e) { return false; }
    }, null, true);
  }

  // ---------- 路由 ----------
  function route() {
    if (guard && location.hash !== guard.hash && guard.needs()) {
      const dest = location.hash.replace(/^#/, '') || '/';
      history.replaceState(null, '', guard.hash);
      guard.show(dest); return;
    }
    const raw = location.hash.replace(/^#/, '') || '/';
    const [path, query] = raw.split('?');
    const p = path.split('/').filter(Boolean);
    const isProtected = p[0] === 'parent' || (p[0] === 'adult' && (p[1] === 'history' || (p[1] === 'talk' && p[2])));
    if (!isProtected) sessionStorage.removeItem('lz_unlock');
    if (p[0] === 'view') { const m = (query || '').match(/d=([^&]+)/); return m ? viewShared(m[1]) : home(); }
    if (p[0] === 'about') return about();
    if (p[0] === 'kid') {
      if (!p[1]) return kidPick();
      const kid = Store.kid(p[1]); if (!kid) return kidPick();
      if (!p[2]) return kidHome(kid);
      if (p[2] === 'create') return p[3]
        ? promptPractice(kid, p[3] === 'pal' ? 'pal' : 'picture', /lang=en/.test(query || '') ? 'en' : 'zh', '')
        : promptWorkshop(kid);
      if (p[2] === 'scenes') return sceneList('kid', kid);
      if (p[2] === 'scene') return scenePlay('kid', kid, p[3]);
      if (p[2] === 'talk') return talk('kid', kid);
      if (p[2] === 'help') return kidHelp(kid);
      if (p[2] === 'stickers') return stickerBook(kid);
      if (p[2] === 'pal') return Pal.get(kid.id) ? palPage(kid) : palSet(kid);
      if (p[2] === 'shop') return shopPage(kid);
      if (p[2] === 'rules') return kidRules(kid);
      if (p[2] === 'palset') return palSet(kid, /from=pal/.test(query || ''));
      return kidHome(kid);
    }
    if (p[0] === 'adult') {
      if (p[1] === 'scenes') return sceneList('adult');
      if (p[1] === 'scene') return scenePlay('adult', null, p[2]);
      if (p[1] === 'talk' && p[2]) return gated(() => talk('adult', null, p[2]));
      if (p[1] === 'talk') return talk('adult');
      if (p[1] === 'history') return gated(adultHistory);
      if (p[1] === 'pal') return adultPal();
      return adultHome();
    }
    if (p[0] === 'parent') {
      if (p[1] === 'kid') return parent('dash', p[2]);
      return parent(p[1], p[2]);
    }
    return home();
  }
  window.addEventListener('hashchange', route);
  if (window.speechSynthesis) speechSynthesis.getVoices();
  route();
  Notify.dailyIfDue();
})();
