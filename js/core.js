// =============================================================
// 核心功能：資料儲存、加密、語音、通知
// 之後要改成雲端後台，只需要改 Store 和 Notify 這兩塊。
// =============================================================

// ---------- 資料儲存（目前存在這支手機） ----------
window.Store = (function () {
  const P = 'lz_';
  function get(k, d) {
    try { const v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
  }
  function set(k, v) {
    try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function del(k) { try { localStorage.removeItem(P + k); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  return {
    get, set, del, uid,
    kids() { return get('kids', CONFIG.defaultKids); },
    setKids(v) { set('kids', v); },
    kid(id) { return this.kids().find(k => k.id === id); },
    settings() {
      return Object.assign({ apiKey: '', webhook: '', summaryHour: CONFIG.summaryHour, notifyOn: true,
        kidScript: 'hans', adultScript: 'hant', deviceMode: 'normal', speechRate: 1, voiceName: '',
        imageEndpoint: '', imageToken: '' }, get('settings', {}));
    },
    saveSettings(s) { set('settings', s); },
    records() { return get('records', []); },
    saveRecord(r) {
      const all = this.records();
      const i = all.findIndex(x => x.id === r.id);
      if (i >= 0) all[i] = r; else all.unshift(r);
      set('records', all.slice(0, 500));
    },
    deleteRecord(id) { set('records', this.records().filter(r => r.id !== id)); },
    stars(kidId) { return get('stars_' + kidId, 0); },
    // 加星星；每集滿 10 顆送一張特別貼紙，回傳 { stars, special }
    addStars(kidId, n) {
      const before = this.stars(kidId), v = before + n; set('stars_' + kidId, v);
      let special = null;
      if (Math.floor(v / 10) > Math.floor(before / 10)) special = this.addSticker(kidId, 'special');
      return { stars: v, special };
    },
    stickers(kidId) { return get('stickers_' + kidId, []); },
    addSticker(kidId, kind) {
      const have = this.stickers(kidId);
      let list = STICKERS[kind], book = 0, done = null;
      // 一般貼紙按冊收集：這一冊集滿了才換下一冊
      if (kind === 'normal' && window.STICKER_BOOKS) {
        const has = (b, s) => have.some(h => h.s === s && h.kind === 'normal' && (h.book || 1) === b.id);
        let bi = STICKER_BOOKS.findIndex(b => b.normal.some(s => !has(b, s)));
        if (bi < 0) bi = STICKER_BOOKS.length - 1;
        const b = STICKER_BOOKS[bi]; book = b.id;
        list = b.normal.filter(s => !has(b, s));
        if (!list.length) list = b.normal;
        else if (list.length === 1) done = b;
      } else {
        const pool = list.filter(s => !have.some(h => h.s === s && h.kind === kind));
        if (pool.length) list = pool;
      }
      const s = list[Math.floor(Math.random() * list.length)];
      have.push(book ? { s, kind, book, time: Date.now() } : { s, kind, time: Date.now() }); set('stickers_' + kidId, have);
      this._bookDone = done;
      return s;
    },
    played(kidId) { return get('played_' + kidId, []); },
    markPlayed(kidId, sid) { const p = this.played(kidId); if (!p.includes(sid)) { p.push(sid); set('played_' + kidId, p); } },
    clearAll() {
      Object.keys(localStorage).filter(k => k.indexOf(P) === 0).forEach(k => localStorage.removeItem(k));
    }
  };
})();


// ---------- 文字：繁體／簡體、拼音 ----------
window.Lang = (function () {
  const D = window.ZH_DATA || { t2s: '', t2sp: {}, py: {}, pyp: {} };
  const T2S = {}; { const a = Array.from(D.t2s); for (let i = 0; i + 1 < a.length; i += 2) T2S[a[i]] = a[i + 1]; }
  const PY = {}; Object.keys(D.py).forEach(r => { for (const c of D.py[r]) PY[c] = r; });
  const TP = Object.keys(D.t2sp).sort((a, b) => b.length - a.length);
  const CJK = /[㐀-鿿]/;
  let zone = 'adult', kidPinyin = false;

  function script() { const s = Store.settings(); return zone === 'kid' ? s.kidScript : s.adultScript; }
  function conv(text) {
    if (!text || script() !== 'hans') return text;
    let t = String(text);
    for (const p of TP) if (t.indexOf(p) >= 0) t = t.split(p).join(D.t2sp[p]);
    let out = ''; for (const c of t) out += T2S[c] || c; return out;
  }
  function pinyinFrag(text) {
    const frag = document.createDocumentFragment();
    const chars = Array.from(text); let buf = '';
    const flush = () => { if (buf) { frag.appendChild(document.createTextNode(buf)); buf = ''; } };
    for (let i = 0; i < chars.length;) {
      if (!CJK.test(chars[i])) { buf += chars[i++]; continue; }
      flush();
      let reads = null, len = 1;
      for (let L = 3; L >= 2; L--) {
        const w = chars.slice(i, i + L).join('');
        if (w.length === L && D.pyp[w]) { reads = D.pyp[w].split(' '); len = L; break; }
      }
      for (let k = 0; k < len; k++) {
        const c = chars[i + k], r = reads ? reads[k] : PY[c] || PY[T2S[c]] || '';
        const ruby = document.createElement('ruby'); ruby.textContent = c;
        const rt = document.createElement('rt'); rt.textContent = r; ruby.appendChild(rt);
        frag.appendChild(ruby);
      }
      i += len;
    }
    flush(); return frag;
  }
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, RT: 1, RUBY: 1, svg: 1, SVG: 1 };
  function localize(root) {
    if (!root) return;
    const hans = script() === 'hans', py = zone === 'kid' && kidPinyin;
    if (!hans && !py) return;
    if (root.nodeType === 1) {
      root.querySelectorAll && root.querySelectorAll('[placeholder]').forEach(el => {
        const v = conv(el.getAttribute('placeholder')); if (v !== el.getAttribute('placeholder')) el.setAttribute('placeholder', v);
      });
    }
    const nodes = [];
    if (root.nodeType === 3) nodes.push(root);
    else {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          for (let p = n.parentNode; p && p !== document.body; p = p.parentNode) {
            if (SKIP[p.nodeName] || (p.classList && (p.classList.contains('lzpy') || p.classList.contains('no-py')))) return NodeFilter.FILTER_REJECT;
          }
          return CJK.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });
      while (w.nextNode()) nodes.push(w.currentNode);
    }
    nodes.forEach(n => {
      if (!n.parentNode) return;
      const t = conv(n.nodeValue);
      if (py) {
        const span = document.createElement('span'); span.className = 'lzpy';
        span.appendChild(pinyinFrag(t)); n.parentNode.replaceChild(span, n);
      } else if (t !== n.nodeValue) n.nodeValue = t;
    });
  }
  return {
    conv, localize,
    setZone(z, pinyin) { zone = z; kidPinyin = !!pinyin; document.body.dataset.zone = z; document.body.classList.toggle('pinyin', z === 'kid' && !!pinyin); },
    zone() { return zone; },
    script,
    speechLang() { return script() === 'hans' ? 'zh-CN' : 'zh-TW'; },
    observe(el) {
      new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
        if (n.nodeType === 1 && n.classList.contains('lzpy')) return;
        if (n.nodeType === 3 && n.parentNode && n.parentNode.closest && n.parentNode.closest('.lzpy,textarea,rt')) return;
        localize(n);
      }))).observe(el, { childList: true, subtree: true });
    }
  };
})();

