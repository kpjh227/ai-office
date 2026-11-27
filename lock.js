/* ============================================================
   나의 AI 오피스 — 4자리 PIN 잠금 화면 (lock.js)
   - 코드에는 고정 솔트 + PIN 의 SHA-256 해시만 저장합니다.
   - https(보안 컨텍스트)에서는 crypto.subtle, file:// 등에서는
     내장 순수 JS SHA-256 으로 같은 값을 계산합니다.
   ============================================================ */
(function () {
  'use strict';

  var PIN_LEN = 4;
  var SALT = 'ai-office-lock-v1:';
  /* SHA-256(SALT + PIN) — PIN 원문은 어디에도 저장하지 않습니다. */
  var PIN_HASH = '7e3b8d1ec1d5f324b4a3b792adde1910828c17e2c450bcfa9fa013a7b0040ebe';

  var KEY_SESSION = 'aiOffice.unlocked.v1';
  var KEY_REMEMBER = 'aiOffice.remember.v1';

  var root = document.documentElement;

  /* ---------------- 저장소 (막혀 있어도 조용히 넘어감) ---------------- */
  function readStore(kind, key) {
    try {
      var s = kind === 'local' ? window.localStorage : window.sessionStorage;
      return s ? s.getItem(key) : null;
    } catch (e) { return null; }
  }
  function writeStore(kind, key, value) {
    try {
      var s = kind === 'local' ? window.localStorage : window.sessionStorage;
      if (!s) return;
      if (value === null) s.removeItem(key);
      else s.setItem(key, value);
    } catch (e) { /* 저장 공간이 막혀 있으면 이번 세션만 잠금 해제 */ }
  }

  /* ---------------- SHA-256 ---------------- */
  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

  function utf8Bytes(str) {
    var out = [], i, c, c2;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        c2 = str.charCodeAt(i + 1);
        if (c2 >= 0xdc00 && c2 <= 0xdfff) {
          c = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
          i++;
          out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63),
                   0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        } else {
          out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        }
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      }
    }
    return out;
  }

  function hex8(x) {
    return ('00000000' + (x >>> 0).toString(16)).slice(-8);
  }

  function sha256HexPure(str) {
    var msg = utf8Bytes(str);
    var bitLen = msg.length * 8;
    var hi = Math.floor(bitLen / 4294967296);
    var lo = bitLen >>> 0;

    msg.push(0x80);
    while (msg.length % 64 !== 56) msg.push(0);
    msg.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    msg.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
             0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Array(64);
    var off, t, a, b, c, d, e, f, g, h, s0, s1, S0, S1, ch, maj, t1, t2;

    for (off = 0; off < msg.length; off += 64) {
      for (t = 0; t < 16; t++) {
        w[t] = ((msg[off + t * 4] << 24) | (msg[off + t * 4 + 1] << 16) |
                (msg[off + t * 4 + 2] << 8) | msg[off + t * 4 + 3]) | 0;
      }
      for (t = 16; t < 64; t++) {
        s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      a = H[0]; b = H[1]; c = H[2]; d = H[3];
      e = H[4]; f = H[5]; g = H[6]; h = H[7];
      for (t = 0; t < 64; t++) {
        S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        ch = (e & f) ^ (~e & g);
        t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        maj = (a & b) ^ (a & c) ^ (b & c);
        t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(hex8).join('');
  }

  function bytesToHex(buf) {
    var bytes = new Uint8Array(buf), out = '', i;
    for (i = 0; i < bytes.length; i++) out += ('0' + bytes[i].toString(16)).slice(-2);
    return out;
  }

  /* 보안 컨텍스트에서는 crypto.subtle, 아니면 순수 JS 로 계산합니다. */
  function sha256Hex(str) {
    var subtle = window.crypto && window.crypto.subtle;
    if (subtle && typeof subtle.digest === 'function' && typeof TextEncoder === 'function') {
      try {
        return Promise.resolve(subtle.digest('SHA-256', new TextEncoder().encode(str)))
          .then(bytesToHex)
          .catch(function () { return sha256HexPure(str); });
      } catch (e) { /* 아래 순수 JS로 진행 */ }
    }
    return Promise.resolve(sha256HexPure(str));
  }

  function matches(pin) {
    return sha256Hex(SALT + pin).then(function (hex) { return hex === PIN_HASH; });
  }

  /* ---------------- 상태 ---------------- */
  var unlockedInitially = readStore('session', KEY_SESSION) === '1' ||
                          readStore('local', KEY_REMEMBER) === '1';
  if (unlockedInitially) root.classList.add('lock-open');

  var entry = '';
  var busy = false;
  var el = {};
  var errorTimer = null;

  function isLocked() {
    return !root.classList.contains('lock-open');
  }

  /* ---------------- 화면 구성 ---------------- */
  function buildOverlay() {
    if (document.getElementById('lockScreen')) { el.screen = document.getElementById('lockScreen'); }
    else {
      var wrap = document.createElement('div');
      wrap.className = 'lock-screen';
      wrap.id = 'lockScreen';
      wrap.setAttribute('role', 'dialog');
      wrap.setAttribute('aria-modal', 'true');
      wrap.setAttribute('aria-labelledby', 'lockTitle');
      wrap.innerHTML =
        '<div class="lock-inner" id="lockInner">' +
          '<div class="lock-emblem" aria-hidden="true">🔒</div>' +
          '<h1 class="lock-title" id="lockTitle"><span class="lock-glyph" aria-hidden="true">🔒</span> AI 오피스</h1>' +
          '<p class="lock-sub" id="lockSub">비밀번호 4자리를 입력하세요</p>' +
          '<div class="lock-dots" id="lockDots" role="status" aria-live="polite" aria-label="입력한 숫자 0자리">' +
            '<span class="lock-dot"></span><span class="lock-dot"></span>' +
            '<span class="lock-dot"></span><span class="lock-dot"></span>' +
          '</div>' +
          '<div class="lock-pad" id="lockPad">' +
            '<button class="lock-key" type="button" data-key="1" aria-label="1">1</button>' +
            '<button class="lock-key" type="button" data-key="2" aria-label="2">2</button>' +
            '<button class="lock-key" type="button" data-key="3" aria-label="3">3</button>' +
            '<button class="lock-key" type="button" data-key="4" aria-label="4">4</button>' +
            '<button class="lock-key" type="button" data-key="5" aria-label="5">5</button>' +
            '<button class="lock-key" type="button" data-key="6" aria-label="6">6</button>' +
            '<button class="lock-key" type="button" data-key="7" aria-label="7">7</button>' +
            '<button class="lock-key" type="button" data-key="8" aria-label="8">8</button>' +
            '<button class="lock-key" type="button" data-key="9" aria-label="9">9</button>' +
            '<span class="lock-key is-blank" aria-hidden="true"></span>' +
            '<button class="lock-key" type="button" data-key="0" aria-label="0">0</button>' +
            '<button class="lock-key is-del" type="button" data-key="del" aria-label="지우기">⌫</button>' +
          '</div>' +
          '<label class="lock-remember">' +
            '<input type="checkbox" id="lockRemember" />' +
            '<span class="lock-check" aria-hidden="true"></span>' +
            '<span>이 기기 기억하기</span>' +
          '</label>' +
          '<p class="lock-foot">PIN은 이 기기에서만 확인되고 어디에도 전송되지 않습니다.</p>' +
        '</div>';
      document.body.insertBefore(wrap, document.body.firstChild);
      el.screen = wrap;
    }

    el.inner = document.getElementById('lockInner');
    el.sub = document.getElementById('lockSub');
    el.dots = document.getElementById('lockDots');
    el.pad = document.getElementById('lockPad');
    el.remember = document.getElementById('lockRemember');
    el.dotList = el.dots ? el.dots.querySelectorAll('.lock-dot') : [];
    if (el.remember) el.remember.checked = readStore('local', KEY_REMEMBER) === '1';
  }

  function paintDots() {
    var i;
    for (i = 0; i < el.dotList.length; i++) {
      if (i < entry.length) el.dotList[i].classList.add('is-filled');
      else el.dotList[i].classList.remove('is-filled');
    }
    if (el.dots) el.dots.setAttribute('aria-label', '입력한 숫자 ' + entry.length + '자리');
  }

  function setMessage(text, isError) {
    if (!el.sub) return;
    el.sub.textContent = text;
    el.sub.classList.toggle('is-error', !!isError);
  }

  function clearError() {
    if (errorTimer) { clearTimeout(errorTimer); errorTimer = null; }
    if (el.dots) el.dots.classList.remove('is-error');
    if (el.inner) el.inner.classList.remove('is-shaking');
    setMessage('비밀번호 4자리를 입력하세요', false);
  }

  function showError() {
    if (el.dots) el.dots.classList.add('is-error');
    if (el.inner) {
      el.inner.classList.remove('is-shaking');
      void el.inner.offsetWidth; /* 애니메이션 재시작 */
      el.inner.classList.add('is-shaking');
    }
    setMessage('비밀번호가 맞지 않습니다', true);
    if (window.navigator && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate([35, 55, 35]); } catch (e) { /* 무시 */ }
    }
    errorTimer = setTimeout(function () {
      entry = '';
      paintDots();
      clearError();
    }, 1400);
  }

  function finishUnlock(pin) {
    var remember = !!(el.remember && el.remember.checked);
    writeStore('session', KEY_SESSION, '1');
    writeStore('local', KEY_REMEMBER, remember ? '1' : null);
    busy = true;
    if (el.screen) el.screen.classList.add('is-opening');
    root.classList.add('lock-open');
    setTimeout(function () {
      if (el.screen) el.screen.classList.remove('is-opening');
      busy = false;
      entry = '';
      paintDots();
    }, 360);
    /* 잠금이 풀린 순간에만 실제 업무 현황 암호를 풉니다 */
    if (pin) Live.unlock(pin);
  }

  function submit() {
    busy = true;
    var guess = entry;
    matches(guess).then(function (ok) {
      busy = false;
      if (ok) { finishUnlock(guess); }
      else { showError(); }
    }, function () {
      busy = false;
      entry = '';
      paintDots();
      setMessage('잠금 확인에 실패했습니다. 잠시 후 다시 시도해 주세요.', true);
    });
  }

  function press(key) {
    if (busy || !el.screen || !isLocked()) return;
    if (key === 'del') {
      if (errorTimer) clearError();
      entry = entry.slice(0, -1);
      paintDots();
      return;
    }
    if (!/^[0-9]$/.test(key)) return;
    if (errorTimer) { clearError(); }
    if (entry.length >= PIN_LEN) entry = '';
    entry += key;
    paintDots();
    if (window.navigator && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(12); } catch (e) { /* 무시 */ }
    }
    if (entry.length === PIN_LEN) {
      setTimeout(function () { if (entry.length === PIN_LEN) submit(); }, 120);
    }
  }

  function bindPad() {
    if (!el.pad) return;
    el.pad.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('.lock-key') : null;
      if (!btn || btn.classList.contains('is-blank')) return;
      press(btn.getAttribute('data-key'));
    });
  }

  function bindKeyboard() {
    document.addEventListener('keydown', function (ev) {
      if (!isLocked() || !el.screen || busy) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key >= '0' && ev.key <= '9') {
        ev.preventDefault();
        press(ev.key);
      } else if (ev.key === 'Backspace') {
        ev.preventDefault();
        press('del');
      } else if (ev.key === 'Escape') {
        entry = '';
        paintDots();
        clearError();
      }
    }, true);
  }

  /* ---------------- 잠그기 / 해제 ---------------- */
  function lock() {
    Live.forget();
    writeStore('session', KEY_SESSION, null);
    writeStore('local', KEY_REMEMBER, null);
    entry = '';
    busy = false;
    if (errorTimer) { clearTimeout(errorTimer); errorTimer = null; }
    root.classList.remove('lock-open');

    if (!document.getElementById('lockScreen')) buildOverlay();
    else { el.screen = document.getElementById('lockScreen'); }
    if (el.screen) {
      el.screen.classList.remove('is-opening');
      el.screen.setAttribute('aria-modal', 'true');
    }
    if (el.remember) el.remember.checked = false;
    paintDots();
    clearError();
    try { window.scrollTo(0, 0); } catch (e) { /* 무시 */ }
  }

  function bindLockButtons() {
    var btn = document.getElementById('lockNow');
    if (btn) {
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        lock();
      });
    }
  }

  function start() {
    buildOverlay();
    if (isLocked()) {
      if (el.screen) { el.screen.classList.remove('is-opening'); }
      paintDots();
    } else if (el.screen) {
      /* 세션/기억 상태로 이미 해제된 경우: 잠금 화면은 숨긴 상태로 둡니다. */
      el.screen.classList.remove('is-opening');
      el.screen.removeAttribute('aria-modal');
      liveRestore();
    }
    /* 이미 해제된 채 열렸더라도 '지금 잠그기' 뒤에 키패드가 바로 동작하도록 항상 연결합니다. */
    bindPad();
    bindKeyboard();
    bindLockButtons();
  }

  /* ============================================================
     실제 업무 현황 연동 (live-status.json)
     - 저장소가 공개이므로 현황은 평문이 아니라 암호문으로만 올라갑니다.
       { v, alg, kdf, salt, iv, ct }  (AES-256-GCM, PBKDF2-SHA256 키 유도)
     - 키는 PIN을 맞혀 잠금이 풀린 순간에만 만들어지고, 탭을 닫거나
       '지금 잠그기'를 누르면 메모리와 sessionStorage 에서 함께 지워집니다.
     ============================================================ */
  var LIVE_URL = './live-status.json';
  var LIVE_KEY_STORE = 'aiOffice.liveKey.v1';
  var LIVE_ITER = 250000;

  var Live = {
    key: null,
    data: null,
    updatedAt: null,
    state: 'locked',   /* locked · loading · ready · empty · error · unsupported */
    message: '',
    busy: false
  };

  function hasSubtle() {
    return !!(window.crypto && window.crypto.subtle && typeof window.TextEncoder === 'function');
  }

  function liveEmit() {
    try {
      document.dispatchEvent(new CustomEvent('ai-office-live', { detail: {
        state: Live.state, data: Live.data, updatedAt: Live.updatedAt, message: Live.message
      } }));
    } catch (e) { /* 이벤트를 못 써도 화면은 다음 렌더에 반영됩니다 */ }
  }

  function liveSet(state, message) {
    Live.state = state;
    Live.message = message || '';
    liveEmit();
  }

  function b64ToBytes(b64) {
    var s = String(b64 || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = window.atob(s);
    var out = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function bytesToB64(buf) {
    var b = new Uint8Array(buf), s = '', i;
    for (i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return window.btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function liveFetchEnvelope() {
    var res = await fetch(LIVE_URL + '?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) {
      var err = new Error('http-' + res.status);
      err.code = res.status === 404 ? 'no-file' : 'http';
      throw err;
    }
    return await res.json();
  }

  async function deriveLiveKey(pin, saltB64, iter) {
    var rounds = parseInt(iter, 10);
    if (!rounds || rounds < 1000) rounds = LIVE_ITER;
    var base = await window.crypto.subtle.importKey(
      'raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']
    );
    return await window.crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: b64ToBytes(saltB64), iterations: rounds, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']
    );
  }

  async function openEnvelope(env, key) {
    if (!env || Number(env.v) !== 1 || !env.iv || !env.ct) {
      var bad = new Error('bad-envelope');
      bad.code = 'bad-envelope';
      throw bad;
    }
    var plain = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(env.iv) }, key, b64ToBytes(env.ct)
    );
    return JSON.parse(new TextDecoder().decode(plain));
  }

  function liveApply(data) {
    Live.data = data;
    Live.updatedAt = (data && data.updatedAt) || null;
    Live.state = 'ready';
    Live.message = '';
    liveEmit();
  }

  function liveFail(err, hadData) {
    var code = (err && err.code) || '';
    var name = (err && (err.name || '')) + '';
    var msg = '현황을 불러오지 못했습니다';
    if (code === 'no-file') msg = '아직 올린 현황이 없습니다';
    else if (code === 'bad-envelope') msg = '현황 파일 형식을 읽지 못했습니다';
    else if (name === 'OperationError') msg = '이 PIN으로는 현황을 열 수 없습니다';
    else if (code === 'http') msg = '현황 파일을 받지 못했습니다';
    if (hadData && Live.data) {
      Live.message = msg + ' · 마지막 값을 표시 중';
      Live.state = 'ready';
      liveEmit();
      return;
    }
    Live.data = null;
    liveSet('error', msg);
  }

  /* 잠금 해제 직후: PIN → 키 유도 → 복호화 → 키를 세션에만 보관 */
  async function liveUnlock(pin) {
    if (!pin) return;
    if (!hasSubtle()) {
      liveSet('unsupported', 'https 주소에서만 실시간 연동이 열립니다');
      return;
    }
    Live.busy = true;
    liveSet('loading', '');
    try {
      var env = await liveFetchEnvelope();
      var key = await deriveLiveKey(pin, env.salt, (env.kdf && env.kdf.iter) || env.iter);
      var data = await openEnvelope(env, key);
      Live.key = key;
      try { sessionStorage.setItem(LIVE_KEY_STORE, bytesToB64(await window.crypto.subtle.exportKey('raw', key))); } catch (e) { /* 저장이 막혀도 이번 화면은 동작 */ }
      liveApply(data);
    } catch (err) {
      liveFail(err, false);
    } finally {
      Live.busy = false;
    }
  }

  /* 새로고침: 같은 키로 최신 암호문을 다시 받아 풉니다 */
  async function liveRefresh() {
    if (Live.busy || !Live.key) return;
    Live.busy = true;
    try {
      var env = await liveFetchEnvelope();
      var data = await openEnvelope(env, Live.key);
      liveApply(data);
    } catch (err) {
      liveFail(err, true);
    } finally {
      Live.busy = false;
    }
  }

  /* 탭을 새로 고침해도 세션 키가 남아 있으면 다시 열립니다 */
  async function liveRestore() {
    var raw = null;
    try { raw = sessionStorage.getItem(LIVE_KEY_STORE); } catch (e) { raw = null; }
    if (!raw || !hasSubtle()) {
      if (!raw) liveSet('locked', '');
      else liveSet('unsupported', 'https 주소에서만 실시간 연동이 열립니다');
      return;
    }
    try {
      Live.key = await window.crypto.subtle.importKey(
        'raw', b64ToBytes(raw), 'AES-GCM', true, ['decrypt']
      );
      Live.busy = true;
      liveSet('loading', '');
      var env = await liveFetchEnvelope();
      var data = await openEnvelope(env, Live.key);
      liveApply(data);
    } catch (err) {
      Live.key = null;
      try { sessionStorage.removeItem(LIVE_KEY_STORE); } catch (e) {}
      if ((err && err.code) === 'no-file') liveSet('empty', '아직 올린 현황이 없습니다');
      else liveSet('locked', '');
    } finally {
      Live.busy = false;
    }
  }

  /* 잠글 때: 키와 복호화된 내용을 즉시 지웁니다 */
  function liveForget() {
    Live.key = null;
    Live.data = null;
    Live.updatedAt = null;
    try { sessionStorage.removeItem(LIVE_KEY_STORE); } catch (e) {}
    liveSet('locked', '');
  }

  Live.unlock = liveUnlock;
  Live.refresh = liveRefresh;
  Live.restore = liveRestore;
  Live.forget = liveForget;

  /* 앱에서 쓸 수 있는 최소한의 인터페이스 */
  window.AIOfficeLock = {
    lock: lock,
    isLocked: isLocked
  };
  window.AIOfficeLive = Live;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
