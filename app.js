/* DESTROYERS – Cinematic Team Presenter
   Editor  →  state  →  presentation engine (clock-driven, morphing carousel).
   No build step, no dependencies. */
(function () {
  'use strict';

  // ======================================================
  // 1. STATE
  // ======================================================
  const PRESETS = [
    { name: 'Gold',    hex: '#c9a227' },
    { name: 'Crimson', hex: '#e11d48' },
    { name: 'Blue',    hex: '#2f80ff' },
    { name: 'Green',   hex: '#22c55e' },
    { name: 'Orange',  hex: '#ff7a1a' },
    { name: 'Cyan',    hex: '#06b6d4' },
    { name: 'Violet',  hex: '#8b5cf6' },
    { name: 'White',   hex: '#e8e8ee' }
  ];
  const MAX_PLAYERS = 30;
  const DB_NAME = 'destroyers-presenter';

  let idCounter = 0;
  const newId = () => 'p' + (++idCounter) + Date.now().toString(36);

  function defaultState() {
    return {
      team: {
        name: 'DESTROYERS',
        motto: 'Unstoppable. Unbreakable. Undefeated.',
        accent: '#c9a227',
        duration: 6
      },
      members: [
        { id: 'coach', role: 'coach', name: 'Marcus Hale', title: 'Tactician & Leader', number: '', fit: 'cover', photo: null,
          bio: 'Leads the vision and direction for the entire squad. Sets the standard every training session and match day.' },
        { id: 'gk', role: 'gk', name: 'Kai Rivera', title: 'Shot-stopper', number: '1', fit: 'cover', photo: null,
          bio: 'Commands the box with ice-cold focus. The final barrier between the opposition and the net.' },
        { id: newId(), role: 'player', name: 'Amani Juma', title: 'Striker', number: '9', fit: 'cover', photo: null,
          bio: 'Clinical finisher. Creates high-impact moments in the box.' },
        { id: newId(), role: 'player', name: 'Baraka Mushi', title: 'Midfielder', number: '8', fit: 'cover', photo: null,
          bio: 'Dictates the tempo. Vision that splits defences.' },
        { id: newId(), role: 'player', name: 'Salum Kileo', title: 'Winger', number: '11', fit: 'cover', photo: null,
          bio: 'Pace and precision. Creates chaos on the flanks.' }
      ]
    };
  }

  let state = defaultState();
  let musicURL = null;

  // ======================================================
  // 2. SMALL HELPERS
  // ======================================================
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const initials = (name) => {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    return ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  };

  function fmtTime(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return [201, 162, 39];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // ======================================================
  // 3. COLOUR THEME  (one colour → whole UI)
  // ======================================================
  function applyAccent(hex) {
    const [r, g, b] = hexToRgb(hex);
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const root = document.documentElement.style;
    root.setProperty('--accent', hex);
    root.setProperty('--accent-rgb', r + ', ' + g + ', ' + b);
    root.setProperty('--on-accent', lum > 0.55 ? '#0a0a0a' : '#ffffff');
    $('team-color').value = hex;
    document.querySelectorAll('.swatch').forEach(el => el.classList.toggle('on', el.dataset.hex.toLowerCase() === hex.toLowerCase()));
  }

  function buildSwatches() {
    $('swatches').innerHTML = PRESETS.map(p =>
      `<button type="button" class="swatch" data-hex="${p.hex}" style="--sw:${p.hex}" title="${p.name}" aria-label="${p.name}"></button>`
    ).join('');
  }

  // ======================================================
  // 4. PERSISTENCE  (IndexedDB – handles large photos; silent fallback)
  // ======================================================
  function idb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('no idb'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function dbGet(key) {
    try {
      const db = await idb();
      return await new Promise((res, rej) => {
        const r = db.transaction('kv').objectStore('kv').get(key);
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
    } catch (e) { return undefined; }
  }
  async function dbSet(key, val) {
    try {
      const db = await idb();
      await new Promise((res, rej) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(val, key);
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      });
    } catch (e) { /* private mode etc. – app still works */ }
  }
  let saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => dbSet('state', state), 400);
  }

  // sanity-merge a loaded state so old/corrupt data can't break the UI
  function sanitize(loaded) {
    const base = defaultState();
    if (!loaded || typeof loaded !== 'object' || !Array.isArray(loaded.members)) return base;
    const t = Object.assign({}, base.team, loaded.team || {});
    t.duration = Math.min(12, Math.max(3, Number(t.duration) || 6));
    if (!/^#[0-9a-f]{6}$/i.test(t.accent)) t.accent = base.team.accent;
    const coach = loaded.members.find(m => m.role === 'coach') || base.members[0];
    const gk = loaded.members.find(m => m.role === 'gk') || base.members[1];
    const players = loaded.members.filter(m => m.role === 'player').slice(0, MAX_PLAYERS);
    const fix = (m, role) => ({
      id: role === 'player' ? (m.id || newId()) : role,
      role,
      name: String(m.name || ''), title: String(m.title || ''), bio: String(m.bio || ''),
      number: String(m.number || '').slice(0, 3),
      fit: m.fit === 'contain' ? 'contain' : 'cover',
      photo: typeof m.photo === 'string' && m.photo.startsWith('data:image/') ? m.photo : null
    });
    return { team: t, members: [fix(coach, 'coach'), fix(gk, 'gk')].concat(players.map(p => fix(p, 'player'))) };
  }

  // ======================================================
  // 5. PHOTO PROCESSING  (resize in browser → small, fast)
  // ======================================================
  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not read that image'));
      img.src = url;
    });
  }
  async function processImage(file) {
    if (!file || !/^image\//.test(file.type)) throw new Error('Please choose an image file');
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      const MAX = 1100;
      const scale = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      const alpha = /png|webp|gif|avif/.test(file.type);   // keep cut-out transparency
      return alpha ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.88);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // ======================================================
  // 6. EDITOR
  // ======================================================
  const membersList = $('members-list');

  const HINTS = {
    coach: 'Best: full-body, commanding pose, foot on a ball. If the photo is full-body, set “Show full body” below.',
    gk: 'Best: catching / set pose holding the ball. A ball icon appears on the slide.',
    player: 'Best: confident standing pose, arms crossed. Plain or cut-out background looks cleanest.'
  };

  function memberHTML(m, i, total) {
    const isPlayer = m.role === 'player';
    const n = i - 1;                                  // player number in list
    const badge = m.role === 'coach' ? 'Head Coach' : m.role === 'gk' ? 'Goalkeeper' : 'Player ' + n;
    const heading = m.role === 'coach' ? 'Leader on the touchline' : m.role === 'gk' ? 'The last line of defence' : '';
    const tools = isPlayer ? `
      <div class="member-tools">
        <button type="button" class="icon-btn" data-act="up" title="Move up" ${i <= 2 ? 'disabled' : ''}>↑</button>
        <button type="button" class="icon-btn" data-act="down" title="Move down" ${i >= total - 1 ? 'disabled' : ''}>↓</button>
        <button type="button" class="icon-btn del" data-act="remove" title="Remove">×</button>
      </div>` : '';
    const showNum = m.role !== 'coach';
    return `
    <section class="card member-card" data-id="${esc(m.id)}">
      ${tools}
      <div class="member-header">
        <span class="role-badge ${m.role}">${badge}</span>
        ${heading ? `<h2>${heading}</h2>` : ''}
      </div>
      <p class="hint">${HINTS[m.role]}</p>
      <div class="upload-row">
        <div class="photo-col">
          <div class="photo-preview" data-act="upload" data-drop>
            ${m.photo ? `<img src="${m.photo}" alt="">` : 'Tap or drop photo'}
          </div>
          <div class="btns">
            <button type="button" class="btn-upload" data-act="upload">${m.photo ? 'Change photo' : 'Upload photo'}</button>
            ${m.photo ? '<button type="button" class="btn-upload" data-act="clear">Remove photo</button>' : ''}
          </div>
          <input type="file" accept="image/*" data-file hidden>
        </div>
        <div class="fields">
          <div class="two ${showNum ? '' : 'no-num'}">
            <input type="text" data-field="name" value="${esc(m.name)}" placeholder="Full name" maxlength="40" aria-label="Name">
            ${showNum ? `<input type="text" data-field="number" value="${esc(m.number)}" placeholder="No." maxlength="3" inputmode="numeric" aria-label="Shirt number">` : ''}
          </div>
          <input type="text" data-field="title" value="${esc(m.title)}" placeholder="${isPlayer ? 'Position (e.g. Striker)' : 'Title'}" maxlength="40" aria-label="Title">
          <textarea data-field="bio" rows="3" placeholder="Short description" maxlength="220" aria-label="Description">${esc(m.bio)}</textarea>
          <select data-field="fit" aria-label="Photo fit">
            <option value="cover" ${m.fit !== 'contain' ? 'selected' : ''}>Photo fit: fill the card (crop)</option>
            <option value="contain" ${m.fit === 'contain' ? 'selected' : ''}>Photo fit: show full body (no crop)</option>
          </select>
        </div>
      </div>
    </section>`;
  }

  function renderMembers() {
    membersList.innerHTML = state.members.map((m, i) => memberHTML(m, i, state.members.length)).join('');
    $('add-player').disabled = state.members.length - 2 >= MAX_PLAYERS;
    updateRuntime();
  }

  function memberFromEl(el) {
    const card = el.closest('[data-id]');
    return card ? state.members.find(m => m.id === card.dataset.id) : null;
  }

  async function setPhoto(member, file, cardEl) {
    try {
      member.photo = await processImage(file);
      scheduleSave();
      renderMembers();
    } catch (err) {
      alert(err.message || 'Could not use that image');
    }
  }

  membersList.addEventListener('input', (e) => {
    const f = e.target.dataset && e.target.dataset.field;
    if (!f) return;
    const m = memberFromEl(e.target);
    if (!m) return;
    m[f] = e.target.value;
    scheduleSave();
  });

  membersList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const card = btn.closest('[data-id]');
    const m = memberFromEl(btn);
    if (!m) return;
    const act = btn.dataset.act;
    if (act === 'upload') card.querySelector('[data-file]').click();
    else if (act === 'clear') { m.photo = null; scheduleSave(); renderMembers(); }
    else if (act === 'remove') {
      if (!confirm('Remove ' + (m.name || 'this player') + '?')) return;
      state.members = state.members.filter(x => x !== m); scheduleSave(); renderMembers();
    } else if (act === 'up' || act === 'down') {
      const i = state.members.indexOf(m), j = act === 'up' ? i - 1 : i + 1;
      if (j < 2 || j >= state.members.length) return;
      [state.members[i], state.members[j]] = [state.members[j], state.members[i]];
      scheduleSave(); renderMembers();
      const again = membersList.querySelector(`[data-id="${CSS.escape(m.id)}"]`);
      if (again) again.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });

  membersList.addEventListener('change', (e) => {
    if (e.target.matches('[data-file]')) {
      const m = memberFromEl(e.target);
      const file = e.target.files && e.target.files[0];
      if (m && file) setPhoto(m, file);
    } else if (e.target.matches('select[data-field]')) {
      const m = memberFromEl(e.target);
      if (m) { m[e.target.dataset.field] = e.target.value; scheduleSave(); }
    }
  });

  // drag & drop photos
  membersList.addEventListener('dragover', (e) => {
    const z = e.target.closest('[data-drop]');
    if (z) { e.preventDefault(); z.classList.add('drag'); }
  });
  membersList.addEventListener('dragleave', (e) => {
    const z = e.target.closest('[data-drop]');
    if (z) z.classList.remove('drag');
  });
  membersList.addEventListener('drop', (e) => {
    const z = e.target.closest('[data-drop]');
    if (!z) return;
    e.preventDefault(); z.classList.remove('drag');
    const m = memberFromEl(z);
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (m && file) setPhoto(m, file);
  });

  $('add-player').addEventListener('click', () => {
    if (state.members.length - 2 >= MAX_PLAYERS) return;
    state.members.push({ id: newId(), role: 'player', name: 'New Player', title: 'Midfielder', number: '', fit: 'cover', photo: null, bio: 'Ready to make an impact.' });
    scheduleSave(); renderMembers();
    const last = membersList.lastElementChild;
    if (last) { last.scrollIntoView({ behavior: 'smooth', block: 'center' }); const inp = last.querySelector('[data-field="name"]'); if (inp) { inp.focus(); inp.select(); } }
  });

  // ---- team fields ----
  function syncTeamFields() {
    $('team-name').value = state.team.name;
    $('team-motto').value = state.team.motto;
    $('team-duration').value = state.team.duration;
    $('duration-out').textContent = state.team.duration;
    $('header-title').textContent = state.team.name || 'DESTROYERS';
    $('logo-mark').textContent = (state.team.name || 'D').trim().charAt(0).toUpperCase() || 'D';
    applyAccent(state.team.accent);
  }

  function updateRuntime() {
    const slides = state.members.length + 2;
    $('runtime-hint').textContent = slides + ' slides × ' + state.team.duration + 's ≈ ' + fmtTime(slides * state.team.duration * 1000) + ' total';
  }

  $('team-name').addEventListener('input', (e) => {
    state.team.name = e.target.value;
    $('header-title').textContent = e.target.value || 'DESTROYERS';
    $('logo-mark').textContent = (e.target.value || 'D').trim().charAt(0).toUpperCase() || 'D';
    scheduleSave();
  });
  $('team-motto').addEventListener('input', (e) => { state.team.motto = e.target.value; scheduleSave(); });
  $('team-duration').addEventListener('input', (e) => {
    state.team.duration = Number(e.target.value);
    $('duration-out').textContent = state.team.duration;
    updateRuntime(); scheduleSave();
  });
  $('swatches').addEventListener('click', (e) => {
    const b = e.target.closest('.swatch');
    if (!b) return;
    state.team.accent = b.dataset.hex; applyAccent(state.team.accent); scheduleSave();
  });
  $('team-color').addEventListener('input', (e) => {
    state.team.accent = e.target.value; applyAccent(state.team.accent); scheduleSave();
  });

  // ---- music ----
  $('btn-music').addEventListener('click', () => $('music-file').click());
  $('music-file').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (musicURL) URL.revokeObjectURL(musicURL);
    musicURL = URL.createObjectURL(f);
    $('music').src = musicURL;
    $('music-name').textContent = f.name;
    $('btn-music-clear').hidden = false;
  });
  $('btn-music-clear').addEventListener('click', () => {
    if (musicURL) URL.revokeObjectURL(musicURL);
    musicURL = null;
    $('music').removeAttribute('src'); $('music').load();
    $('music-file').value = '';
    $('music-name').textContent = 'None';
    $('btn-music-clear').hidden = true;
  });

  $('btn-reset').addEventListener('click', () => {
    if (!confirm('Reset everything (names, photos, colour)?')) return;
    state = defaultState();
    dbSet('state', state);
    syncTeamFields(); renderMembers();
  });

  // ======================================================
  // 7. PRESENTATION ENGINE
  // ======================================================
  const screenSetup = $('setup-screen');
  const screenShow = $('presentation-screen');
  const stage = $('stage');
  const trackWrap = $('track-wrap');
  const track = $('track');
  const titleLayer = $('title-layer');
  const endLayer = $('end-layer');
  const audio = $('music');

  let slides = [];          // [{type:'title'} | {type:'member', i} | {type:'end'}]
  let cards = [];           // DOM nodes, one per member
  let current = -1;
  let elapsed = 0;          // ms since start
  let duration = 6000;
  let playing = false;
  let lastTs = 0;
  let raf = 0;
  let focusIdx = 0;
  let idleTimer = 0;

  const BALL = '<svg class="ball" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 7l4 3-1.5 5h-5L8 10z" fill="currentColor"/><path d="M12 2v5M16 10l5-1.5M14.5 15l3 4.5M9.5 15l-3 4.5M8 10L3 8.5"/></svg>';

  function roleLabel(m) {
    return m.role === 'coach' ? 'Head Coach' : m.role === 'gk' ? 'Goalkeeper' : 'Player';
  }

  function buildCards() {
    track.innerHTML = '';
    cards = state.members.map((m) => {
      const el = document.createElement('div');
      el.className = 'card-slide';
      el.dataset.fit = m.fit === 'contain' ? 'contain' : 'cover';
      const tag = m.role === 'coach' ? 'COACH' : m.role === 'gk' ? 'GK' : (m.number ? '#' + esc(m.number) : '');
      const photo = m.photo
        ? `<img alt="${esc(m.name)}">`
        : `<div class="initials">${esc(initials(m.name))}</div>`;
      el.innerHTML = `
        <div class="photo">${photo}</div>
        <span class="tag">${tag}</span>
        <div class="label"><b>${esc(m.name)}</b><span>${esc(m.title)}</span></div>
        <div class="info">
          ${m.number && m.role !== 'coach' ? `<span class="num">${esc(m.number)}</span>` : ''}
          <span class="role">${m.role === 'gk' ? BALL : ''}${esc(roleLabel(m))}${m.number && m.role !== 'coach' ? ' · #' + esc(m.number) : ''}</span>
          <div class="name">${esc(m.name)}</div>
          <div class="pos">${esc(m.title)}</div>
          <p class="bio">${esc(m.bio)}</p>
        </div>`;
      if (m.photo) el.querySelector('img').src = m.photo;   // set via property (long data URLs)
      track.appendChild(el);
      return el;
    });
  }

  // geometry: all positions are computed here, so the morph is smooth and deterministic
  function geometry() {
    const vw = stage.clientWidth, vh = stage.clientHeight;
    const portrait = vw < 700;
    const ch = portrait ? Math.min(vh * 0.68, vw * 1.45, 560) : Math.min(vh * 0.64, 560);
    const cw = Math.round(ch * 0.58);
    const fw = portrait ? Math.round(vw - 36) : Math.round(Math.min(vw * 0.74, ch * 1.95));
    const gap = portrait ? 10 : 18;
    return { vw, vh, ch, cw, fw, gap };
  }

  function layout() {
    if (!cards.length) return;
    const g = geometry();
    stage.style.setProperty('--ch', g.ch + 'px');
    const f = Math.min(Math.max(focusIdx, 0), cards.length - 1);
    let x = 0, focusX = 0;
    cards.forEach((el, i) => {
      const isFocus = i === f;
      const w = isFocus ? g.fw : g.cw;
      if (isFocus) focusX = x;
      el.style.width = w + 'px';
      el.style.transform = 'translateX(' + x + 'px)';
      el.classList.toggle('focus', isFocus);
      x += w + g.gap;
    });
    track.style.transform = 'translateX(' + Math.round(g.vw / 2 - (focusX + g.fw / 2)) + 'px)';
  }

  function show(index, instant) {
    const s = slides[index];
    if (!s) return;
    current = index;
    if (instant) track.style.transition = 'none', cards.forEach(c => c.style.transition = 'none');

    titleLayer.classList.toggle('on', s.type === 'title');
    endLayer.classList.toggle('on', s.type === 'end');
    trackWrap.classList.toggle('on', s.type === 'member');

    if (s.type === 'member') focusIdx = s.i;
    else focusIdx = s.type === 'title' ? 0 : cards.length - 1;
    layout();

    if (instant) requestAnimationFrame(() => requestAnimationFrame(() => {
      track.style.transition = ''; cards.forEach(c => c.style.transition = '');
    }));
    $('counter').textContent = (index + 1) + ' / ' + slides.length;
  }

  function updateHud() {
    const total = slides.length * duration;
    $('progress-fill').style.width = Math.min(100, (elapsed / total) * 100) + '%';
    $('timer').textContent = fmtTime(elapsed) + ' / ' + fmtTime(total);
  }

  function setPlayIcon() {
    $('btn-playpause').textContent = playing ? '❚❚' : (elapsed >= slides.length * duration - 1 ? '↻' : '▶');
  }

  function frame(ts) {
    if (!playing) return;
    const dt = Math.min(100, ts - lastTs);   // clamp: a hidden tab can't skip slides
    lastTs = ts;
    elapsed += dt;
    const total = slides.length * duration;
    const idx = Math.min(slides.length - 1, Math.floor(elapsed / duration));
    if (idx !== current) show(idx);
    if (elapsed >= total) {                  // finished: stay on closing slide
      elapsed = total;
      updateHud();
      pause(true);
      return;
    }
    updateHud();
    raf = requestAnimationFrame(frame);
  }

  function play() {
    if (playing) return;
    if (elapsed >= slides.length * duration - 1) { elapsed = 0; show(0); }
    playing = true;
    lastTs = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
    if (musicURL) audio.play().catch(() => { /* autoplay blocked – ignore */ });
    setPlayIcon();
  }

  function pause(ended) {
    playing = false;
    cancelAnimationFrame(raf);
    if (ended) fadeOutAudio(); else audio.pause();
    setPlayIcon();
  }

  function fadeOutAudio() {
    if (!musicURL || audio.paused) return;
    const v0 = audio.volume; let v = v0;
    const t = setInterval(() => {
      v = Math.max(0, v - 0.05); audio.volume = v;
      if (v <= 0) { clearInterval(t); audio.pause(); audio.volume = v0; }
    }, 120);
  }

  function goTo(i) {
    i = Math.min(slides.length - 1, Math.max(0, i));
    elapsed = i * duration + 1;
    if (i !== current) show(i);
    updateHud(); setPlayIcon();
  }

  function startShow() {
    duration = state.team.duration * 1000;
    const name = state.team.name.trim() || 'DESTROYERS';
    $('title-name').textContent = name;
    $('end-name').textContent = name;
    $('title-motto').textContent = state.team.motto;
    $('title-motto').style.display = state.team.motto ? '' : 'none';
    document.title = name.toUpperCase() + ' | Cinematic Team Presenter';

    slides = [{ type: 'title' }].concat(state.members.map((_, i) => ({ type: 'member', i })), [{ type: 'end' }]);
    buildCards();
    elapsed = 0; current = -1; focusIdx = 0;
    screenSetup.classList.remove('active');
    screenShow.classList.add('active');
    window.scrollTo(0, 0);
    show(0, true);
    updateHud();
    wake();
    // start after the first frame has painted so the title animates in
    setTimeout(play, 500);
  }

  function exitShow() {
    pause();
    audio.currentTime = 0;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    screenShow.classList.remove('active');
    screenSetup.classList.add('active');
    document.title = 'DESTROYERS | Cinematic Team Presenter';
  }

  // ---- idle-hide the HUD ----
  function wake() {
    screenShow.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (playing) screenShow.classList.add('idle'); }, 2800);
  }
  ['mousemove', 'pointerdown', 'touchstart', 'keydown'].forEach(ev =>
    document.addEventListener(ev, () => { if (screenShow.classList.contains('active')) wake(); }, { passive: true }));

  // ---- fullscreen ----
  function toggleFs() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (screenShow.requestFullscreen) screenShow.requestFullscreen().catch(() => {});
  }

  // ---- buttons ----
  $('btn-generate').addEventListener('click', startShow);
  $('btn-playpause').addEventListener('click', () => playing ? pause() : play());
  $('btn-prev').addEventListener('click', () => goTo(current - 1));
  $('btn-next').addEventListener('click', () => goTo(current + 1));
  $('btn-exit').addEventListener('click', exitShow);
  $('btn-fs').addEventListener('click', toggleFs);
  $('btn-replay').addEventListener('click', () => { elapsed = 0; show(0); play(); });
  $('progress-bar').addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    goTo(Math.floor(((e.clientX - r.left) / r.width) * slides.length));
  });

  document.addEventListener('keydown', (e) => {
    if (!screenShow.classList.contains('active')) return;
    if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
    else if (e.code === 'ArrowRight') goTo(current + 1);
    else if (e.code === 'ArrowLeft') goTo(current - 1);
    else if (e.code === 'Escape' && !document.fullscreenElement) exitShow();
    else if (e.code === 'KeyF') toggleFs();
  });

  // ---- swipe on touch screens ----
  let touchX = null;
  screenShow.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  screenShow.addEventListener('touchend', (e) => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX; touchX = null;
    if (Math.abs(dx) > 50) goTo(current + (dx < 0 ? 1 : -1));
  }, { passive: true });

  window.addEventListener('resize', () => { if (screenShow.classList.contains('active')) layout(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });

  // ======================================================
  // 8. INIT
  // ======================================================
  async function init() {
    buildSwatches();
    syncTeamFields();
    renderMembers();                       // show defaults instantly
    const saved = await dbGet('state');    // then restore saved work
    if (saved) {
      state = sanitize(saved);
      syncTeamFields();
      renderMembers();
    }
  }
  init();
})();