// ---------- 加密（家長密碼保護紀錄） ----------
window.Secure = (function () {
  const enc = new TextEncoder(), dec = new TextDecoder();
  function b64(buf) {
    let s = ''; const b = new Uint8Array(buf);
    for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    const s = atob(str); const b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }
  async function pbkdf2(password, salt, bits) {
    const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, base, bits));
  }
  async function compress(bytes) {
    if (typeof CompressionStream === 'undefined') return { data: bytes, z: 0 };
    const cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return { data: new Uint8Array(await new Response(cs).arrayBuffer()), z: 1 };
  }
  async function decompress(bytes) {
    const ds = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(ds).arrayBuffer());
  }

  return {
    available() { return !!(window.crypto && crypto.subtle); },
    hasPassword() { return !!Store.get('pw', null); },
    // 設定密碼：存驗證用雜湊，以及加密用的金鑰（不存密碼本身）
    async setPassword(pw) {
      const vSalt = crypto.getRandomValues(new Uint8Array(16));
      const kSalt = crypto.getRandomValues(new Uint8Array(16));
      const hash = await pbkdf2(pw, vSalt, 256);
      const key = await pbkdf2(pw, kSalt, 256);
      Store.set('pw', { s: b64(vSalt), h: b64(hash), ks: b64(kSalt), k: b64(key), len: pw.length });
    },
    async check(pw) {
      const p = Store.get('pw', null); if (!p) return false;
      const hash = await pbkdf2(pw, unb64(p.s), 256);
      const ok = b64(hash) === p.h;
      if (ok && !p.len) { p.len = pw.length; Store.set('pw', p); }
      return ok;
    },
    pinLength() { const p = Store.get('pw', null); return p && p.len ? p.len : 0; },
    // 用這支手機存的金鑰加密，產生可放進連結的字串
    async seal(obj) {
      const p = Store.get('pw', null); if (!p) return null;
      const key = await crypto.subtle.importKey('raw', unb64(p.k), 'AES-GCM', false, ['encrypt']);
      const c = await compress(enc.encode(JSON.stringify(obj)));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, c.data));
      return c.z + '.' + p.ks + '.' + b64(iv) + '.' + b64(ct);
    },
    // 在家長自己的手機上，用密碼解開
    async open(token, pw) {
      const [z, ks, iv, ct] = token.split('.');
      const raw = await pbkdf2(pw, unb64(ks), 256);
      const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      let pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct)));
      if (z === '1') pt = await decompress(pt);
      return JSON.parse(dec.decode(pt));
    }
  };
})();

