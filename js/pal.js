// =============================================================
// 小夥伴：在小孩版畫面下方走來走去的火柴人或小貓
// 開心的時候才會出現笑臉；開心次數累積起來可以解鎖配件
// =============================================================
window.Pal = (function () {
  const STICK_COLORS = [
    ['black', '黑色', '#2C2C2A'], ['blue', '藍色', '#185FA5'], ['orange', '橘色', '#D85A30'], ['brown', '咖啡色', '#8A5A33'],
    ['red', '紅色', '#E24B4A'], ['purple', '紫色', '#7F77DD'], ['yellow', '黃色', '#EF9F27'], ['green', '綠色', '#1D9E75'], ['pink', '粉紅色', '#D4537E']
  ];
  const CAT_COLORS = [['white', '白貓'], ['brown', '咖啡貓'], ['calico', '三花貓']];
  const HAMSTER_COLORS = [['white', '白倉鼠'], ['stripe', '三線倉鼠'], ['golden', '黃金倉鼠']];
  const RAT_COLORS = [['grey', '大灰鼠']];
  const TYPES = [['stick', '火柴人'], ['cat', '小貓'], ['hamster', '倉鼠'], ['rat', '大老鼠']];
  const COLORS = { cat: CAT_COLORS, hamster: HAMSTER_COLORS, rat: RAT_COLORS };
  const DEFAULT_COLOR = { stick: 'blue', cat: 'white', hamster: 'golden', rat: 'grey' };
  function isAnimal(p) { return !!p && p.type !== 'stick'; }
  const ITEMS = [
    { id: 'scarf', name: '圍巾', need: 3, slot: 'neck', icon: '🧣' },
    { id: 'hat', name: '派對帽', need: 6, slot: 'head', icon: '🎉' },
    { id: 'bow', name: '蝴蝶結', need: 10, slot: 'head', icon: '🎀' },
    { id: 'crown', name: '皇冠', need: 15, slot: 'head', icon: '👑' },
    { id: 'shades', name: '酷墨鏡', need: 20, slot: 'face', icon: '🕶️' },
    { id: 'wings', name: '小翅膀', need: 25, slot: 'wings', icon: '🪽' }
  ];
  // 星星商店：用星星買（不影響特別貼紙的計算）
  const SHOP = [
    { id: 'bowtie', name: '領結', price: 50, slot: 'neck', icon: '🎗️' },
    { id: 'flower', name: '小花', price: 60, slot: 'head', icon: '🌸' },
    { id: 'wizard', name: '魔法帽', price: 80, slot: 'head', icon: '🧙' },
    { id: 'helmet', name: '太空頭盔', price: 100, slot: 'head', icon: '👨‍🚀' },
    { id: 'dinohat', name: '恐龍帽', price: 120, slot: 'head', icon: '🦖' },
    { id: 'cape', name: '超人披風', price: 150, slot: 'cape', icon: '🦸' }
  ];
  // 免費裝備（一開始就能穿）；cat/stick 標示只給某種夥伴
  const FREE = [
    { id: 'cap', name: '棒球帽', slot: 'head', icon: '🧢' },
    { id: 'bag', name: '小書包', slot: 'back', icon: '🎒' },
    { id: 'pants', name: '短褲', slot: 'legs', icon: '🩳', only: 'stick' },
    { id: 'bell', name: '鈴鐺項圈', slot: 'neck', icon: '🔔', only: 'animal' },
    { id: 'glasses', name: '圓眼鏡', slot: 'face', icon: '👓' }
  ];
  const ALL = FREE.concat(ITEMS, SHOP);
  function fits(it, p) { return !it.only || it.only === p.type || (it.only === 'animal' && isAnimal(p)); }
  function freeFor(p) { return FREE.filter(it => fits(it, p)); }
  function fixWear(p) { const w = p.wear || {}; Object.keys(w).forEach(k => { const it = ALL.find(x => x.id === w[k]); if (it && !fits(it, p)) w[k] = ''; }); p.wear = w; return p; }

  // ---------- 心情：每天從「有點沒精神」開始，陪它就會升級，不會往下扣 ----------
  function today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function level(p) { return p.moodDay === today() ? Math.min(2, p.mood || 0) : 0; }
  const MOODS = [
    { name: '有點沒精神', icon: '😐', face: 'tired', short: '它有點悶悶的，去看看它吧', say: ['我有點悶悶的，陪我玩一下好嗎？', '今天還沒有人陪我…', '我有點口渴了'] },
    { name: '還不錯', icon: '🙂', face: 'blank', short: '它今天還不錯喔', say: ['今天還不錯喔！', '謝謝你來看我', '再陪我一下下'] },
    { name: '很開心', icon: '😄', face: 'happy', short: '它今天很開心！', say: ['謝謝你陪我！我好開心！', '你是最棒的朋友！', '今天好快樂～'] }
  ];
  // 可以花的星星 = 總共拿到的 − 商店花掉的
  function wallet(kidId) { return Store.stars(kidId) - (Store.get('spent_' + kidId, 0) || 0); }
  function buy(kidId, id) {
    const it = SHOP.find(x => x.id === id), p = get(kidId);
    if (!it || !p) return false;
    p.owned = p.owned || [];
    if (p.owned.includes(id) || wallet(kidId) < it.price) return false;
    Store.set('spent_' + kidId, (Store.get('spent_' + kidId, 0) || 0) + it.price);
    p.owned.push(id); p.wear = p.wear || {}; p.wear[it.slot] = id; save(kidId, p);
    return true;
  }
  function moodInfo(p) { const l = level(p), m = MOODS[l]; return { level: l, name: m.name, icon: m.icon, face: m.face, short: m.short, say: m.say[Math.floor(Math.random() * m.say.length)] }; }
  function bump(p) { const l = level(p); p.moodDay = today(); p.mood = Math.min(2, l + 1); }
  function drankToday(p) { return p.drankDay === today(); }
  function drink(kidId) { const p = get(kidId); if (!p || drankToday(p)) return; p.drankDay = today(); bump(p); save(kidId, p); }
  function face(p) { return calm ? 'blank' : moodInfo(p).face; }
  let calm = false; // 大人版：安靜陪伴，不爬牆、不翻跟斗
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const BG = 'var(--bg)', INK = '#2C2C2A';

  function get(kidId) { return Store.get('pal_' + kidId, null); }
  function save(kidId, p) { Store.set('pal_' + kidId, p); }
  function stickColor(id) { return (STICK_COLORS.find(c => c[0] === id) || STICK_COLORS[0])[2]; }

  // ---------- 配件 ----------
  function wear(p, head, neck, eyesAt, bagAt) {
    let s = '';
    const w = p.wear || {};
    if (w.neck === 'scarf') {
      s += '<path d="M' + (neck[0] - 11) + ' ' + neck[1] + ' Q' + neck[0] + ' ' + (neck[1] + 6) + ' ' + (neck[0] + 11) + ' ' + neck[1] + '" fill="none" stroke="#E24B4A" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M' + (neck[0] + 5) + ' ' + (neck[1] + 3) + ' l3 11" stroke="#E24B4A" stroke-width="4" stroke-linecap="round"/>';
    }
    const [hx, hy] = head;
    const eyes = eyesAt || [[24, 17], [36, 17]];
    if (w.cape === 'cape') { const cp = isAnimal(p) ? '<path d="M36 34 L70 36 L76 58 L40 56 Z" fill="#E24B4A" stroke="#A32D2D" stroke-width="1"/>' : '<path d="M27 37 L33 37 L52 66 L42 72 Z" fill="#E24B4A" stroke="#A32D2D" stroke-width="1"/>'; s = cp + s; }
    if (w.wings === 'wings') { const [wx, wy] = isAnimal(p) ? [50, 34] : [30, 46];
      s = '<g opacity=".9"><path d="M' + wx + ' ' + wy + ' Q' + (wx - 20) + ' ' + (wy - 16) + ' ' + (wx - 16) + ' ' + (wy + 4) + ' Z" fill="#B5D4F4" stroke="#378ADD" stroke-width="1.2"/><path d="M' + wx + ' ' + wy + ' Q' + (wx + 20) + ' ' + (wy - 16) + ' ' + (wx + 16) + ' ' + (wy + 4) + ' Z" fill="#B5D4F4" stroke="#378ADD" stroke-width="1.2"/></g>' + s; }
    if (w.face === 'glasses' || w.face === 'shades') { const f = w.face === 'shades' ? '#2C2C2A' : 'none';
      s += eyes.map(e => '<circle cx="' + e[0] + '" cy="' + e[1] + '" r="4.6" fill="' + f + '" stroke="#2C2C2A" stroke-width="1.6"/>').join('') + '<path d="M' + (eyes[0][0] + 4.6) + ' ' + eyes[0][1] + ' L' + (eyes[1][0] - 4.6) + ' ' + eyes[1][1] + '" stroke="#2C2C2A" stroke-width="1.6"/>'; }
    if (w.legs === 'pants' && !isAnimal(p)) s += '<path d="M23 64 L37 64 L40 79 L33 79 L30 70 L27 79 L20 79 Z" fill="#378ADD"/>';
    if (w.back === 'bag') s += isAnimal(p)
      ? '<rect x="44" y="' + (bagAt || 27) + '" width="16" height="13" rx="4" fill="#D85A30"/><rect x="48" y="' + ((bagAt || 27) + 4) + '" width="8" height="4" rx="1.5" fill="#F0997B"/>'
      : '<rect x="33" y="40" width="12" height="15" rx="3" fill="#D85A30"/><rect x="35" y="45" width="8" height="4" rx="1.5" fill="#F0997B"/><path d="M33 42 L30 40" stroke="#993C1D" stroke-width="2" stroke-linecap="round"/>';
    if (w.neck === 'bell') s += '<path d="M' + (neck[0] - 12) + ' ' + (neck[1] - 4) + ' Q' + neck[0] + ' ' + (neck[1] + 4) + ' ' + (neck[0] + 4) + ' ' + (neck[1] - 6) + '" fill="none" stroke="#E24B4A" stroke-width="3" stroke-linecap="round"/><circle cx="' + (neck[0] - 3) + '" cy="' + (neck[1] + 2) + '" r="3.5" fill="#EF9F27" stroke="#BA7517" stroke-width="1"/>';
    if (w.head === 'cap') s += '<path d="M' + (hx - 13) + ' ' + (hy + 9) + ' Q' + (hx - 12) + ' ' + (hy - 6) + ' ' + hx + ' ' + (hy - 6) + ' Q' + (hx + 12) + ' ' + (hy - 6) + ' ' + (hx + 13) + ' ' + (hy + 9) + ' Z" fill="#185FA5"/><path d="M' + (hx + 6) + ' ' + (hy + 9) + ' L' + (hx + 22) + ' ' + (hy + 10) + '" stroke="#0C447C" stroke-width="3.5" stroke-linecap="round"/>';
    if (w.head === 'hat') s += '<path d="M' + (hx - 9) + ' ' + (hy + 2) + ' L' + hx + ' ' + (hy - 18) + ' L' + (hx + 9) + ' ' + (hy + 2) + ' Z" fill="#7F77DD"/><circle cx="' + hx + '" cy="' + (hy - 19) + '" r="3" fill="#EF9F27"/><circle cx="' + (hx - 2) + '" cy="' + (hy - 6) + '" r="1.6" fill="#fff"/><circle cx="' + (hx + 3) + '" cy="' + (hy - 1) + '" r="1.6" fill="#fff"/>';
    if (w.neck === 'bowtie') s += '<g transform="translate(' + neck[0] + ' ' + (neck[1] + 1) + ')"><path d="M0 0 L-7 -5 L-7 5 Z M0 0 L7 -5 L7 5 Z" fill="#185FA5"/><circle r="2.2" fill="#378ADD"/></g>';
    if (w.head === 'flower') s += '<g transform="translate(' + (hx + 9) + ' ' + (hy + 3) + ')">' + [0, 72, 144, 216, 288].map(a => '<circle cx="' + (4 * Math.cos(a * Math.PI / 180)).toFixed(1) + '" cy="' + (4 * Math.sin(a * Math.PI / 180)).toFixed(1) + '" r="3" fill="#ED93B1"/>').join('') + '<circle r="2.4" fill="#EF9F27"/></g>';
    if (w.head === 'wizard') s += '<path d="M' + (hx - 14) + ' ' + (hy + 4) + ' L' + (hx + 14) + ' ' + (hy + 4) + ' L' + (hx + 3) + ' ' + (hy - 22) + ' Z" fill="#3C3489"/><rect x="' + (hx - 16) + '" y="' + (hy + 2) + '" width="32" height="4" rx="2" fill="#534AB7"/><circle cx="' + (hx + 1) + '" cy="' + (hy - 8) + '" r="2" fill="#FAC775"/><circle cx="' + (hx - 4) + '" cy="' + (hy - 1) + '" r="1.4" fill="#FAC775"/>';
    if (w.head === 'helmet') s += '<circle cx="' + hx + '" cy="' + (hy + 15) + '" r="19" fill="#B5D4F4" fill-opacity=".35" stroke="#378ADD" stroke-width="2"/><path d="M' + (hx - 12) + ' ' + (hy + 3) + ' Q' + hx + ' ' + (hy - 3) + ' ' + (hx + 12) + ' ' + (hy + 3) + '" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="' + hx + '" cy="' + (hy - 5) + '" r="2" fill="#E24B4A"/>';
    if (w.head === 'dinohat') s += '<path d="M' + (hx - 14) + ' ' + (hy + 8) + ' Q' + (hx - 14) + ' ' + (hy - 6) + ' ' + hx + ' ' + (hy - 6) + ' Q' + (hx + 14) + ' ' + (hy - 6) + ' ' + (hx + 14) + ' ' + (hy + 8) + ' Z" fill="#639922"/><path d="M' + (hx - 9) + ' ' + (hy - 3) + ' l3 -7 l3 6 l3 -8 l3 8 l3 -7 l3 7" fill="#97C459" stroke="#3B6D11" stroke-width="1" stroke-linejoin="round"/><circle cx="' + (hx - 6) + '" cy="' + (hy + 2) + '" r="1.6" fill="#fff"/><circle cx="' + (hx + 6) + '" cy="' + (hy + 2) + '" r="1.6" fill="#fff"/>';
    if (w.head === 'crown') s += '<path d="M' + (hx - 11) + ' ' + (hy + 2) + ' L' + (hx - 11) + ' ' + (hy - 9) + ' L' + (hx - 5) + ' ' + (hy - 3) + ' L' + hx + ' ' + (hy - 12) + ' L' + (hx + 5) + ' ' + (hy - 3) + ' L' + (hx + 11) + ' ' + (hy - 9) + ' L' + (hx + 11) + ' ' + (hy + 2) + ' Z" fill="#EF9F27" stroke="#BA7517" stroke-width="1"/>';
    if (w.head === 'bow') s += '<g transform="translate(' + (hx + 8) + ' ' + (hy + 1) + ')"><path d="M0 0 L-8 -6 L-8 6 Z M0 0 L8 -6 L8 6 Z" fill="#D4537E"/><circle r="2.6" fill="#ED93B1"/></g>';
    return s;
  }

  // ---------- 火柴人 ----------
  function stick(p, mood) {
    const c = stickColor(p.color);
    let face = '';
    if (mood === 'happy') face = '<circle cx="24" cy="17" r="2.2" fill="' + c + '"/><circle cx="36" cy="17" r="2.2" fill="' + c + '"/><path d="M22 24 Q30 32 38 24" fill="none" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="19" cy="23" rx="3" ry="2" fill="#F4C0D1"/><ellipse cx="41" cy="23" rx="3" ry="2" fill="#F4C0D1"/>';
    if (mood === 'tired') face = '<path d="M21 18 L27 18 M33 18 L39 18" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/><path d="M25 26 L35 26" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round"/>';
    if (mood === 'blush') face = '<ellipse cx="20" cy="23" rx="3.5" ry="2.2" fill="#F4C0D1"/><ellipse cx="40" cy="23" rx="3.5" ry="2.2" fill="#F4C0D1"/>';
    return '<svg viewBox="0 0 60 110" width="100%" height="100%">' +
      '<line class="lg1" x1="30" y1="66" x2="18" y2="96" stroke="' + c + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<line class="lg2" x1="30" y1="66" x2="42" y2="96" stroke="' + c + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<line x1="30" y1="35" x2="30" y2="66" stroke="' + c + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<line class="ar1" x1="30" y1="42" x2="14" y2="58" stroke="' + c + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<line class="ar2" x1="30" y1="42" x2="46" y2="58" stroke="' + c + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="30" cy="20" r="15" fill="' + BG + '" stroke="' + c + '" stroke-width="3.5"/>' + face +
      wear(p, [30, 5], [30, 37]) + '</svg>';
  }

  // ---------- 小貓 ----------
  function cat(p, mood) {
    const base = p.color === 'brown' ? '#C98B5A' : '#FFFFFF';
    const line = p.color === 'brown' ? '#8A5A33' : '#888780';
    let patches = '';
    if (p.color === 'calico') patches =
      '<path d="M46 34 Q58 30 64 40 Q56 46 46 42 Z" fill="#EF9F27"/><path d="M60 48 Q68 46 70 54 Q62 58 58 54 Z" fill="#444441"/>' +
      '<path d="M12 22 Q16 16 22 18 Q20 26 14 27 Z" fill="#EF9F27"/><path d="M29 16 L33 8 L36 19 Z" fill="#444441"/>';
    const eyes = mood === 'tired'
      ? '<path d="M15 31 L21 31 M27 31 L33 31" stroke="#2C2C2A" stroke-width="2" stroke-linecap="round"/>'
      : mood === 'happy'
      ? '<path d="M15 31 Q18 28 21 31" fill="none" stroke="#2C2C2A" stroke-width="2" stroke-linecap="round"/><path d="M27 31 Q30 28 33 31" fill="none" stroke="#2C2C2A" stroke-width="2" stroke-linecap="round"/>'
      : '<circle cx="18" cy="31" r="2.2" fill="#2C2C2A"/><circle cx="30" cy="31" r="2.2" fill="#2C2C2A"/>';
    const mouth = mood === 'happy'
      ? '<path d="M20 36 Q22 39 24 36 Q26 39 28 36" fill="none" stroke="#2C2C2A" stroke-width="1.6" stroke-linecap="round"/>'
      : '<path d="M22 36 Q24 37.5 26 36" fill="none" stroke="#2C2C2A" stroke-width="1.4" stroke-linecap="round"/>';
    const blush = (mood === 'happy' || mood === 'blush') ? '<ellipse cx="13" cy="36" rx="3" ry="2" fill="#F4C0D1"/><ellipse cx="35" cy="36" rx="3" ry="2" fill="#F4C0D1"/>' : '';
    return '<svg viewBox="0 0 90 76" width="100%" height="100%">' +
      '<path class="tail" d="M70 46 Q86 40 82 22" fill="none" stroke="' + line + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path class="tail" d="M70 46 Q86 40 82 22" fill="none" stroke="' + base + '" stroke-width="4.5" stroke-linecap="round"/>' +
      '<line class="lg1" x1="34" y1="56" x2="32" y2="70" stroke="' + line + '" stroke-width="6" stroke-linecap="round"/>' +
      '<line class="lg2" x1="60" y1="56" x2="62" y2="70" stroke="' + line + '" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="48" cy="46" rx="25" ry="15" fill="' + base + '" stroke="' + line + '" stroke-width="2"/>' +
      '<line class="lg2" x1="40" y1="58" x2="40" y2="70" stroke="' + line + '" stroke-width="6" stroke-linecap="round"/>' +
      '<line class="lg1" x1="54" y1="58" x2="54" y2="70" stroke="' + line + '" stroke-width="6" stroke-linecap="round"/>' +
      '<line class="lg2" x1="40" y1="58" x2="40" y2="70" stroke="' + base + '" stroke-width="3" stroke-linecap="round"/>' +
      '<line class="lg1" x1="54" y1="58" x2="54" y2="70" stroke="' + base + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M9 22 L12 6 L22 16 Z" fill="' + base + '" stroke="' + line + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M26 16 L36 6 L39 22 Z" fill="' + base + '" stroke="' + line + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="24" cy="30" r="16" fill="' + base + '" stroke="' + line + '" stroke-width="2"/>' + patches +
      '<path d="M12.5 10.5 L14 15 L18 14 Z M35 10 L33 15 L30 13.5 Z" fill="#F4C0D1"/>' +
      eyes + '<path d="M23 34 L25 34 L24 35.3 Z" fill="#D4537E"/>' + mouth + blush +
      wear(p, [24, 14], [24, 46], [[18, 31], [30, 31]]) + '</svg>';
  }

  // ---------- 倉鼠：圓滾滾，三種花色 ----------
  function hamster(p, mood) {
    const pal = { white: ['#FFFFFF', '#888780', '#FFFFFF'], stripe: ['#BDBBB3', '#5F5E5A', '#FFFFFF'], golden: ['#E8A855', '#A0672A', '#FBEBD3'] }[p.color] || ['#E8A855', '#A0672A', '#FBEBD3'];
    const [base, line, belly] = pal, ink = '#2C2C2A';
    const eyes = mood === 'tired' ? '<path d="M17 38 L22 38 M29 38 L34 38" stroke="' + ink + '" stroke-width="2" stroke-linecap="round"/>'
      : mood === 'happy' ? '<path d="M17 38 Q19.5 35 22 38 M29 38 Q31.5 35 34 38" fill="none" stroke="' + ink + '" stroke-width="2" stroke-linecap="round"/>'
      : '<circle cx="20" cy="38" r="2.4" fill="' + ink + '"/><circle cx="31" cy="38" r="2.4" fill="' + ink + '"/>';
    const op = (mood === 'happy' || mood === 'blush') ? 1 : .55;
    const cheeks = '<ellipse cx="13" cy="45" rx="4.5" ry="3.2" fill="#F4C0D1" opacity="' + op + '"/><ellipse cx="38" cy="45" rx="4.5" ry="3.2" fill="#F4C0D1" opacity="' + op + '"/>';
    const mouth = mood === 'happy' ? '<path d="M23 46 Q25.5 49 28 46" fill="none" stroke="' + ink + '" stroke-width="1.5" stroke-linecap="round"/>' : '<path d="M24 46.5 Q25.5 47.5 27 46.5" fill="none" stroke="' + ink + '" stroke-width="1.3" stroke-linecap="round"/>';
    const stripe = p.color === 'stripe' ? '<path d="M38 30 Q56 26 72 40" fill="none" stroke="#5F5E5A" stroke-width="3.5" stroke-linecap="round"/>' : '';
    return '<svg viewBox="0 0 90 76" width="100%" height="100%">' +
      '<line class="lg1" x1="36" y1="60" x2="35" y2="70" stroke="' + line + '" stroke-width="5" stroke-linecap="round"/>' +
      '<line class="lg2" x1="60" y1="60" x2="61" y2="70" stroke="' + line + '" stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="48" rx="26" ry="19" fill="' + base + '" stroke="' + line + '" stroke-width="2"/>' +
      '<ellipse cx="48" cy="57" rx="17" ry="8" fill="' + belly + '"/>' + stripe +
      '<line class="lg2" x1="42" y1="62" x2="42" y2="70" stroke="' + line + '" stroke-width="5" stroke-linecap="round"/>' +
      '<line class="lg1" x1="55" y1="62" x2="55" y2="70" stroke="' + line + '" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="16" cy="25" r="6" fill="' + base + '" stroke="' + line + '" stroke-width="2"/><circle cx="16" cy="25" r="3" fill="#F4C0D1"/>' +
      '<circle cx="35" cy="24" r="6" fill="' + base + '" stroke="' + line + '" stroke-width="2"/><circle cx="35" cy="24" r="3" fill="#F4C0D1"/>' +
      '<circle cx="25.5" cy="40" r="16" fill="' + base + '" stroke="' + line + '" stroke-width="2"/>' +
      '<ellipse cx="25.5" cy="47" rx="9" ry="6" fill="' + belly + '"/>' +
      eyes + cheeks + '<ellipse cx="25.5" cy="43" rx="1.8" ry="1.3" fill="#D4537E"/>' + mouth +
      wear(p, [25, 24], [26, 56], [[20, 38], [31, 38]], 30) + '</svg>';
  }

  // ---------- 大老鼠：灰灰的、尖嘴長尾巴，有點可怕 ----------
  function rat(p, mood) {
    const base = '#8C8B85', line = '#4A4945', ink = '#2C2C2A';
    const eyes = mood === 'tired' ? '<path d="M12 35 L17 36 M22 34 L27 35" stroke="' + ink + '" stroke-width="2" stroke-linecap="round"/>'
      : mood === 'happy' ? '<path d="M12 36 Q14.5 33 17 36 M22 35 Q24.5 32 27 35" fill="none" stroke="' + ink + '" stroke-width="2" stroke-linecap="round"/>'
      : '<ellipse cx="14.5" cy="35.5" rx="2.6" ry="2" fill="#A32D2D"/><ellipse cx="24.5" cy="34.5" rx="2.6" ry="2" fill="#A32D2D"/><circle cx="15" cy="35.2" r=".8" fill="#fff"/><circle cx="25" cy="34.2" r=".8" fill="#fff"/>' +
        '<path d="M11 31.5 L18 33 M21 32 L28 31" stroke="' + ink + '" stroke-width="1.6" stroke-linecap="round"/>';
    const blush = (mood === 'happy' || mood === 'blush') ? '<ellipse cx="11" cy="42" rx="3" ry="2" fill="#F4C0D1"/><ellipse cx="28" cy="40" rx="3" ry="2" fill="#F4C0D1"/>' : '';
    return '<svg viewBox="0 0 90 76" width="100%" height="100%">' +
      '<path class="tail" d="M74 50 Q92 56 88 70 Q84 76 72 72" fill="none" stroke="#D4A5A5" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line class="lg1" x1="36" y1="56" x2="33" y2="70" stroke="' + line + '" stroke-width="4" stroke-linecap="round"/>' +
      '<line class="lg2" x1="64" y1="56" x2="66" y2="70" stroke="' + line + '" stroke-width="4" stroke-linecap="round"/>' +
      '<ellipse cx="52" cy="46" rx="27" ry="15" fill="' + base + '" stroke="' + line + '" stroke-width="2"/>' +
      '<path d="M40 35 l2 -4 l2 4 M50 32 l2 -4 l2 4 M60 33 l2 -4 l2 4 M69 37 l2 -4 l2 4" fill="none" stroke="' + line + '" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<line class="lg2" x1="42" y1="58" x2="41" y2="70" stroke="' + line + '" stroke-width="4" stroke-linecap="round"/>' +
      '<line class="lg1" x1="58" y1="58" x2="59" y2="70" stroke="' + line + '" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="28" cy="22" r="8" fill="' + base + '" stroke="' + line + '" stroke-width="2"/><circle cx="28" cy="22" r="4.5" fill="#D4A5A5"/>' +
      '<path d="M36 30 Q34 48 22 47 L8 43 Q4 41 7 38 Q14 26 26 27 Q34 26 36 30 Z" fill="' + base + '" stroke="' + line + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="6.5" cy="40.5" r="2.6" fill="' + ink + '"/>' +
      '<rect x="11" y="44" width="2.6" height="4" fill="#FFF" stroke="' + line + '" stroke-width=".8"/><rect x="13.8" y="44.4" width="2.6" height="4" fill="#FFF" stroke="' + line + '" stroke-width=".8"/>' +
      '<path d="M8 41 L1 38 M8 42 L1 43 M9 42 L3 47" stroke="' + line + '" stroke-width="1" stroke-linecap="round"/>' +
      eyes + blush + wear(p, [22, 25], [27, 47], [[14.5, 35.5], [24.5, 34.5]], 29) + '</svg>';
  }

  function svg(p, mood) { return p.type === 'cat' ? cat(p, mood) : p.type === 'hamster' ? hamster(p, mood) : p.type === 'rat' ? rat(p, mood) : stick(p, mood); }

  // ---------- 在畫面上走動 ----------
  let layer = null, el = null, kid = null, x = 30, y = 0, timer = null, moodTimer = null, quiet = false, lastClimb = 0, climbing = false, lastFlip = 0, flipBack = false;
  function pos(dur) { if (!el) return; el.style.transition = dur ? 'transform ' + dur + 's ease-in-out' : 'none'; el.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }
  function unmount() {
    clearTimeout(timer); clearTimeout(moodTimer);
    if (layer) layer.remove(); layer = null; el = null; kid = null; climbing = false; y = 0;
    document.body.classList.remove('has-pal');
  }
  function mount(k) {
    const p = get(k.id);
    if (!p || p.hidden) { unmount(); return; }
    if (layer && kid && kid.id === k.id) { el.querySelector('.pal-art').innerHTML = svg(p, face(p)); return; }
    unmount(); kid = k; calm = !!k.calm;
    document.body.classList.add('has-pal');
    layer = document.createElement('div'); layer.className = 'pal-layer';
    el = document.createElement('div'); el.className = 'pal ' + (isAnimal(p) ? 'is-cat' : 'is-stick');
    el.setAttribute('role', 'button'); el.setAttribute('aria-label', '我的夥伴，點一下摸摸它');
    el.innerHTML = '<div class="pal-bubble"></div><div class="pal-art">' + svg(p, face(p)) + '</div>';
    layer.appendChild(el); document.body.appendChild(layer);
    x = 20 + Math.random() * 120; y = 0; pos(0);
    lastClimb = Date.now(); lastFlip = Date.now() - 15000;
    el.onclick = pet;
    if (quiet) sitDown();
    timer = setTimeout(wander, 1200);
  }
  function maxX() { return Math.max(40, Math.min(window.innerWidth, 520) - (el && el.classList.contains('is-cat') ? 90 : 60) - 20); }
  function face4(f) { const p = kid && get(kid.id); if (el && p) el.querySelector('.pal-art').innerHTML = svg(p, f || face(p)); }
  function walkTo(nx, then) {
    el.classList.toggle('flip', el.classList.contains('is-cat') ? nx > x : nx < x);
    el.classList.add('walk');
    const dur = Math.max(.4, Math.min(3.5, Math.abs(nx - x) / 60));
    x = nx; el.style.transition = 'transform ' + dur + 's linear'; el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    timer = setTimeout(() => { if (!el) return; el.classList.remove('walk'); then(); }, dur * 1000);
  }
  // 大約每 20 秒：走到旁邊，沿著邊緣爬上去，坐一下揮揮手，再滑下來
  function climb() {
    climbing = true; lastClimb = Date.now();
    const left = x < maxX() / 2, edge = left ? 4 : maxX();
    walkTo(edge, () => {
      if (!el || quiet) { climbing = false; return next(); }
      // 臉朝牆壁的方向，爬上去時頭才會朝上
      el.classList.toggle('flip', el.classList.contains('is-cat') ? !left : left);
      el.classList.add('climb', left ? 'on-left' : 'on-right');
      y = -Math.round(Math.min(window.innerHeight * 0.38, 320)); pos(2.6);
      timer = setTimeout(() => {
        if (!el) return;
        el.classList.remove('climb'); el.classList.add('perch'); face4('happy'); say(['嗨！我在這裡～', '上面看得好遠！', '你看到我了嗎？'][Math.floor(Math.random() * 3)]);
        timer = setTimeout(() => {
          if (!el) return;
          el.classList.remove('perch'); face4(); y = 0; pos(1.2);
          timer = setTimeout(() => { if (!el) return; el.classList.remove('on-left', 'on-right'); climbing = false; next(); }, 1250);
        }, 3000);
      }, 2650);
    });
  }
  // 大約每 30 秒翻一圈：前空翻、後空翻輪流
  function somersault() {
    lastFlip = Date.now(); flipBack = !flipBack;
    const cls = flipBack ? 'flip-back' : 'flip-front';
    el.classList.add(cls); say(flipBack ? '後空翻！' : '前空翻！');
    timer = setTimeout(() => { if (!el) return; el.classList.remove(cls); face4('happy'); timer = setTimeout(() => { face4(); next(); }, 900); }, 950);
  }
  function next() { timer = setTimeout(wander, 1800 + Math.random() * 3000); }
  function wander() {
    if (!el) return;
    if (quiet) { timer = setTimeout(wander, 1500); return; }
    if (calm) {
      // 大人版：慢慢走，偶爾坐下休息、打個盹
      if (Math.random() < .3) { el.classList.add('sit'); face4(Math.random() < .5 ? 'tired' : 'blank'); timer = setTimeout(() => { if (!el || quiet) return; el.classList.remove('sit'); face4(); timer = setTimeout(wander, 2000); }, 6000 + Math.random() * 6000); return; }
      const nx = 10 + Math.random() * maxX();
      if (Math.abs(nx - x) < 50) { timer = setTimeout(wander, 3000); return; }
      return walkTo(nx, () => { timer = setTimeout(wander, 4000 + Math.random() * 5000); });
    }
    if (Date.now() - lastClimb > 20000) return climb();
    if (Date.now() - lastFlip > 30000 && Date.now() - lastClimb > 6000) return somersault();
    const nx = 10 + Math.random() * maxX();
    if (Math.abs(nx - x) < 50) { timer = setTimeout(wander, 1800); return; }
    walkTo(nx, next);
  }
  // 打字的時候：馬上回到地上，坐下來，歪頭看著，在旁邊等
  function sitDown() {
    if (!el) return;
    clearTimeout(timer); climbing = false;
    el.classList.remove('walk', 'climb', 'perch', 'on-left', 'on-right');
    if (y) { y = 0; pos(.6); }
    el.classList.add('sit'); face4(calm ? 'blank' : 'blush');
    say(calm ? pick(['我在這裡', '慢慢想，不急', '想好了再說']) : pick(['我在旁邊等你～', '慢慢寫，不急喔', '我陪著你']));
    timer = setTimeout(wander, 1500);
  }
  function standUp() { if (!el) return; el.classList.remove('sit'); face4(); lastClimb = Date.now(); }
  function say(t) {
    if (!el) return;
    const b = el.querySelector('.pal-bubble'); b.textContent = Lang.conv(t); b.classList.add('show');
    clearTimeout(say.t); say.t = setTimeout(() => b.classList.remove('show'), 2000);
  }
  function hearts(n) {
    if (!el) return;
    for (let i = 0; i < n; i++) {
      const h = document.createElement('div'); h.className = 'pal-heart'; h.textContent = '💗';
      h.style.left = (10 + i * 14) + 'px'; h.style.animationDelay = (i * 0.15) + 's';
      el.appendChild(h); setTimeout(() => h.remove(), 1600);
    }
  }
  function jump() { el.classList.remove('jump'); void el.offsetWidth; el.classList.add('jump'); }
  function show(mood, ms) {
    const p = get(kid.id); if (!p) return;
    el.querySelector('.pal-art').innerHTML = svg(p, mood);
    clearTimeout(moodTimer);
    moodTimer = setTimeout(() => { if (el && kid) el.querySelector('.pal-art').innerHTML = svg(get(kid.id), quiet ? 'blush' : face(get(kid.id))); }, ms);
  }
  function pet() {
    if (!el) return;
    if (calm) { hearts(1); show('happy', 1500); say(pick(['我在這裡陪你', '辛苦了', '深呼吸一下', '你已經很努力了'])); return; }
    jump(); hearts(2); show('blush', 1500);
    say(['嘻嘻，好癢！', '再摸一下～', '我在這裡陪你', '你好棒！'][Math.floor(Math.random() * 4)]);
  }
  // 開心：出現笑臉，累積開心次數，可能解鎖配件
  function happy(k, msg) {
    const p = get(k.id); if (!p) return null;
    p.happy = (p.happy || 0) + 1; bump(p);
    let unlocked = null;
    ITEMS.forEach(it => {
      if (p.happy === it.need) {
        unlocked = it; p.wear = p.wear || {};
        if (!p.wear[it.slot]) p.wear[it.slot] = it.id;
      }
    });
    save(k.id, p);
    if (el && kid && kid.id === k.id) {
      setTimeout(() => { if (!el) return; show('happy', 5000); jump(); hearts(3); say(msg || '太好了！'); }, 300);
    }
    return unlocked;
  }
  document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('textarea, input')) { quiet = true; sitDown(); } });
  document.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('textarea, input')) { quiet = false; standUp(); } });

  return { SHOP, wallet, buy, STICK_COLORS, CAT_COLORS, HAMSTER_COLORS, RAT_COLORS, TYPES, COLORS, DEFAULT_COLOR, isAnimal, ITEMS, FREE, ALL, fits, freeFor, fixWear, moodInfo, drankToday, drink, get, save, svg, mount, unmount, happy };
})();