// ---------- 語音：只有按了才念，絕不自動播放 ----------
window.Voice = (function () {
  let current = null, queue = [], token = 0;
  function zhVoices() { return 'speechSynthesis' in window ? speechSynthesis.getVoices().filter(v => /^zh|^cmn|^yue/i.test(v.lang)) : []; }
  function score(v) {
    let n = 0; const L = v.lang.replace('_', '-');
    if (/zh-TW|zh-Hant/i.test(L)) n += 100;          // 台灣口音優先
    if (/premium|enhanced|增強|高品質|natural/i.test(v.name)) n += 50; // 增強版比較順
    if (/meijia|美佳/i.test(v.name)) n += 20;
    if (/zh-CN/i.test(L)) n += 10;
    if (/yue|HK/i.test(L)) n -= 30;
    return n;
  }
  function pickVoice() {
    const vs = zhVoices(), want = Store.settings().voiceName;
    if (want) { const v = vs.find(v => v.name === want); if (v) return v; }
    return vs.sort((a, b) => score(b) - score(a))[0] || null;
  }
  // 拆成一句一句念，iPhone 念長段落比較不會卡
  function chunks(text) {
    const parts = text.replace(/\s*\n+\s*/g, '。').match(/[^。！？!?；;]+[。！？!?；;]*/g) || [text];
    const out = []; let buf = '';
    parts.forEach(p => { if ((buf + p).length > 60 && buf) { out.push(buf); buf = p; } else buf += p; });
    if (buf.trim()) out.push(buf);
    return out.filter(t => t.replace(/[。！？!?；;，,\s]/g, ''));
  }
  return {
    canSpeak: 'speechSynthesis' in window,
    canListen: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
    list() {
      return zhVoices().sort((a, b) => score(b) - score(a)).map(v => ({ name: v.name,
        label: v.name + '（' + (/TW|Hant/i.test(v.lang) ? '台灣' : /HK|yue/i.test(v.lang) ? '粵語' : '普通話') + '）' }));
    },
    speak(text, btn) {
      if (!this.canSpeak) return;
      if (btn && current === btn) { this.stop(); return; }
      this.stop();
      const my = ++token, s = Store.settings(), v = pickVoice();
      queue = chunks(Lang.conv(text).replace(/[*#>`_]/g, ''));
      current = btn; if (btn) btn.classList.add('playing');
      const done = () => { if (my !== token) return; if (btn) btn.classList.remove('playing'); current = null; };
      const nextOne = () => {
        if (my !== token) return;
        const t = queue.shift(); if (!t) return done();
        const u = new SpeechSynthesisUtterance(t);
        u.lang = v ? v.lang : 'zh-TW'; if (v) u.voice = v;
        u.rate = +s.speechRate || 1;
        u.onend = nextOne; u.onerror = done;
        speechSynthesis.speak(u);
      };
      nextOne();
    },
    stop() {
      token++; queue = [];
      if (this.canSpeak) speechSynthesis.cancel();
      document.querySelectorAll('.speak.playing').forEach(b => b.classList.remove('playing'));
      current = null;
    },
    listen(onText, onEnd) {
      const R = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!R) return null;
      const r = new R(); r.lang = Lang.speechLang(); r.interimResults = true; r.continuous = false;
      let finalText = '';
      r.onresult = e => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) finalText += e.results[i][0].transcript; else interim += e.results[i][0].transcript;
        }
        onText(finalText, interim);
      };
      r.onerror = () => onEnd(true);
      r.onend = () => onEnd(false);
      try { r.start(); } catch (e) { onEnd(true); return null; }
      return r;
    }
  };
})();

// ---------- 通知：企業微信消息推送 ----------
window.Notify = (function () {
  const LIMIT = 3800; // 企業微信 markdown 上限約 4096 位元組
  function bytes(s) { return new TextEncoder().encode(s).length; }
  async function post(content) {
    const s = Store.settings();
    if (!s.webhook || !s.notifyOn) return false;
    try {
      // 用 no-cors 從網頁直接送出（不讀取回應）
      await fetch(s.webhook, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ msgtype: 'markdown', markdown: { content } }) });
      return true;
    } catch (e) { return false; }
  }
  async function linkFor(record) {
    const token = await Secure.seal({
      kid: record.kidName, t: record.time, level: record.level, summary: record.summary || '',
      tip: record.parentTip || '', text: (record.kidText || '').slice(0, 500)
    });
    if (!token) return null;
    return location.origin + location.pathname + '#/view?d=' + token;
  }
  // 打包成一份精簡紀錄，放進「一次看全部」的連結
  function pack(r) {
    const o = { i: r.id, y: r.type, k: r.kidId, n: r.kidName, t: r.time, l: r.level || 'normal' };
    if (r.summary) o.s = r.summary;
    if (r.parentTip) o.p = r.parentTip;
    const said = r.messages ? r.messages.filter(m => m.role === 'user').map(m => m.text).join('\n') : (r.kidText || '');
    if (said) o.x = said.slice(0, 160);
    if (r.picks) o.c = r.picks.slice(0, 4).map(x => String(x).slice(0, 40));
    if (r.mood) { o.m = r.mood; o.ml = r.moodLabel; }
    return o;
  }
  async function batchLink(list) {
    const token = await Secure.seal({ batch: list.map(pack) });
    return token ? location.origin + location.pathname + '#/view?d=' + token : null;
  }
  function timeStr(t) {
    const d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  return {
    post,
    // 第 1 級：立刻通知
    async urgent(record) {
      const link = await linkFor(record);
      let c = '**【需要關心】' + record.kidName + ' 有一則新紀錄**\n> ' + timeStr(record.time);
      if (link) c += '\n[點這裡查看（需要家長密碼）](' + link + ')';
      const ok = await post(c);
      if (ok) { record.notified = true; Store.saveRecord(record); }
      return ok;
    },
    async helpButton(kidName) {
      return post('**【找你幫忙】' + kidName + ' 按了「找爸爸媽媽幫忙」**\n> 他現在可能想跟你聊聊。');
    },
    // 第 2 級：每日摘要（打開網站時檢查，到了設定時間就送）
    async dailyIfDue(force) {
      const s = Store.settings();
      if (!s.webhook || !s.notifyOn) return false;
      const now = new Date(); const today = now.toDateString();
      const pending = Store.records().filter(r => (r.type === 'kid-talk' || r.type === 'kid-scene' || r.type === 'kid-mood') && !r.notified && !r.inSummary);
      // 前一天漏送的紀錄：隔天第一次打開就補送，不用等到設定時間
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const overdue = pending.some(r => r.time < start);
      if (!force && !overdue && (now.getHours() < s.summaryHour || Store.get('lastSummary', '') === today)) return false;
      if (!pending.length) { if (!force && now.getHours() >= s.summaryHour) Store.set('lastSummary', today); return false; }
      // 盡量把所有紀錄放進同一個連結；太長才分成幾份
      const title = overdue ? '小結（含之前漏送的）' : '今日小結';
      const build = async (list) => {
        const counts = {};
        list.forEach(r => { counts[r.kidName] = (counts[r.kidName] || 0) + 1; });
        const link = await batchLink(list);
        // 每個孩子今天的心情放在最上面
        const moods = {};
        list.filter(r => r.type === 'kid-mood').forEach(r => { (moods[r.kidName] = moods[r.kidName] || []).push(r.moodLabel || ''); });
        const moodLine = Object.keys(moods).map(n => n + ' 心情：' + moods[n].join('、')).join('\n> ');
        return '**' + title + '**\n> ' + Object.keys(counts).map(n => n + ' ' + counts[n] + ' 則').join('，') + (moodLine ? '\n> ' + moodLine : '') +
          '\n\n[📖 點這裡一次看全部（需要家長密碼）](' + link + ')';
      };
      const groups = []; let cur = [];
      for (const r of pending) {
        const tryList = cur.concat([r]);
        if (cur.length && bytes(await build(tryList)) > LIMIT) { groups.push(cur); cur = [r]; } else cur = tryList;
      }
      if (cur.length) groups.push(cur);
      const msgs = [];
      for (let g = 0; g < groups.length; g++) {
        let m = await build(groups[g]);
        if (groups.length > 1) m = m.replace('**' + title + '**', '**' + title + '（第 ' + (g + 1) + '/' + groups.length + ' 份）**');
        msgs.push(m);
      }
      let ok = true;
      for (const m of msgs) ok = (await post(m)) && ok;
      if (ok) {
        pending.forEach(r => { r.inSummary = true; Store.saveRecord(r); });
        Store.set('lastSummary', today);
      }
      return ok;
    }
  };
})();
