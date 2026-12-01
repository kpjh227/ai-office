/* ============================================================
   나의 AI 오피스 — 3D 미니어처 비서실
   순수 바닐라 JS · 외부 라이브러리 없음
   - 3D 오피스 위 캐릭터 렌더링 / 구역 핀 / 요약 카드
   - 실제 AI 대화(OpenAI · Anthropic · Gemini 다중 키 · NVIDIA NIM)
   - Firebase 동기화(설정값을 넣었을 때만) · 텔레그램 브리지 연동
   - 기존 PIN 잠금(lock.js) · live-status.json 복호화 연동은 그대로 사용
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- 저장 키 ---------------- */
  var LS = {
    cfg: 'aiOffice.v2.cfg',
    chat: 'aiOffice.v2.chat',
    shelf: 'aiOffice.v2.shelf',
    meeting: 'aiOffice.v2.meeting',
    ui: 'aiOffice.v2.ui',
    usage: 'aiOffice.v2.usage'
  };

  var PROVIDERS = {
    openai: { label: 'OpenAI', model: 'gpt-4o-mini' },
    anthropic: { label: 'Anthropic', model: 'claude-3-5-haiku-latest' },
    gemini: { label: 'Gemini', model: 'gemini-2.0-flash' },
    nvidia: { label: 'NVIDIA NIM', model: 'nvidia/nemotron-3.5-bolt-e4b' }
  };

  var STAFF = [
    {
      id: 'nico', name: '니코', rank: '실장', full: '니코 실장', team: 'AI 비서실',
      sprite: 'nico', theme: 'coral', color: '#e07a45',
      duty: '일정 총괄 · 지시 분배 · 요약 보고',
      persona: '너는 사용자의 AI 비서실장 니코다. 일정과 할 일을 총괄하고 팀원에게 일을 나눠 주며, 결론부터 짧고 또렷하게 말한다. 사용자를 "사장님"이라고 부른다.'
    },
    {
      id: 'tax', name: '김민재', rank: '과장', full: '김민재 과장', team: '세무·지원팀',
      sprite: 'minjae', theme: 'mint', color: '#4fae94',
      duty: '홈택스·신고 · 지원사업·바우처 · 복지',
      persona: '너는 세무·지원팀 김민재 과장이다. 홈택스 신고, 지원사업, 복지 혜택을 꼼꼼히 챙기고 기한과 금액을 숫자로 확인해 알려 준다. 차분하고 정확하게 말한다.'
    },
    {
      id: 'life', name: '이하윤', rank: '대리', full: '이하윤 대리', team: '운영·생활팀',
      sprite: 'hayun', theme: 'sky', color: '#6d9bd4',
      duty: '일정·모닝콜 · 구매·배송 · 생활 정보',
      persona: '너는 운영·생활팀 이하윤 대리다. 일정, 모닝콜, 구매와 배송, 생활 정보를 챙긴다. 실용적이고 다정하게, 다음에 할 일을 하나 골라 제안한다.'
    },
    {
      id: 'create', name: '박서준', rank: '사원', full: '박서준 사원', team: '크리에이티브팀',
      sprite: 'seojun', theme: 'rose', color: '#d987a6',
      duty: '웹툰·이미지 · 콘텐츠 기획 · 카피',
      persona: '너는 크리에이티브팀 박서준 사원이다. 웹툰, 이미지, 카피, 콘텐츠 기획을 맡는다. 아이디어를 먼저 제안하고 밝고 경쾌하게 말한다.'
    },
    {
      id: 'yu', name: '최유진', rank: '사원', full: '최유진 사원', team: '자료·고객응대팀',
      sprite: 'yujin', theme: 'lav', color: '#9184cd',
      duty: '자료조사 · 고객응대 · 건강·문화 지원',
      persona: '너는 자료조사·고객응대팀 최유진 사원이다. 자료 조사, 고객 응대, 건강검진과 문화누리카드 같은 생활 지원을 챙긴다. 근거를 함께 적고 친절하게 말한다.'
    }
  ];

  var ZONES = {
    command: { name: '지휘실', emoji: '🗂️', x: 54, y: 24, gate: { x: 54, y: 31 }, desc: '비서실 전체를 지휘하는 자리예요.' },
    meeting: { name: '회의실', emoji: '📣', x: 20, y: 33, gate: { x: 21, y: 38 }, desc: '다섯 비서가 모여 안건을 맞추는 방이에요.' },
    desk: { name: '업무 데스크', emoji: '💻', x: 47, y: 56, gate: { x: 47, y: 48 }, desc: '실제 API가 연결된 비서가 앉아 일하는 자리예요.' },
    shelf: { name: '자료 책꽂이', emoji: '📚', x: 84, y: 34, gate: { x: 79, y: 44 }, desc: '회의 메모와 올린 자료가 꽂히는 책장이에요.' },
    lounge: { name: '라운지', emoji: '☕', x: 73, y: 65, gate: { x: 71, y: 62 }, desc: '데모 모드 비서가 커피를 들고 쉬는 곳이에요.' }
  };

  var HUB = { x: 47, y: 46 };

  /* 좌석 좌표는 assets/office-3d.png 의 실제 가구 위치에서 읽었습니다.
     x,y = 앉는 자리(의자 방석·소파 쿠션), face = 앉았을 때 바라보는 방향,
     mx,my = 그 자리 책상의 모니터 화면 중심(작업 중 빛 이펙트용). */
  var DESK_SEATS = [
    { x: 38.9, y: 61.0, face: -1, mx: 35.9, my: 53.6 },
    { x: 51.8, y: 58.4, face: -1, mx: 49.5, my: 50.0 },
    { x: 64.8, y: 54.3, face: -1, mx: 62.7, my: 46.8 },
    { x: 38.7, y: 77.8, face: -1, mx: 37.3, my: 68.9 },
    { x: 52.8, y: 73.8, face: -1, mx: 51.2, my: 65.0 },
    { x: 66.0, y: 69.3, face: -1, mx: 64.5, my: 61.3 }
  ];
  var LOUNGE_SEATS = [
    { x: 79.6, y: 68.2, face: -1, dy: 0.03 },
    { x: 82.8, y: 71.8, face: -1, dy: 0.03 },
    { x: 66.8, y: 80.2, face: 1 }
  ];
  var MEET_SEATS = [
    { x: 15.0, y: 31.2, face: 1 },
    { x: 22.7, y: 35.3, face: -1 },
    { x: 9.3, y: 36.8, face: 1 },
    { x: 13.6, y: 40.9, face: 1 },
    { x: 22.0, y: 41.6, face: -1 }
  ];
  var COMMAND_SEATS = [
    { x: 47.3, y: 22.8, face: 1 },
    { x: 49.4, y: 34.7, face: -1 },
    { x: 57.7, y: 34.7, face: -1 }
  ];
  var SHELF_SEATS = [
    { x: 78, y: 45 }, { x: 85, y: 46 }, { x: 88, y: 41 },
    { x: 73, y: 44 }, { x: 82, y: 48 }
  ];

  var MAX_CHAT = 140;
  var SPRITE_RATIO = 256 / 320;
  var SPRITE_H = 0.15; /* stage 높이 대비 캐릭터 키 */

  /* ---------------- 작은 도우미 ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function read(key, def) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function clock(ts) {
    var d = new Date(ts || Date.now());
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function dayLabel(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function fmtBytes(n) {
    n = Number(n || 0);
    if (n < 1024) return n + 'B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + 'KB';
    return (n / 1048576).toFixed(1) + 'MB';
  }
  function meta(id) {
    for (var i = 0; i < STAFF.length; i++) if (STAFF[i].id === id) return STAFF[i];
    return STAFF[0];
  }
  function spritePath(id, kind) {
    var m = meta(id);
    return 'assets/chars/' + m.sprite + '-' + (kind || 'stand') + '.png';
  }
  function facePath(id) { return 'assets/chars/' + meta(id).sprite + '-face.png'; }

  var toastTimer = null;
  function toast(text) {
    var wrap = $('#toastWrap');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    wrap.appendChild(el);
    while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  /* ---------------- 설정 상태 ---------------- */
  function defaultCfg() {
    return {
      agents: STAFF.map(function (a) {
        return { id: a.id, provider: 'gemini', model: '', key: '', persona: a.persona };
      }),
      keys: { openai: '', anthropic: '', gemini: '', nvidia: '' },
      geminiBackupKeys: [],
      geminiActiveIdx: 0,
      syncKeys: false,
      tgNotify: false,
      tgReceivePaused: false
    };
  }

  var cfg = read(LS.cfg, null) || defaultCfg();
  (function normalizeCfg() {
    if (!cfg || typeof cfg !== 'object') cfg = defaultCfg();
    if (!cfg.keys) cfg.keys = { openai: '', anthropic: '', gemini: '', nvidia: '' };
    ['openai', 'anthropic', 'gemini', 'nvidia'].forEach(function (p) {
      if (typeof cfg.keys[p] !== 'string') cfg.keys[p] = '';
    });
    if (!Array.isArray(cfg.geminiBackupKeys)) cfg.geminiBackupKeys = [];
    if (typeof cfg.geminiActiveIdx !== 'number') cfg.geminiActiveIdx = 0;
    if (!Array.isArray(cfg.agents)) cfg.agents = defaultCfg().agents;
    /* 기존 저장값에 없는 비서는 기본값으로 채우고, 순서·id는 항상 STAFF 기준으로 유지 */
    cfg.agents = STAFF.map(function (s) {
      var found = null;
      for (var i = 0; i < cfg.agents.length; i++) if (cfg.agents[i] && cfg.agents[i].id === s.id) found = cfg.agents[i];
      return {
        id: s.id,
        provider: (found && PROVIDERS[found.provider]) ? found.provider : 'gemini',
        model: (found && found.model) || '',
        key: (found && found.key) || '',
        persona: (found && found.persona) || s.persona
      };
    });
  })();

  var chat = read(LS.chat, null);
  if (!Array.isArray(chat)) chat = [];
  var shelf = read(LS.shelf, null);
  if (!Array.isArray(shelf)) shelf = [];
  var lastMeeting = read(LS.meeting, null);
  var ui = read(LS.ui, { chatOpen: false, target: 'all', zone: '' });
  var usage = read(LS.usage, { calls: 0, msgs: 0, day: '' });

  function saveCfg() { write(LS.cfg, cfg); }
  function agentCfg(id) {
    for (var i = 0; i < cfg.agents.length; i++) if (cfg.agents[i].id === id) return cfg.agents[i];
    return cfg.agents[0];
  }

  function keyOf(id) {
    var a = agentCfg(id);
    if (a.key && a.key.trim()) return a.key.trim();
    var common = String(cfg.keys[a.provider] || '').trim();
    if (common) return common;
    if (a.provider === 'gemini') {
      /* 예비 키만 있어도 실제 모드로 출근 */
      for (var i = 0; i < cfg.geminiBackupKeys.length; i++) {
        if (String(cfg.geminiBackupKeys[i] || '').trim()) return String(cfg.geminiBackupKeys[i]).trim();
      }
    }
    return '';
  }
  function hasKey(id) { return !!keyOf(id); }
  function realCount() {
    return STAFF.filter(function (s) { return hasKey(s.id); }).length;
  }
  function modelOf(a) {
    var ac = agentCfg(a.id);
    return ac.model && ac.model.trim() ? ac.model.trim() : PROVIDERS[ac.provider].model;
  }

  /* ============================================================
     3D 오피스 캔버스
     ============================================================ */
  var scene = {
    canvas: null, ctx: null, stage: null,
    W: 0, H: 0, dpr: 1,
    raf: 0, last: 0, t: 0,
    imgs: {},
    actors: {},
    hover: null
  };

  function actorOf(id) {
    if (!scene.actors[id]) {
      scene.actors[id] = {
        id: id,
        x: 47, y: 70, path: [], speed: 12,
        facing: 1, bob: Math.random() * 6,
        say: '', sayUntil: 0, home: 'lounge',
        zone: 'lounge', act: 'lounge', seatIdx: 0, seatFace: 1, seatScreen: null, seatDy: 0,
        moving: false, hop: 0, lastLine: ''
      };
    }
    return scene.actors[id];
  }

  /* ---------------- 자율 이동 (autopilot) ----------------
     데모 모드에서도 다섯 명이 4~7초 간격으로 각자 다른 구역을 돌며 일하고 쉽니다.
     회의 소집·카페 휴식처럼 사용자가 직접 부른 동작이 있으면 그동안 자동 이동을 멈춥니다. */
  var AUTO = {
    enabled: true,
    holdUntil: 0,
    nextDue: {},
    idleMin: 4200,
    idleMax: 7000
  };

  var ACTS = {
    desk: { lines: ['보고서 정리 중', '일정 확인 중', '메일 답장 쓰는 중', '자료 정리 중', '다음 할 일 정리 중'] },
    lounge: { lines: ['잠깐 커피 한 잔 ☕', '잠깐 숨 돌리는 중', '물 한 모금 하고 올게요', '창밖 잠깐 보는 중'] },
    shelf: { lines: ['자료 찾아보는 중 📚', '회의 메모 다시 보는 중', '참고 자료 꺼내는 중'] },
    command: { lines: ['전체 현황 점검 중', '지휘실에서 보고 정리 중', '오늘 일정 훑는 중'] },
    meet: { lines: ['아이디어 얘기 중 💬', '짧게 의논 중', '안건 하나 맞추는 중'] }
  };

  function seatListFor(zone) {
    if (zone === 'desk') return DESK_SEATS;
    if (zone === 'lounge') return LOUNGE_SEATS;
    if (zone === 'meeting') return MEET_SEATS;
    if (zone === 'command') return COMMAND_SEATS;
    if (zone === 'shelf') return SHELF_SEATS;
    return [HUB];
  }

  function pickSeat(id, zone, wanted) {
    var seats = seatListFor(zone);
    if (typeof wanted === 'number' && wanted >= 0 && wanted < seats.length) {
      return { idx: wanted, x: seats[wanted].x, y: seats[wanted].y, face: seats[wanted].face, mx: seats[wanted].mx, my: seats[wanted].my, dy: seats[wanted].dy };
    }
    var used = {};
    STAFF.forEach(function (s) {
      if (s.id === id) return;
      var o = actorOf(s.id);
      if ((o.zone || o.home) === zone && typeof o.seatIdx === 'number') used[o.seatIdx] = 1;
    });
    var free = [];
    for (var i = 0; i < seats.length; i++) if (!used[i]) free.push(i);
    if (!free.length) { for (var j = 0; j < seats.length; j++) free.push(j); }
    var idx = free[Math.floor(Math.random() * free.length)];
    return { idx: idx, x: seats[idx].x, y: seats[idx].y, face: seats[idx].face, mx: seats[idx].mx, my: seats[idx].my, dy: seats[idx].dy };
  }

  function distTo(a, p) {
    var dx = a.x - p.x, dy = a.y - p.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function zoneGate(zone) { return ZONES[zone] ? ZONES[zone].gate : HUB; }
  function actorZone(id) { var a = actorOf(id); return a.zone || a.home || 'lounge'; }
  function zoneDwellers(zone) {
    return STAFF.filter(function (s) { return actorZone(s.id) === zone; });
  }
  function meetingCount() { return zoneDwellers('meeting').length; }
  function freeSeatCount(zone) {
    var seats = seatListFor(zone), used = {};
    zoneDwellers(zone).forEach(function (s) {
      var o = actorOf(s.id);
      if (typeof o.seatIdx === 'number') used[o.seatIdx] = 1;
    });
    return Math.max(0, seats.length - Object.keys(used).length);
  }

  function homeZoneFor(id) { return hasKey(id) ? 'desk' : 'lounge'; }
  /* 집(라운지/데스크) 자리가 다 찼으면 빈 자리가 있는 곳으로 보냅니다. */
  function homeWithRoom(id) {
    var home = homeZoneFor(id);
    if (freeSeatCount(home) > 0) return home;
    if (freeSeatCount('shelf') > 0) return 'shelf';
    return home;
  }
  function actOf(id) { var a = actorOf(id); return a.act || actorZone(id); }
  function actSummary(id) {
    var set = ACTS[actOf(id)] || ACTS.desk;
    return set.lines[0];
  }
  function activityLine(id) {
    var a = actorOf(id);
    var act = actOf(id);
    /* 회의실에 혼자 있을 때는 대화 대신 안건을 정리하는 중으로 */
    if (act === 'meet' && meetingCount() < 2) {
      a.lastLine = '회의실에서 안건 정리 중';
      return a.lastLine;
    }
    var set = ACTS[act] || ACTS.desk;
    var pool = set.lines.filter(function (l) { return l !== a.lastLine; });
    if (!pool.length) pool = set.lines;
    var line = pool[Math.floor(Math.random() * pool.length)];
    a.lastLine = line;
    return line;
  }
  function bubbleRoom(id) {
    var now = Date.now(), n = 0, near = false;
    var me = id ? actorOf(id) : null;
    STAFF.forEach(function (s) {
      var a = actorOf(s.id);
      if (!(a.say && a.sayUntil > now)) return;
      n++;
      /* 바로 옆 사람의 말풍선과는 겹치므로 양보합니다. */
      if (me && s.id !== id && distTo(me, a) < 14) near = true;
    });
    return !near && n < 2;
  }

  function scheduleNext(id, lo, hi) {
    AUTO.nextDue[id] = Date.now() + lo + Math.random() * (hi - lo);
  }

  /* 현재 구역 문 → 중앙 복도 → 목적지 구역 문 → 목적지 자리 순서로 걷습니다. */
  function moveTo(id, zone, opts) {
    opts = opts || {};
    var a = actorOf(id);
    var from = a.zone || zone;
    var seat = pickSeat(id, zone, opts.seat);
    var path = [];
    if (from !== zone) {
      var g1 = zoneGate(from), g2 = zoneGate(zone);
      if (distTo(a, g1) > 3) path.push({ x: g1.x, y: g1.y });
      if (distTo(a, HUB) > 3) path.push({ x: HUB.x, y: HUB.y });
      if (distTo(HUB, g2) > 2.5) path.push({ x: g2.x, y: g2.y });
    }
    a.zone = zone;
    a.seatIdx = seat.idx;
    a.seatFace = seat.face || 1;
    a.seatDy = seat.dy || 0;
    a.seatScreen = (typeof seat.mx === 'number') ? { x: seat.mx, y: seat.my } : null;
    a.act = opts.act || (zone === 'meeting' ? 'meet' : zone);
    a.path = path.concat([{ x: seat.x, y: seat.y }]);
    a.moving = true;
    AUTO.nextDue[id] = Date.now() + 24000; /* 걷는 동안 다음 이동 예약은 미룸 */
    if (!path.length && distTo(a, seat) < 0.8) {
      a.path = [];
      a.moving = false;
      onArrive(id);
    }
  }

  function onArrive(id) {
    var a = actorOf(id);
    a.hop = 1;
    var hasBubble = a.say && a.sayUntil > Date.now();
    if (!hasBubble && bubbleRoom(id)) say(id, activityLine(id));
    scheduleNext(id, AUTO.idleMin, AUTO.idleMax);
    if (!ui.zone || ui.zone === 'desk' || ui.zone === 'lounge') renderZone();
  }

  function wander(id) {
    var cur = actorZone(id);
    var weights = hasKey(id)
      ? [['desk', 0.6], ['shelf', 0.14], ['command', 0.14], ['meeting', 0.08], ['lounge', 0.04]]
      : [['desk', 0.34], ['lounge', 0.2], ['shelf', 0.16], ['command', 0.12], ['meeting', 0.18]];
    var options = [], total = 0;
    weights.forEach(function (w) {
      var zone = w[0], wt = w[1];
      /* 같은 자리에 계속 머물지 않게 하되, 실제 비서의 업무 데스크는 우선 유지 */
      if (zone === cur) wt *= (hasKey(id) && zone === 'desk') ? 2 : 0.25;
      if (zone === 'meeting' && cur !== 'meeting' && meetingCount() >= 2) wt = 0; /* 1~2명만 */
      /* 자리가 다 찬 구역으로는 앉으러 가지 않습니다 */
      if (zone !== 'shelf' && cur !== zone && freeSeatCount(zone) === 0) wt = 0;
      if (wt <= 0) return;
      options.push({ zone: zone, wt: wt });
      total += wt;
    });
    if (!total) return scheduleNext(id, 1600, 3200);
    var r = Math.random() * total, pick = options[0].zone;
    for (var i = 0; i < options.length; i++) {
      r -= options[i].wt;
      if (r <= 0) { pick = options[i].zone; break; }
    }
    moveTo(id, pick, {});
  }

  function autoTick() {
    if (!AUTO.enabled) return;
    var now = Date.now();
    if (AUTO.holdUntil && now < AUTO.holdUntil) return;
    STAFF.forEach(function (s) {
      var a = actorOf(s.id);
      if (a.path.length || a.moving) return;
      var due = AUTO.nextDue[s.id];
      if (typeof due !== 'number') { scheduleNext(s.id, 1400, 3200); return; }
      if (now < due) return;
      wander(s.id);
    });
  }

  function placeActor(id, zone, instant) {
    var a = actorOf(id);
    a.home = zone;
    if (instant) {
      var seat = pickSeat(id, zone);
      a.x = seat.x; a.y = seat.y;
      a.zone = zone; a.seatIdx = seat.idx;
      a.seatFace = seat.face || 1;
      a.seatDy = seat.dy || 0;
      a.seatScreen = (typeof seat.mx === 'number') ? { x: seat.mx, y: seat.my } : null;
      a.act = zone === 'meeting' ? 'meet' : zone;
      a.path = []; a.moving = false; a.hop = 0;
      scheduleNext(id, AUTO.idleMin, AUTO.idleMax);
      return;
    }
    moveTo(id, zone, {});
  }

  function placeEveryone(instant) {
    /* 먼저 모두 자리를 비워 두고 순서대로 앉혀서 같은 자리에 겹치지 않게 합니다. */
    STAFF.forEach(function (s) {
      var a = actorOf(s.id);
      a.zone = '';
      a.seatIdx = -1;
    });
    STAFF.forEach(function (s, i) {
      placeActor(s.id, homeWithRoom(s.id), instant);
      if (instant) AUTO.nextDue[s.id] = Date.now() + 2400 + i * 900 + Math.random() * 1500;
    });
  }

  function clickLine(id) {
    var a = actorOf(id);
    if (a.path.length) {
      var zn = ZONES[a.zone] ? ZONES[a.zone].name : '';
      return zn ? zn + ' 쪽으로 가는 중이에요' : '잠깐 다녀올게요';
    }
    return activityLine(id);
  }

  function loadSprites() {
    STAFF.forEach(function (s) {
      var img = new Image();
      img.src = spritePath(s.id, 'stand');
      scene.imgs[s.id] = img;
      var sit = new Image();
      sit.src = spritePath(s.id, 'sit');
      scene.imgs[s.id + '~sit'] = sit;
    });
  }

  function resizeScene() {
    if (!scene.stage || !scene.canvas) return;
    var rect = scene.stage.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    scene.W = Math.max(1, Math.round(rect.width));
    scene.H = Math.max(1, Math.round(rect.height));
    scene.dpr = dpr;
    scene.canvas.width = Math.round(scene.W * dpr);
    scene.canvas.height = Math.round(scene.H * dpr);
    scene.ctx = scene.canvas.getContext('2d');
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  /* ---------------- 착석 반응 ----------------
     의자·소파에 도착하면 -sit.png 로 바꿔 앉고 자리마다 다른 반응을 보입니다.
     desk: 타자 치는 리듬 + 모니터 화면 빛 / lounge: 느긋한 호흡 + ☕
     meet: 💬 / command: 📋 현황 점검 */
  var SIT_KIND = { desk: 'type', lounge: 'rest', meet: 'talk', command: 'check' };
  var SIT_SCALE = 0.92; /* 앉은 모습은 서 있는 모습보다 조금 작게 */
  var SIT_FOOT = 0.36; /* 좌석 기준점에서 스프라이트 바닥까지 (스프라이트 높이 대비) */

  function sitKind(a) {
    if (a.path.length || a.moving) return '';
    return SIT_KIND[a.act || a.zone] || '';
  }

  /* 책상 모니터에서 새어 나오는 작업 중 빛과 흐르는 코드 줄 */
  function drawScreenLight(ctx, a) {
    var s = a.seatScreen;
    if (!s) return;
    var cx = (s.x / 100) * scene.W;
    var cy = (s.y / 100) * scene.H;
    var sw = Math.max(5, scene.W * 0.045);
    var sh = Math.max(4, scene.H * 0.038);
    var pulse = 0.5 + 0.5 * Math.sin(scene.t * 3.1 + a.bob);
    ctx.save();
    var g = ctx.createRadialGradient(cx, cy, 1, cx, cy, sw * 2.0);
    g.addColorStop(0, 'rgba(255, 247, 222, ' + (0.30 + pulse * 0.22).toFixed(3) + ')');
    g.addColorStop(0.5, 'rgba(255, 240, 205, ' + (0.10 + pulse * 0.10).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255, 236, 190, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, sw * 2.0, sh * 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
    /* 화면 위를 흐르는 작은 코드 줄 */
    ctx.fillStyle = 'rgba(178, 232, 255, ' + (0.35 + pulse * 0.45).toFixed(3) + ')';
    for (var i = 0; i < 3; i++) {
      var seed = Math.floor(scene.t * 1.7 + i * 1.7 + a.bob);
      var lw = sw * (0.22 + 0.30 * ((Math.sin(seed * 2.3) + 1) / 2));
      var ly = cy - sh * 0.34 + sh * 0.27 * i;
      roundRect(ctx, cx - sw * 0.32, ly, lw, Math.max(1, sh * 0.075), 1.2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* 앉은 자리에서 떠오르는 작은 반응 아이콘 (☕ · 💬 · 📋) */
  function drawReaction(ctx, kind, a, px, top, h, w) {
    var icon = kind === 'rest' ? '☕' : (kind === 'talk' ? '💬' : '📋');
    var fs = clamp(Math.round(h * 0.135), 8, 14);
    var bx = px + (a.seatFace < 0 ? -w * 0.46 : w * 0.46);
    var by = top + h * 0.30 + Math.sin(scene.t * 1.9 + a.bob) * h * 0.014;
    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = 'rgba(255, 253, 248, .9)';
    ctx.beginPath();
    ctx.arc(bx, by, fs * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(210, 192, 168, .55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = fs + 'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, bx, by + fs * 0.06);
    ctx.restore();
  }

  function drawActor(ctx, a, placedTags) {
    var id = a.id;
    var m = meta(id);
    var px = (a.x / 100) * scene.W;
    var py = (a.y / 100) * scene.H;
    var h = scene.H * SPRITE_H;
    var w = h * SPRITE_RATIO;
    var kind = sitKind(a);
    var hStand = h;
    var walkBob = a.path.length ? Math.abs(Math.sin(scene.t * 9 + a.bob)) * hStand * 0.035 : 0;
    var hop = a.hop > 0 ? Math.sin(a.hop * Math.PI) * hStand * 0.075 : 0;
    var breathe = 0, typeBob = 0, sway = 0, bottom;
    if (kind) {
      h = hStand * SIT_SCALE;
      /* 앉은 자세: 엉덩이를 좌석에 붙이고 다리는 의자 앞으로 */
      var br = kind === 'rest'
        ? Math.sin(scene.t * 1.15 + a.bob) * h * 0.012
        : Math.sin(scene.t * 1.7 + a.bob) * h * 0.005;
      if (kind === 'type') {
        typeBob = (Math.sin(scene.t * 12.4 + a.bob) * 0.6 + Math.sin(scene.t * 7.1 + a.bob * 2.3) * 0.4) * h * 0.007;
        sway = Math.sin(scene.t * 4.2 + a.bob) * h * 0.004;
      }
      bottom = py + h * (SIT_FOOT + (a.seatDy || 0)) + hop * 0.35 + br + typeBob;
    } else {
      breathe = Math.sin(scene.t * 1.7 + a.bob) * h * 0.006;
      bottom = py + walkBob * 0.4 - hop + breathe;
    }
    w = h * SPRITE_RATIO;
    var top = bottom - h;
    var real = hasKey(id);

    /* 책상 모니터 빛은 캐릭터 뒤에 깔아 캐릭터를 가리지 않게 */
    if (kind === 'type') drawScreenLight(ctx, a);

    /* 바닥 그림자 (앉았을 때는 의자 그림자가 이미 있어 생략) */
    if (!kind) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#3a2a1a';
      ctx.beginPath();
      ctx.ellipse(px, py - 1, w * 0.24, h * 0.032, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /* 캐릭터 */
    var img = scene.imgs[kind ? id + '~sit' : id];
    if (img && img.complete && img.naturalWidth) {
      ctx.save();
      ctx.translate(px + sway, bottom);
      var dir = kind ? (a.seatFace || 1) : a.facing;
      if (dir < 0) ctx.scale(-1, 1);
      try { ctx.drawImage(img, -w / 2, -h, w, h); } catch (e) { /* 그리기 실패는 무시 */ }
      ctx.restore();
    } else {
      /* 이미지 로딩 전 폴백: 작은 클레이 블롭 */
      ctx.save();
      ctx.fillStyle = m.color;
      roundRect(ctx, px - w * 0.2, py - h * 0.55, w * 0.4, h * 0.5, w * 0.2);
      ctx.fill();
      ctx.fillStyle = '#ffe3cd';
      ctx.beginPath();
      ctx.arc(px, py - h * 0.68, w * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /* 상태 점 */
    ctx.save();
    ctx.fillStyle = real ? '#3fbf82' : '#e0ab52';
    ctx.beginPath();
    ctx.arc(px + w * 0.34, top + h * 0.1, Math.max(2, w * 0.045), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    /* 이름표 */
    var fs = clamp(Math.round(h * 0.068), 7.5, 11);
    ctx.save();
    ctx.font = '800 ' + fs + 'px -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    var name = m.name;
    var tw = ctx.measureText(name).width;
    var bw = tw + fs * 1.25;
    var bh = fs + 6.5;
    var bx = px - bw / 2;
    var by = top - bh - 3;
    if (placedTags) {
      /* 이름표가 겹치면 위로 올리고, 그래도 겹치면 좌우로 살짝 비켜 놓습니다. */
      var baseBx = bx, baseBy = by;
      var offs = [0, -bw * 0.55, bw * 0.55, -bw * 0.95, bw * 0.95];
      var settled = false;
      for (var oi = 0; oi < offs.length && !settled; oi++) {
        var tx = baseBx + offs[oi], ty = baseBy;
        if (tx < 2 || tx + bw > scene.W - 2) continue;
        for (var guard = 0; guard < 12; guard++) {
          var hit = false;
          for (var i = 0; i < placedTags.length; i++) {
            var r = placedTags[i];
            if (tx < r.x + r.w + 2.5 && tx + bw + 2.5 > r.x && ty < r.y + r.h + 2 && ty + bh + 2 > r.y) { hit = true; break; }
          }
          if (!hit) { bx = tx; by = ty; settled = true; break; }
          ty -= bh + 2.5;
        }
      }
      if (by < 3) by = 3;
      placedTags.push({ x: bx, y: by, w: bw, h: bh });
    }
    var shifted = (top - bh - 4) - by;
    if (bx !== px - bw / 2 || shifted > 3) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,253,248,.75)';
      ctx.lineWidth = 1;
      var cx = clamp(px, bx + 3, bx + bw - 3);
      ctx.beginPath();
      ctx.moveTo(cx, by + bh);
      ctx.lineTo(px, top - 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = '#fffdf8';
    roundRect(ctx, bx, by, bw, bh, bh / 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#4b3b2e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, px, by + bh / 2 + 0.5);
    ctx.restore();

    /* 앉은 자리의 반응 아이콘 (☕ · 💬 · 📋) — 타자는 모니터 빛으로 보여 줍니다 */
    if (kind && kind !== 'type') drawReaction(ctx, kind, a, px, top, h, w);

    /* 말풍선 */
    if (a.say && a.sayUntil > Date.now()) {
      var maxW = Math.min(scene.W * 0.42, 186);
      ctx.save();
      var bfont = clamp(Math.round(h * 0.056), 7.5, 10);
      ctx.font = '600 ' + bfont + 'px -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      var words = String(a.say).split(' ');
      var lines = [], line = '';
      words.forEach(function (wd) {
        var test = line ? line + ' ' + wd : wd;
        if (ctx.measureText(test).width > maxW - 16 && line) { lines.push(line); line = wd; }
        else line = test;
      });
      if (line) lines.push(line);
      lines = lines.slice(0, 2);
      var lh = bfont * 1.35;
      var boxW = 0;
      lines.forEach(function (l) { boxW = Math.max(boxW, ctx.measureText(l).width); });
      boxW = Math.min(maxW, boxW + 16);
      var boxH = lines.length * lh + 10;
      var bxx = clamp(px - boxW / 2, 4, scene.W - boxW - 4);
      var byy = Math.max(4, by - boxH - 7);
      ctx.fillStyle = 'rgba(255,253,248,.97)';
      ctx.strokeStyle = 'rgba(200,180,155,.7)';
      ctx.lineWidth = 1;
      roundRect(ctx, bxx, byy, boxW, boxH, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5b4838';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      lines.forEach(function (l, i) { ctx.fillText(l, bxx + 8, byy + 6 + i * lh); });
      ctx.restore();
    }
  }

  function stepScene(dt) {
    var changed = false;
    STAFF.forEach(function (s) {
      var a = actorOf(s.id);
      if (a.hop > 0) a.hop = Math.max(0, a.hop - dt * 2.4);
      if (!a.path.length) return;
      var tgt = a.path[0];
      var dx = tgt.x - a.x, dy = tgt.y - a.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var step = a.speed * dt;
      if (dist <= step) {
        a.x = tgt.x; a.y = tgt.y;
        a.path.shift();
        changed = true;
        if (!a.path.length && a.moving) { a.moving = false; onArrive(s.id); }
      } else {
        a.x += (dx / dist) * step;
        a.y += (dy / dist) * step;
        if (Math.abs(dx) > 0.15) a.facing = dx < 0 ? -1 : 1;
        changed = true;
      }
    });
    return changed;
  }

  function paintScene() {
    if (!scene.ctx) return;
    var ctx = scene.ctx;
    ctx.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0);
    ctx.clearRect(0, 0, scene.W, scene.H);
    var order = STAFF.slice().sort(function (a, b) {
      return actorOf(a.id).y - actorOf(b.id).y;
    });
    var placedTags = [];
    order.forEach(function (s) { drawActor(ctx, actorOf(s.id), placedTags); });
  }

  function loop(now) {
    scene.raf = requestAnimationFrame(loop);
    if (!scene.last) scene.last = now;
    var dt = Math.min(0.05, (now - scene.last) / 1000);
    scene.last = now;
    if (document.hidden) return;
    scene.t += dt;
    autoTick();
    stepScene(dt);
    paintScene();
  }

  function startScene() {
    scene.stage = $('#stage');
    scene.canvas = $('#scene');
    if (!scene.stage || !scene.canvas) return;
    resizeScene();
    loadSprites();
    placeEveryone(true);
    if (window.ResizeObserver) {
      new ResizeObserver(function () { resizeScene(); paintScene(); }).observe(scene.stage);
    } else {
      window.addEventListener('resize', function () { resizeScene(); paintScene(); });
    }
    if (!scene.raf) scene.raf = requestAnimationFrame(loop);
  }

  /* ============================================================
     구역 핀 · 요약 카드
     ============================================================ */
  function buildPins() {
    var layer = $('#pinLayer');
    if (!layer) return;
    layer.innerHTML = '';
    Object.keys(ZONES).forEach(function (key) {
      var z = ZONES[key];
      var pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'pin';
      pin.setAttribute('data-zone', key);
      pin.style.left = z.x + '%';
      pin.style.top = z.y + '%';
      pin.setAttribute('aria-label', z.name + ' 구역 열기');
      pin.innerHTML = '<span class="pin-dot" aria-hidden="true"></span><span class="pin-text">' + esc(z.name) +
        '<small>탭해서 열기</small></span>';
      layer.appendChild(pin);
    });

    layer.addEventListener('click', function (ev) {
      var pin = ev.target.closest ? ev.target.closest('.pin') : null;
      if (!pin) return;
      ev.stopPropagation();
      var key = pin.getAttribute('data-zone');
      openZone(key, true);
    });
  }

  function clearPinSheet() {
    var s = $('.pin-sheet');
    if (s && s.parentNode) s.parentNode.removeChild(s);
  }

  function openZone(key, fromPin) {
    ui.zone = key;
    write(LS.ui, ui);
    $$('.pin').forEach(function (p) { p.classList.toggle('is-open', p.getAttribute('data-zone') === key); });
    clearPinSheet();
    var pinEl = $('.pin[data-zone="' + key + '"]');
    if (pinEl) {
      var small = pinEl.querySelector('.pin-text small');
      if (small) small.textContent = '구역 요약 열림';
    }
    renderZone();
    if (window.innerWidth < 980) {
      var panel = $('#zonePanel');
      if (panel && panel.getBoundingClientRect().top > window.innerHeight * 0.75) {
        try { panel.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* 무시 */ }
      }
    }
  }

  function closeZone() {
    ui.zone = '';
    write(LS.ui, ui);
    $$('.pin').forEach(function (p) {
      p.classList.remove('is-open');
      var sm = p.querySelector('.pin-text small');
      if (sm) sm.textContent = '탭해서 열기';
    });
    clearPinSheet();
    renderZone();
  }

  function liveData() { return window.AIOfficeLive && window.AIOfficeLive.state === 'ready' ? window.AIOfficeLive.data : null; }

  function staffLiveLine(id) {
    var d = liveData();
    if (!d || !d.staff) return '';
    return String(d.staff[id] || '');
  }

  function statsRow(total, real, demo) {
    return '<div class="zone-stats">' +
      '<div class="zone-stat"><b>' + total + '</b><span>전체 비서</span></div>' +
      '<div class="zone-stat"><b>' + real + '</b><span>실제 API</span></div>' +
      '<div class="zone-stat"><b>' + demo + '</b><span>데모</span></div>' +
      '</div>';
  }

  function zoneBodyHtml(key) {
    var real = realCount(), demo = STAFF.length - real;
    var d = liveData();

    if (key === 'command') {
      var ags = (d && Array.isArray(d.agendas) ? d.agendas : []).slice(0, 3);
      var list = ags.length ? ags.map(function (a) {
        var st = a.status === 'done' ? '완료' : (a.status === 'doing' ? '진행' : '대기');
        var cls = a.status === 'done' ? 'is-done' : (a.status === 'doing' ? 'is-doing' : 'is-waiting');
        return '<div class="agenda-row"><div class="ag-main"><b>' + esc(a.title || '') + '</b>' +
          '<small>' + esc(a.owner || '') + (a.due ? ' · ' + esc(dayLabel(a.due)) + '까지' : '') + '</small></div>' +
          '<span class="ag-tag ' + cls + '">' + st + '</span></div>';
      }).join('') : '<p class="zone-desc">암호를 풀면 실제 안건이 여기에 올라옵니다.</p>';
      return '<div class="zone-eyebrow"><span>🗂️ 지휘실</span><span>' + (d ? '📡 실시간' : '🔒 잠김') + '</span></div>' +
        '<h3 class="zone-title"><span class="zone-emoji">🗂️</span>비서실 요약</h3>' +
        statsRow(STAFF.length, real, demo) +
        (d && d.headline ? '<p class="zone-headline">' + esc(d.headline) + '</p>' : '') +
        '<div class="mini-list">' + list + '</div>';
    }

    if (key === 'desk') {
      var workers = zoneDwellers('desk');
      var body;
      if (!workers.length) {
        body = '<p class="zone-desc">지금은 데스크가 비어 있어요. 비서들이 오피스 곳곳을 돌며 일하고 있습니다. ⚙️ 설정에서 키를 넣으면 이 자리로 출근해요.</p>';
      } else {
        body = '<ul class="mini-list">' + workers.map(function (s) {
          var ac = agentCfg(s.id);
          var live = staffLiveLine(s.id);
          var sub = hasKey(s.id) ? (PROVIDERS[ac.provider].label + ' · ' + modelOf(s)) : ('데모 모드 · ' + actSummary(s.id));
          var tag = hasKey(s.id) ? '<span class="mi-tag is-real">근무</span>' : '<span class="mi-tag is-demo">데모</span>';
          return '<li class="mini-item"><img src="' + facePath(s.id) + '" alt="" /><div class="mi-main"><b>' + esc(s.full) + '</b>' +
            '<span>' + esc(sub) + (live ? ' · ' + esc(live) : '') + '</span></div>' + tag + '</li>';
        }).join('') + '</ul>';
      }
      return '<div class="zone-eyebrow"><span>💻 업무 데스크</span><span>' + workers.length + '명 근무</span></div>' +
        '<h3 class="zone-title"><span class="zone-emoji">💻</span>근무 중인 비서</h3>' + body;
    }

    if (key === 'meeting') {
      var memo = lastMeeting;
      return '<div class="zone-eyebrow"><span>📣 회의실</span><span>' + (memo ? dayLabel(memo.ts) + ' 회의' : '대기') + '</span></div>' +
        '<h3 class="zone-title"><span class="zone-emoji">📣</span>회의실</h3>' +
        (memo
          ? '<p class="zone-desc"><b>' + esc(memo.topic) + '</b><br />' + esc(String(memo.summary || '').slice(0, 140)) + '</p>'
          : '<p class="zone-desc">아직 회의 기록이 없어요. 안건 하나만 정하면 다섯 명이 모여 짧게 정리합니다.</p>');
    }

    if (key === 'shelf') {
      var size = shelf.reduce(function (n, it) { return n + (it.size || 0); }, 0);
      return '<div class="zone-eyebrow"><span>📚 자료 책꽂이</span><span>' + shelf.length + '개</span></div>' +
        '<h3 class="zone-title"><span class="zone-emoji">📚</span>자료실</h3>' +
        '<p class="zone-desc">회의 메모와 올린 자료가 여기에 꽂힙니다. 지금은 <b>' + shelf.length + '개</b> · <b>' + fmtBytes(size) + '</b>를 보관 중이에요.</p>' +
        (lastMeeting ? '<p class="zone-desc">최근 회의: ' + esc(lastMeeting.topic) + '</p>' : '');
    }

    if (key === 'lounge') {
      var rest = zoneDwellers('lounge');
      return '<div class="zone-eyebrow"><span>☕ 라운지</span><span>' + rest.length + '명 휴식</span></div>' +
        '<h3 class="zone-title"><span class="zone-emoji">☕</span>쉬는 중인 비서</h3>' +
        (rest.length
          ? '<ul class="mini-list">' + rest.map(function (s) {
            return '<li class="mini-item"><img src="' + facePath(s.id) + '" alt="" /><div class="mi-main"><b>' + esc(s.name) + '</b><span>' + esc(actSummary(s.id)) + '</span></div><span class="mi-tag is-demo">휴식</span></li>';
          }).join('') + '</ul>'
          : '<p class="zone-desc">지금은 라운지가 조용하네요. 비서들이 다른 구역에서 일하고 있어요.</p>');
    }

    /* 기본: 오늘의 비서실 */
    return '<h3 class="zone-title"><span class="zone-emoji">🏢</span>오늘의 비서실</h3>' +
      statsRow(STAFF.length, real, demo) +
      (d && d.headline ? '<p class="zone-headline">' + esc(d.headline) + '</p>' : '') +
      '<ul class="mini-list">' + STAFF.map(function (s) {
        var live = staffLiveLine(s.id);
        return '<li class="mini-item"><img src="' + facePath(s.id) + '" alt="" /><div class="mi-main"><b>' + esc(s.full) + '</b><span>' +
          esc(live || (actSummary(s.id) + ' · ' + s.duty)) + '</span></div><span class="mi-tag ' + (hasKey(s.id) ? 'is-real' : 'is-demo') + '">' +
          (hasKey(s.id) ? '실제' : '데모') + '</span></li>';
      }).join('') + '</ul>';
  }

  function zoneActionsHtml(key) {
    if (key === 'command') {
      return '<button class="btn primary" type="button" data-act="status">📊 상태창</button>' +
        '<button class="btn ghost" type="button" data-act="settings">⚙️ 설정</button>' +
        '<button class="btn ghost" type="button" data-act="meeting">📣 회의</button>';
    }
    if (key === 'desk') {
      return '<button class="btn primary" type="button" data-act="settings">🔑 키 넣고 출근시키기</button>' +
        '<button class="btn ghost" type="button" data-act="status">📊 상태창</button>';
    }
    if (key === 'meeting') {
      return '<button class="btn primary" type="button" data-act="meeting">📣 회의 소집</button>' +
        '<button class="btn ghost" type="button" data-act="shelf">📚 회의 메모</button>';
    }
    if (key === 'shelf') {
      return '<button class="btn primary" type="button" data-act="shelf">📚 자료실 열기</button>' +
        '<button class="btn ghost" type="button" data-act="meeting">📣 회의 소집</button>';
    }
    if (key === 'lounge') {
      return '<button class="btn primary" type="button" data-act="cafe">☕ 카페 휴식</button>' +
        '<button class="btn ghost" type="button" data-act="settings">🔑 키 넣기</button>';
    }
    return '<button class="btn primary" type="button" data-act="status">📊 상태창</button>' +
      '<button class="btn ghost" type="button" data-act="settings">⚙️ 설정</button>' +
      '<button class="btn ghost" type="button" data-act="meeting">📣 회의</button>';
  }

  function renderZone() {
    var body = $('#zpBody'), acts = $('#zpActions');
    if (!body) return;
    var key = ui.zone || '';
    if (key && ZONES[key]) {
      body.innerHTML = '<div class="zone-eyebrow"><span>' + ZONES[key].emoji + ' ' + esc(ZONES[key].name) + '</span>' +
        '<button class="mini-btn" type="button" data-act="zone-close">✕ 기본 요약</button></div>' +
        '<div class="zone-body-inner">' + zoneBodyHtml(key) + '</div>';
      /* 첫 eyebrow 는 공통 헤더라 중복되므로 구역 본문의 eyebrow 는 숨김 */
      var inner = body.querySelector('.zone-body-inner');
      var dup = inner ? inner.querySelector('.zone-eyebrow') : null;
      if (dup) dup.style.display = 'none';
    } else {
      body.innerHTML = zoneBodyHtml('');
    }
    acts.innerHTML = zoneActionsHtml(key);
  }

  /* ============================================================
     채팅
     ============================================================ */
  var TARGETS = [{ id: 'all', name: '전체' }].concat(STAFF.map(function (s) { return { id: s.id, name: s.name }; }));

  function renderTargets() {
    var row = $('#targetRow');
    if (!row) return;
    row.innerHTML = TARGETS.map(function (t) {
      var face = t.id === 'all' ? '' : '<img src="' + facePath(t.id) + '" alt="" />';
      return '<button class="target-chip' + (ui.target === t.id ? ' is-on' : '') + '" type="button" role="tab" aria-selected="' +
        (ui.target === t.id) + '" data-target="' + t.id + '">' + face + esc(t.name) + '</button>';
    }).join('');
  }

  function pushChat(msg) {
    chat.push(msg);
    if (chat.length > MAX_CHAT) chat = chat.slice(-MAX_CHAT);
    write(LS.chat, chat);
    renderChat();
  }

  function renderChat() {
    var log = $('#chatLog');
    if (!log) return;
    var nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
    if (!chat.length) {
      log.innerHTML = '<div class="msg is-system"><div class="bubble">3D 오피스가 문을 열었어요. 아래에서 비서를 골라 말을 걸어 보세요.</div></div>';
    } else {
      log.innerHTML = chat.map(function (m) {
        if (m.role === 'system') {
          return '<div class="msg is-system"><div class="bubble">' + esc(m.text) + '</div></div>';
        }
        if (m.role === 'user') {
          return '<div class="msg is-me"><div class="msg-body"><div class="msg-name">나</div><div class="bubble">' + esc(m.text) + '</div></div></div>';
        }
        var id = m.agentId || 'nico';
        return '<div class="msg"><img class="msg-av" src="' + facePath(id) + '" alt="" />' +
          '<div class="msg-body"><div class="msg-name">' + esc(m.name || meta(id).full) +
          (m.live ? '<span class="msg-live-tag">실제 AI</span>' : '') + '</div>' +
          '<div class="bubble">' + linkify(esc(m.text)) + '</div></div></div>';
      }).join('');
    }
    if (nearBottom) log.scrollTop = log.scrollHeight;
  }

  function linkify(s) {
    return s.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  }

  function showTyping(agentId) {
    var log = $('#chatLog');
    if (!log) return null;
    var el = document.createElement('div');
    el.className = 'msg';
    el.id = 'typingMsg';
    el.innerHTML = '<img class="msg-av" src="' + facePath(agentId) + '" alt="" />' +
      '<div class="msg-body"><div class="msg-name">' + esc(meta(agentId).full) + '</div>' +
      '<div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div></div>';
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function hideTyping() {
    var el = $('#typingMsg');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function bumpUsage(kind) {
    var today = new Date().toISOString().slice(0, 10);
    if (usage.day !== today) { usage.day = today; }
    if (kind === 'calls') usage.calls = (usage.calls || 0) + 1;
    if (kind === 'msgs') usage.msgs = (usage.msgs || 0) + 1;
    write(LS.usage, usage);
  }

  function say(id, text) {
    var a = actorOf(id);
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (t.length > 44) t = t.slice(0, 43) + '…';
    a.say = t;
    a.sayUntil = Date.now() + 6000;
  }

  /* ---------------- 데모 응답 ---------------- */
  function pickLiveAgenda(tag) {
    var d = liveData();
    if (!d || !Array.isArray(d.agendas)) return null;
    for (var i = 0; i < d.agendas.length; i++) {
      if (!tag || d.agendas[i].tag === tag) return d.agendas[i];
    }
    return null;
  }

  function demoAnswer(agentId, text) {
    var t = String(text || '');
    var d = liveData();
    var ag = pickLiveAgenda(agentId === 'tax' ? 'tax' : (agentId === 'life' ? 'life' : (agentId === 'yu' ? 'yu' : (agentId === 'create' ? 'create' : 'nico'))));
    var liveLine = staffLiveLine(agentId);

    if (agentId === 'nico') {
      if (/회의/.test(t)) return '회의부터 열게요. 안건 한 줄만 주시면 다섯 명이 회의실로 모여 3분 안에 정리하겠습니다.';
      if (/자료|책|메모/.test(t)) return '자료실에 회의 메모와 올린 파일을 모아 두고 있어요. 📚 자료실에서 바로 열어 보실 수 있습니다.';
      if (/일정|할 일|오늘/.test(t)) {
        return '오늘은 팀별로 이렇게 나눠 두었어요. ' + (ag ? '가장 급한 건 「' + ag.title + '」입니다. ' : '') +
          (liveLine ? '니코는 지금 ' + liveLine + ' 중이에요.' : '키를 넣어 주시면 실제 AI로 바로 이어서 도와드릴게요.');
      }
      if (liveLine) return '지금 제가 챙기는 일은 이래요. ' + liveLine + '. 다음 지시만 주시면 팀에 나눠서 진행하겠습니다.';
      return '사장님, 지금은 데모 모드라 정해진 답만 드릴 수 있어요. ⚙️ 설정에서 Gemini·OpenAI 같은 키를 넣으면 실제 AI로 대화합니다.';
    }
    if (agentId === 'tax') {
      var title = ag ? String(ag.title || '') : '';
      if (title && !/^[「『\[]/.test(title)) title = '「' + title + '」';
      if (title) {
        return title + ' 건을 보고 있어요. ' +
          (ag && ag.due ? dayLabel(ag.due) + ' 마감이라 오늘 안으로 확인해 정리해 두겠습니다.' : '기한부터 확인해 정리해 두겠습니다.');
      }
      if (liveLine) return '지금은 ' + liveLine + ' 상태예요. 기한이 있는 건부터 정리해 두겠습니다.';
      return '세무·지원사업은 기한이 생명이에요. 홈택스 신고 일정과 지원사업 마감을 표로 정리해 드릴까요?';
    }
    if (agentId === 'life') {
      if (/배송|주문|구매/.test(t)) return '주문·배송은 제가 챙길게요. 링크나 상품명만 주시면 가격과 배송일을 비교해 정리합니다.';
      if (/일정|모닝콜|알람/.test(t)) return '일정과 모닝콜은 제가 맡아요. 몇 시에 어떤 걸 알려 드릴까요?';
      return (liveLine ? '지금은 ' + liveLine + ' 상태예요. ' : '') + '생활 정보와 구매는 제게 맡겨 주세요.';
    }
    if (agentId === 'create') {
      if (/웹툰|그림|이미지/.test(t)) return '좋아요! 컷 구성부터 잡아 볼게요. 주인공 표정·배경 키워드 두 개만 주시면 초안을 만들 수 있어요.';
      return '콘텐츠 아이디어는 이미 몇 개 준비해 뒀어요. 어떤 채널에 쓸지 알려 주시면 맞춰서 제안할게요.';
    }
    if (agentId === 'yu') {
      if (/건강|검진/.test(t)) return '국가건강검진은 연말에 몰려요. 예약 가능한 병원과 남은 날짜를 정리해 드릴게요.';
      if (/문화|바우처|카드/.test(t)) return '문화누리카드 사용처와 잔액 확인 방법을 정리해 두었어요. 필요하시면 링크로 보내 드릴게요.';
      return (liveLine ? '지금은 ' + liveLine + ' 확인 중이에요. ' : '') + '자료조사와 고객응대는 제가 맡을게요.';
    }
    return '네, 사장님. 말씀 주신 내용 확인했습니다.';
  }

  /* ---------------- 실제 AI 호출 ---------------- */
  function fetchJSON(url, opts, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var ctrl = null;
      try { ctrl = new AbortController(); } catch (e) { ctrl = null; }
      var timer = setTimeout(function () {
        if (ctrl) { try { ctrl.abort(); } catch (e) { /* 무시 */ } }
        reject(new Error('응답 시간이 초과됐어요(' + Math.round((timeoutMs || 60000) / 1000) + '초)'));
      }, timeoutMs || 60000);
      var o = {};
      Object.keys(opts || {}).forEach(function (k) { o[k] = opts[k]; });
      if (ctrl) o.signal = ctrl.signal;
      fetch(url, o).then(function (res) {
        return res.text().then(function (txt) {
          var data = null;
          try { data = JSON.parse(txt); } catch (e) { data = null; }
          if (!res.ok) {
            var msg = '';
            if (data && data.error) msg = typeof data.error === 'string' ? data.error : (data.error.message || JSON.stringify(data.error));
            if (!msg) msg = (txt || '').slice(0, 160);
            reject(new Error('HTTP ' + res.status + (msg ? ' · ' + msg : '')));
            return;
          }
          if (!data) { reject(new Error('응답을 해석하지 못했어요.')); return; }
          resolve(data);
        });
      }).catch(function (err) {
        if (err && err.name === 'AbortError') reject(new Error('응답 시간이 초과됐어요.'));
        else reject(err);
      }).then(function () { clearTimeout(timer); }, function () { clearTimeout(timer); });
    });
  }

  function systemPrompt(s, opts) {
    var parts = [agentCfg(s.id).persona || s.persona];
    parts.push('너는 3D 미니어처 오피스에서 일하는 AI 비서다. 한국어로 답하고, 실제로 하지 않은 일을 했다고 말하지 않는다. 모르면 모른다고 말한다. 답은 4문장 이내로 짧게.');
    if (opts && opts.meeting) parts.push('지금은 회의 중이다. 2~3문장으로 핵심만 말하고 다음 행동을 하나 제안한다. 다른 비서의 말을 반복하지 않는다.');
    var d = liveData();
    if (d) {
      var mine = d.staff && d.staff[s.id];
      if (mine) parts.push('사용자의 실제 업무 현황 중 내 담당: ' + mine);
      if (d.headline) parts.push('오피스 오늘의 헤드라인: ' + d.headline);
    }
    return parts.join('\n');
  }

  function toProviderMessages(msgs, assistantRole) {
    var out = [];
    msgs.forEach(function (m) {
      var role = (m.role === 'assistant' || m.role === 'model') ? assistantRole : 'user';
      var content = String(m.content || '');
      var last = out[out.length - 1];
      if (last && last.role === role) last.content += '\n\n' + content;
      else out.push({ role: role, content: content });
    });
    if (out.length && out[0].role !== 'user') out.unshift({ role: 'user', content: '안녕하세요!' });
    return out;
  }

  function callOpenAI(key, model, sys, msgs) {
    return fetchJSON('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({
        model: model, temperature: 0.75, max_tokens: 700,
        messages: [{ role: 'system', content: sys }].concat(msgs)
      })
    }).then(function (j) {
      var c = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      if (!c) throw new Error('빈 응답을 받았어요.');
      return String(c).trim();
    });
  }

  function callAnthropic(key, model, sys, msgs) {
    return fetchJSON('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({ model: model, max_tokens: 700, system: sys, messages: toProviderMessages(msgs, 'assistant') })
    }).then(function (j) {
      var txt = (j.content || []).filter(function (p) { return p && p.type === 'text'; }).map(function (p) { return p.text; }).join('').trim();
      if (!txt) throw new Error('빈 응답을 받았어요.');
      return txt;
    });
  }

  function callGemini(key, model, sys, msgs) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    return fetchJSON(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: toProviderMessages(msgs, 'model').map(function (m) {
          return { role: m.role, parts: [{ text: m.content }] };
        }),
        generationConfig: { temperature: 0.8, maxOutputTokens: 700 }
      })
    }).then(function (j) {
      var cand = j && j.candidates && j.candidates[0];
      var parts = cand && cand.content && cand.content.parts;
      var txt = (parts || []).filter(function (p) { return p && p.text; }).map(function (p) { return p.text; }).join('').trim();
      if (!txt) throw new Error('빈 응답을 받았어요.');
      return txt;
    });
  }

  function geminiPool() {
    var out = [], seen = {};
    function push(k, idx, label) {
      k = String(k || '').trim();
      if (!k || seen[k]) return;
      seen[k] = 1;
      out.push({ key: k, idx: idx, label: label, origin: idx === 0 ? 'main' : 'backup' });
    }
    push(cfg.keys.gemini, 0, '기본 키');
    cfg.geminiBackupKeys.forEach(function (k, i) { push(k, i + 1, '예비 키 #' + (i + 1)); });
    return out;
  }
  function geminiActive() {
    var pool = geminiPool();
    if (!pool.length) return null;
    for (var i = 0; i < pool.length; i++) if (pool[i].idx === cfg.geminiActiveIdx) return pool[i];
    return pool[0];
  }
  function geminiOrder() {
    var pool = geminiPool();
    if (!pool.length) return [];
    var active = geminiActive();
    var start = 0;
    for (var i = 0; i < pool.length; i++) if (active && pool[i].key === active.key) { start = i; break; }
    return pool.slice(start).concat(pool.slice(0, start));
  }
  function geminiCandidatesFor(id) {
    var own = String(agentCfg(id).key || '').trim();
    var list = [];
    if (own) list.push({ key: own, idx: -1, label: '개별 키', origin: 'agent' });
    geminiOrder().forEach(function (p) { if (p.key !== own) list.push(p); });
    return list;
  }
  function geminiFailCode(err) {
    var m = String((err && err.message) || err || '');
    if (/\b429\b/.test(m) || /quota|rate limit|too many requests|한도/i.test(m)) return '429';
    if (/\b401\b/.test(m)) return '401';
    if (/\b403\b/.test(m)) return '403';
    return '';
  }
  function useGeminiKey(entry) {
    if (!entry || entry.origin === 'agent' || entry.idx === cfg.geminiActiveIdx) return;
    cfg.geminiActiveIdx = Math.max(0, entry.idx);
    saveCfg();
    renderGeminiState();
    if (entry.origin === 'backup') toast('🔄 ' + entry.label + '으로 자동 전환했어요');
  }
  function callGeminiWithFallback(id, model, sys, msgs) {
    var cands = geminiCandidatesFor(id);
    if (!cands.length) return Promise.reject(new Error('API 키가 없어요.'));
    var lastErr = null;
    function attempt(i) {
      if (i >= cands.length) return Promise.reject(lastErr || new Error('API 키가 없어요.'));
      var cand = cands[i];
      return callGemini(cand.key, model, sys, msgs).then(function (txt) {
        useGeminiKey(cand);
        return txt;
      }).catch(function (err) {
        lastErr = err;
        var code = geminiFailCode(err);
        if (code && i + 1 < cands.length) return attempt(i + 1);
        if (i + 1 >= cands.length && cands.length > 1) {
          throw new Error(String((err && err.message) || err) + ' · Gemini 키 ' + cands.length + '개 모두 실패');
        }
        throw err;
      });
    }
    return attempt(0);
  }

  var NVIDIA_PROXY = '/api/nvidia';
  function callNvidiaOnce(url, key, body, withAuth) {
    var payload = {};
    Object.keys(body || {}).forEach(function (k) { payload[k] = body[k]; });
    payload.key = key;
    var headers = { 'Content-Type': 'text/plain;charset=UTF-8' };
    if (withAuth) headers.Authorization = 'Bearer ' + key;
    return fetchJSON(url, { method: 'POST', headers: headers, body: JSON.stringify(payload) }).then(function (j) {
      var c = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      if (!c) throw new Error('빈 응답을 받았어요.');
      return String(c).trim();
    });
  }
  function callNvidia(key, model, sys, msgs) {
    var body = {
      model: model, temperature: 0.75, max_tokens: 700,
      messages: [{ role: 'system', content: sys }].concat(toProviderMessages(msgs, 'assistant'))
    };
    /* ① Vercel 프록시 → ② 실패하면 NVIDIA 직접 호출 */
    return callNvidiaOnce(NVIDIA_PROXY, key, body, false).catch(function (err) {
      var m = String((err && err.message) || err || '');
      if (!/Failed to fetch|NetworkError|Load failed|Network request failed|HTTP 404|HTTP 405|HTTP 500|HTTP 403/i.test(m)) throw err;
      return callNvidiaOnce('https://integrate.api.nvidia.com/v1/chat/completions', key, body, true).catch(function (err2) {
        throw new Error('프록시 실패(' + m + ') · 직접 호출도 실패(' + String((err2 && err2.message) || err2) + ')');
      });
    });
  }

  function callModel(s, history, text, opts) {
    var ac = agentCfg(s.id);
    var provider = ac.provider;
    var model = modelOf(s);
    var key = keyOf(s.id);
    if (!key) return Promise.reject(new Error('API 키가 없어요.'));
    bumpUsage('calls');
    var sys = systemPrompt(s, opts);
    var msgs = history.slice(-8).map(function (m) { return { role: m.role, content: m.content }; });
    msgs.push({ role: 'user', content: text });
    if (provider === 'openai') return callOpenAI(key, model, sys, msgs);
    if (provider === 'anthropic') return callAnthropic(key, model, sys, msgs);
    if (provider === 'gemini') return callGeminiWithFallback(s.id, model, sys, msgs);
    if (provider === 'nvidia') return callNvidia(key, model, sys, msgs);
    return Promise.reject(new Error('알 수 없는 AI 제공사예요.'));
  }

  function historyFor(id) {
    var out = [];
    chat.slice(-24).forEach(function (m) {
      if (m.role === 'user') out.push({ role: 'user', content: m.text });
      else if (m.role === 'assistant' && (m.agentId === id || m.agentId === 'all')) out.push({ role: 'assistant', content: m.text });
    });
    return out;
  }

  /* ---------------- 메시지 보내기 ---------------- */
  var sending = false;
  function sendMessage(text) {
    text = String(text || '').trim();
    if (!text || sending) return;
    sending = true;
    pushChat({ id: uid(), role: 'user', text: text, ts: Date.now() });
    bumpUsage('msgs');
    pushMessageRemote({ role: 'user', name: '나', text: text, ts: Date.now() });
    var target = ui.target || 'all';
    var responder = target === 'all' ? 'nico' : target;
    respond(responder, text);
    $('#msgInput').value = '';
    autoGrow($('#msgInput'));
    sending = false;
    if (!ui.chatOpen) setChatOpen(true);
  }

  function respond(agentId, text, opts) {
    var s = meta(agentId);
    var typing = showTyping(agentId);
    var history = historyFor(agentId);

    function finish(reply, live) {
      hideTyping();
      pushChat({ id: uid(), role: 'assistant', agentId: agentId, name: s.full, text: reply, live: !!live, ts: Date.now() });
      bumpUsage('msgs');
      say(agentId, reply.length > 90 ? reply.slice(0, 88) + '…' : reply);
      if (hasKey(agentId)) moveTo(agentId, 'desk'); /* 실제 비서는 대답 마치고 자기 데스크로 */
      pushMessageRemote({ role: 'assistant', agentId: agentId, name: s.full, text: reply, ts: Date.now() });
      notifyTelegram({ kind: 'agent', senderName: s.full, senderEmoji: '🤖', text: reply });
      if (!ui.chatOpen) {
        var unread = Number($('#chatUnread').textContent || 0) + 1;
        $('#chatUnread').textContent = String(unread);
        $('#chatUnread').hidden = false;
      }
    }

    if (!hasKey(agentId)) {
      setTimeout(function () {
        finish(demoAnswer(agentId, text), false);
      }, 420 + Math.random() * 380);
      return;
    }

    callModel(s, history, text, opts || {}).then(function (reply) {
      finish(reply, true);
    }).catch(function (err) {
      var reason = String((err && err.message) || err || '알 수 없는 오류')
        .replace(/sk-[A-Za-z0-9_\-]{8,}/g, 'sk-***')
        .replace(/AIza[0-9A-Za-z_\-]{8,}/g, 'AIza***')
        .replace(/nvapi-[A-Za-z0-9_\-]{8,}/g, 'nvapi-***');
      setTimeout(function () {
        finish('지금 AI 연결이 잠깐 막혀 데모로 답할게요. (' + reason.slice(0, 90) + ')\n' + demoAnswer(agentId, text), false);
        toast('⚠️ ' + s.name + ' AI 호출 실패 · 데모로 답했어요');
      }, 250);
    });
  }

  /* ---------------- 자동 높이 ---------------- */
  function autoGrow(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(120, el.scrollHeight) + 'px';
  }

  /* ============================================================
     회의
     ============================================================ */
  function openMeeting() {
    var sub = $('#meetSub');
    if (sub) sub.textContent = realCount() ? '키가 있는 비서 ' + realCount() + '명은 실제 AI가, 나머지는 데모로 발언해요.' : '지금은 모두 데모 모드예요. 회의 흐름을 먼저 확인해 보세요.';
    openModal('meetingModal');
    setTimeout(function () { var i = $('#meetingTopic'); if (i) i.focus(); }, 120);
  }

  function startMeeting() {
    var input = $('#meetingTopic');
    var topic = (input.value || '').trim();
    if (!topic) topic = '이번 주 할 일 정리';
    closeModal('meetingModal');
    if (!ui.chatOpen) setChatOpen(true);

    pushChat({ id: uid(), role: 'system', text: '📣 회의가 시작됐어요 · ' + topic, ts: Date.now() });
    AUTO.holdUntil = Date.now() + 300000; /* 회의 중에는 자동 이동을 멈춥니다 */
    STAFF.forEach(function (s) { placeActor(s.id, 'meeting'); });

    var lines = [];
    var idx = 0;
    var typing = null;

    function next() {
      if (idx >= STAFF.length) { endMeeting(topic, lines); return; }
      var s = STAFF[idx++];
      var prompt = '회의 안건: ' + topic + '\n' + (lines.length ? '앞서 나온 의견: ' + lines.slice(-2).join(' / ') + '\n' : '') +
        '회의실에서 2~3문장으로 내 담당 관점의 의견과 다음 행동 하나를 말해.';
      typing = showTyping(s.id);
      var done = function (reply) {
        hideTyping();
        lines.push(s.name + ': ' + reply);
        pushChat({ id: uid(), role: 'assistant', agentId: s.id, name: s.full, text: reply, ts: Date.now() });
        say(s.id, reply.length > 70 ? reply.slice(0, 68) + '…' : reply);
        setTimeout(next, 650);
      };
      if (!hasKey(s.id)) {
        setTimeout(function () { done(demoMeetingLine(s.id, topic)); }, 620 + Math.random() * 420);
        return;
      }
      callModel(s, [], prompt, { meeting: true }).then(done).catch(function (err) {
        hideTyping();
        done(demoMeetingLine(s.id, topic) + ' (AI 연결이 막혀 데모로 말했어요)');
      });
    }
    next();
  }

  function demoMeetingLine(id, topic) {
    var map = {
      nico: '안건은 「' + topic + '」 하나로 좁혔습니다. 오늘 안에 결론부터 내고, 각자 한 가지씩만 실행 항목을 가져가면 좋겠습니다.',
      tax: '기한이 걸린 항목을 먼저 보겠습니다. 신고·지원사업 마감일을 정리해서 오늘 오후에 공유할게요.',
      life: '일정과 준비물은 제가 맡을게요. 필요한 구매가 있으면 오늘 중으로 가격 비교해서 올리겠습니다.',
      create: '내용은 짧게, 눈에 띄게 가는 쪽이 좋겠습니다. 초안 두 가지를 만들어 내일 아침에 보여 드릴게요.',
      yu: '근거 자료를 먼저 모아 둘게요. 확인이 필요한 링크와 연락처를 정리해서 함께 올리겠습니다.'
    };
    return map[id] || '확인해서 공유하겠습니다.';
  }

  function endMeeting(topic, lines) {
    var summary = lines.map(function (l) { return '· ' + l; }).join('\n');
    lastMeeting = { topic: topic, ts: Date.now(), summary: summary, lines: lines };
    write(LS.meeting, lastMeeting);
    var memo = {
      id: uid(), kind: 'note', title: '회의 메모 · ' + topic,
      content: summary, ts: Date.now(), size: summary.length
    };
    addShelfItem(memo, true);
    pushChat({ id: uid(), role: 'system', text: '✅ 회의가 끝났어요. 메모를 자료실에 꽂았습니다.', ts: Date.now() });
    toast('📚 회의 메모를 자료실에 저장했어요');
    setTimeout(function () { AUTO.holdUntil = 0; placeEveryone(); }, 1400);
    notifyTelegram({ kind: 'meeting', senderName: '회의실', senderEmoji: '📣', text: topic + '\n' + summary.slice(0, 1200) });
    renderZone();
  }

  /* ============================================================
     자료실
     ============================================================ */
  function addShelfItem(item, silent) {
    shelf.unshift(item);
    if (shelf.length > 80) shelf = shelf.slice(0, 80);
    write(LS.shelf, shelf);
    renderShelf();
    renderZone();
    pushShelfRemote(item);
    if (!silent) toast('📚 자료실에 저장했어요');
  }

  function shelfSize() { return shelf.reduce(function (n, it) { return n + (it.size || 0); }, 0); }

  function renderShelf() {
    var count = $('#shelfCount'), list = $('#shelfList');
    if (count) count.textContent = shelf.length + '개 · ' + fmtBytes(shelfSize());
    if (!list) return;
    if (!shelf.length) {
      list.innerHTML = '<div class="shelf-empty">아직 꽂힌 자료가 없어요.<br />회의 메모나 파일을 올려 보세요.</div>';
      return;
    }
    list.innerHTML = shelf.map(function (it) {
      var ico = it.kind === 'file' ? (/(image|png|jpg|jpeg|webp)/i.test(it.type || '') ? '🖼️' : '📎') : '📝';
      return '<div class="shelf-item" data-id="' + esc(it.id) + '"><span class="si-ico">' + ico + '</span>' +
        '<div class="si-main"><b>' + esc(it.title || it.name || '제목 없음') + '</b>' +
        '<small>' + (it.kind === 'file' ? fmtBytes(it.size) + ' · ' : '') + clock(it.ts) + ' 저장</small></div>' +
        '<button class="mini-btn" type="button" data-shelf-open="' + esc(it.id) + '">열기</button>' +
        '<button class="mini-btn" type="button" data-shelf-del="' + esc(it.id) + '">🗑</button></div>';
    }).join('');
  }

  function openShelfItem(id) {
    var it = null;
    for (var i = 0; i < shelf.length; i++) if (shelf[i].id === id) it = shelf[i];
    if (!it) return;
    if (it.kind === 'file' && it.data) {
      try {
        var a = document.createElement('a');
        a.href = it.data;
        a.download = it.name || 'download';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch (e) { toast('파일을 열지 못했어요'); }
      return;
    }
    openModal('shelfModal');
    var form = $('#noteForm');
    $('#noteTitle').value = it.title || '';
    $('#noteBody').value = it.content || '';
    form.hidden = false;
    form.setAttribute('data-edit', it.id);
  }

  function deleteShelfItem(id) {
    var it = null;
    for (var i = 0; i < shelf.length; i++) if (shelf[i].id === id) it = shelf[i];
    if (!it) return;
    if (!window.confirm('「' + (it.title || it.name || '자료') + '」를 자료실에서 지울까요?')) return;
    shelf = shelf.filter(function (x) { return x.id !== id; });
    write(LS.shelf, shelf);
    renderShelf();
    renderZone();
    deleteShelfRemote(id);
    toast('자료를 지웠어요');
  }

  function handleFiles(files) {
    Array.prototype.forEach.call(files, function (f) {
      if (f.size > 900 * 1024) { toast('900KB보다 큰 파일은 올릴 수 없어요: ' + f.name); return; }
      var reader = new FileReader();
      reader.onload = function () {
        addShelfItem({
          id: uid(), kind: 'file', title: f.name, name: f.name, type: f.type,
          size: f.size, data: String(reader.result), ts: Date.now()
        }, true);
        toast('📎 ' + f.name + ' 올렸어요');
      };
      reader.readAsDataURL(f);
    });
  }

  /* ============================================================
     상태창
     ============================================================ */
  function renderStatus() {
    var sum = $('#statusSummary');
    if (sum) {
      var d = liveData();
      sum.innerHTML = [
        ['비서', STAFF.length + '명'],
        ['실제 API', realCount() + '명'],
        ['데모', (STAFF.length - realCount()) + '명'],
        ['대화', chat.filter(function (m) { return m.role !== 'system'; }).length + '개'],
        ['자료', shelf.length + '개'],
        ['API 호출', (usage.calls || 0) + '회']
      ].map(function (p) {
        return '<div class="stat-card"><b>' + esc(p[1]) + '</b><span>' + esc(p[0]) + '</span></div>';
      }).join('');
      void d;
    }

    var badge = $('#statusLiveBadge');
    var sub = $('#statusSub');
    var box = $('#statusLive');
    var live = window.AIOfficeLive || null;
    var state = live ? live.state : 'locked';
    var d = liveData();

    if (badge) {
      badge.className = 'live-badge ' + (state === 'ready' ? 'is-live' : (state === 'loading' ? 'is-busy' : (state === 'error' ? 'is-error' : 'is-locked')));
      badge.textContent = state === 'ready' ? '📡 연결됨' : (state === 'loading' ? '⏳ 여는 중' : (state === 'error' ? '⚠️ 오류' : '🔒 잠김'));
    }
    if (sub) {
      sub.textContent = state === 'ready'
        ? 'PIN으로 복호화한 실제 업무 현황입니다 · ' + (live.updatedAt ? new Date(live.updatedAt).toLocaleString('ko-KR') : '')
        : (live && live.message ? live.message : 'PIN 잠금을 풀면 live-status.json의 암호가 풀려 여기에 표시됩니다.');
    }
    if (box) {
      if (!d) {
        box.innerHTML = '<p class="zone-desc">' + (state === 'locked' ? '아직 잠겨 있어요. 잠금을 풀면 실제 업무 현황이 보입니다.' : esc((live && live.message) || '현황이 없습니다.')) + '</p>';
      } else {
        var html = '';
        if (d.headline) html += '<p class="zone-headline">' + esc(d.headline) + '</p>';
        if (d.staff) {
          html += '<div class="mini-list" style="margin-top:8px">' + STAFF.map(function (s) {
            var line = d.staff[s.id];
            if (!line) return '';
            return '<li class="mini-item"><img src="' + facePath(s.id) + '" alt="" /><div class="mi-main"><b>' + esc(s.full) + '</b><span>' + esc(line) + '</span></div></li>';
          }).join('') + '</div>';
        }
        if (Array.isArray(d.agendas) && d.agendas.length) {
          html += '<div class="mini-list" style="margin-top:8px">' + d.agendas.map(function (a) {
            var st = a.status === 'done' ? '완료' : (a.status === 'doing' ? '진행' : '대기');
            var cls = a.status === 'done' ? 'is-done' : (a.status === 'doing' ? 'is-doing' : 'is-waiting');
            return '<div class="agenda-row"><div class="ag-main"><b>' + esc(a.title) + '</b><small>' + esc(a.owner || '') +
              (a.due ? ' · ' + esc(dayLabel(a.due)) + '까지' : '') + (a.result ? ' · ' + esc(String(a.result).slice(0, 60)) : '') +
              '</small></div><span class="ag-tag ' + cls + '">' + st + '</span></div>';
          }).join('') + '</div>';
        }
        if (Array.isArray(d.log) && d.log.length) {
          html += '<h3 class="set-h3">최근 기록</h3><div>' + d.log.slice(-6).reverse().map(function (l) {
            return '<div class="live-log-row"><span class="ll-time">' + esc(l.time || '') + '</span><span class="ll-text">' +
              esc((meta(l.who || 'nico').name) + ' · ' + (l.text || '')) + '</span></div>';
          }).join('') + '</div>';
        }
        box.innerHTML = html;
      }
    }

    var list = $('#statusList');
    if (list) {
      list.innerHTML = STAFF.map(function (s) {
        var ac = agentCfg(s.id);
        var real = hasKey(s.id);
        var liveLine = staffLiveLine(s.id);
        return '<div class="status-item"><img src="' + facePath(s.id) + '" alt="" /><div class="si-main"><b>' + esc(s.full) + '</b>' +
          '<small>' + esc(PROVIDERS[ac.provider].label + ' · ' + modelOf(s)) + (liveLine ? ' · ' + esc(liveLine) : '') + '</small></div>' +
          '<span class="si-tag ' + (real ? 'is-real' : 'is-demo') + '">' + (real ? '실제' : '데모') + '</span></div>';
      }).join('');
    }

    var bars = $('#usageBars');
    if (bars) {
      var msgCount = chat.filter(function (m) { return m.role !== 'system'; }).length;
      var items = [
        ['대화 메시지', msgCount, Math.max(20, msgCount)],
        ['API 호출', usage.calls || 0, Math.max(20, usage.calls || 0)],
        ['자료 용량', shelfSize(), 1024 * 1024]
      ];
      bars.innerHTML = items.map(function (it) {
        var pct = it[0] === '자료 용량' ? Math.min(100, Math.round(it[1] / it[2] * 100)) : Math.min(100, Math.round(it[1] / it[2] * 100));
        var label = it[0] === '자료 용량' ? fmtBytes(it[1]) : it[1] + '개';
        return '<div class="usage-bar"><div class="ub-head"><span>' + esc(it[0]) + '</span><span>' + esc(label) + '</span></div>' +
          '<div class="ub-track"><div class="ub-fill" style="width:' + pct + '%"></div></div></div>';
      }).join('') + '<p class="set-help">API 호출 수는 이 기기에서 센 값이에요.</p>';
    }
  }

  /* ============================================================
     설정
     ============================================================ */
  function renderGeminiState() {
    var el = $('#geminiKeyState');
    var cnt = $('#geminiCount');
    var pool = geminiPool();
    if (cnt) cnt.textContent = String(cfg.geminiBackupKeys.length);
    if (!el) return;
    var a = geminiActive();
    el.textContent = pool.length ? '지금 쓰는 키: ' + a.label + ' (' + pool.length + '개 중)' : '지금 쓰는 키: 없음';
  }

  function renderGeminiBackups() {
    var list = $('#geminiBackupList');
    if (!list) return;
    list.innerHTML = cfg.geminiBackupKeys.map(function (k, i) {
      return '<div class="g-row"><input type="password" data-gb="' + i + '" value="' + esc(k) + '" placeholder="예비 키 #' + (i + 1) + '" />' +
        '<button type="button" data-gbdel="' + i + '" aria-label="예비 키 삭제">✕</button></div>';
    }).join('');
    renderGeminiState();
  }

  function renderAgentSettings() {
    var box = $('#agentSettings');
    if (!box) return;
    box.innerHTML = STAFF.map(function (s) {
      var ac = agentCfg(s.id);
      var opts = Object.keys(PROVIDERS).map(function (p) {
        return '<option value="' + p + '"' + (ac.provider === p ? ' selected' : '') + '>' + PROVIDERS[p].label + '</option>';
      }).join('');
      return '<div class="agent-card" data-agent="' + s.id + '">' +
        '<div class="agent-card-head"><img src="' + facePath(s.id) + '" alt="" /><div><b>' + esc(s.full) + '</b><br /><span>' + esc(s.team) + '</span></div></div>' +
        '<div class="agent-fields">' +
        '<div><label>제공사</label><select data-f="provider">' + opts + '</select></div>' +
        '<div><label>모델</label><input data-f="model" value="' + esc(ac.model) + '" placeholder="' + esc(PROVIDERS[ac.provider].model) + '" /></div>' +
        '<div class="full"><label>개별 키 (선택)</label><input type="password" data-f="key" value="' + esc(ac.key) + '" placeholder="비우면 공통 키를 씁니다" /></div>' +
        '<div class="full"><label>역할·성격 (AI 지시문)</label><textarea data-f="persona" rows="3">' + esc(ac.persona) + '</textarea></div>' +
        '</div></div>';
    }).join('');
  }

  function fillSettingsForm() {
    $('#keyOpenai').value = cfg.keys.openai || '';
    $('#keyAnthropic').value = cfg.keys.anthropic || '';
    $('#keyGemini').value = cfg.keys.gemini || '';
    $('#keyNvidia').value = cfg.keys.nvidia || '';
    $('#optSyncKeys').checked = !!cfg.syncKeys;
    $('#optTgNotify').checked = !!cfg.tgNotify;
    renderGeminiBackups();
    renderAgentSettings();
    renderSyncState();
    var fb = $('#fbConfigText');
    if (fb) {
      var local = null;
      try { local = JSON.parse(localStorage.getItem('aiOffice.firebase.v1') || 'null'); } catch (e) { local = null; }
      fb.value = local ? JSON.stringify(local, null, 2) : '';
    }
  }

  function saveSettings() {
    cfg.keys.openai = $('#keyOpenai').value.trim();
    cfg.keys.anthropic = $('#keyAnthropic').value.trim();
    cfg.keys.gemini = $('#keyGemini').value.trim();
    cfg.keys.nvidia = $('#keyNvidia').value.trim();
    cfg.geminiBackupKeys = $$('#geminiBackupList input').map(function (i) { return i.value.trim(); }).filter(function (v) { return !!v; });
    cfg.syncKeys = $('#optSyncKeys').checked;
    cfg.tgNotify = $('#optTgNotify').checked;
    $$('.agent-card').forEach(function (card) {
      var id = card.getAttribute('data-agent');
      var ac = agentCfg(id);
      var sel = card.querySelector('[data-f="provider"]');
      var model = card.querySelector('[data-f="model"]');
      var key = card.querySelector('[data-f="key"]');
      var persona = card.querySelector('[data-f="persona"]');
      if (sel) {
        if (sel.value !== ac.provider) {
          ac.provider = sel.value;
          if (model) model.placeholder = PROVIDERS[ac.provider].model;
        }
      }
      if (model) ac.model = model.value.trim();
      if (key) ac.key = key.value.trim();
      if (persona) ac.persona = persona.value.trim() || meta(id).persona;
    });
    saveCfg();
    renderHeader();
    renderZone();
    renderStatus();
    placeEveryone();
    if (sync.user) pushSettingsRemote();
    if (sync.user && cfg.syncKeys) pushKeysRemote();
    closeModal('settingsModal');
    toast('설정을 저장했어요');
  }

  function syncedToCloud() {
    return !!(firebaseConf() && sync.user);
  }

  function renderHeader() {
    var real = realCount();
    var chip = $('#modeChip');
    if (chip) {
      chip.textContent = real ? '🔑 실제 ' + real + '/' + STAFF.length : '🎬 데모';
      chip.classList.toggle('is-live', real > 0);
    }
    var live = window.AIOfficeLive;
    var badge = $('#liveBadge');
    var updated = $('#liveUpdated');
    if (badge && live) {
      var st = live.state;
      var map = {
        locked: ['🔒 현황 잠김', 'is-locked'],
        loading: ['⏳ 현황 여는 중', 'is-busy'],
        ready: ['📡 실제 현황 연결', 'is-live'],
        error: ['⚠️ 현황 오류', 'is-error'],
        empty: ['📭 현황 없음', 'is-locked'],
        unsupported: ['🔒 https에서만', 'is-locked']
      };
      var m = map[st] || map.locked;
      badge.textContent = m[0];
      badge.className = 'live-badge ' + m[1];
      if (updated) {
        updated.textContent = st === 'ready' && live.updatedAt
          ? new Date(live.updatedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + ' 기준'
          : '';
      }
    }
    var tg = $('#btnTgRecv');
    if (tg) {
      var on = !cfg.tgReceivePaused && syncedToCloud();
      tg.textContent = on ? '📥 수신 ON' : '📥 수신 OFF';
      tg.classList.toggle('is-on', on);
      tg.classList.toggle('is-off', !on);
    }
  }

  /* ============================================================
     Firebase 동기화 (설정이 있을 때만)
     ============================================================ */
  var sync = { user: null, auth: null, db: null, started: false, loading: false, unsubs: [] };

  function firebaseConf() {
    var c = null;
    try { c = JSON.parse(localStorage.getItem('aiOffice.firebase.v1') || 'null'); } catch (e) { c = null; }
    if (!c) c = window.AI_OFFICE_FIREBASE;
    if (!c || !c.apiKey || !c.projectId) return null;
    return c;
  }

  function loadFirebaseSdk() {
    if (window.firebase && window.firebase.firestore) return Promise.resolve();
    var urls = [
      'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
      'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
      'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js'
    ];
    return urls.reduce(function (p, src) {
      return p.then(function () {
        return new Promise(function (res, rej) {
          var s = document.createElement('script');
          s.src = src;
          s.onload = res;
          s.onerror = function () { rej(new Error('SDK를 불러오지 못했어요')); };
          document.head.appendChild(s);
        });
      });
    }, Promise.resolve());
  }

  function renderSyncState() {
    var conf = firebaseConf();
    var dot = $('#syncDot'), state = $('#syncState'), help = $('#syncHelp');
    var chip = $('#syncChip');
    if (!conf) {
      if (dot) dot.className = 'sync-dot';
      if (state) state.textContent = 'Firebase에 연결되지 않았어요';
      if (help) help.innerHTML = '동기화를 켜려면 <code>firebase-config.js</code>에 본인 Firebase 프로젝트의 공개 설정을 넣어 주세요. 그 전까지 모든 데이터는 이 브라우저에만 저장됩니다.';
      if (chip) { chip.textContent = '☁️ 오프라인'; chip.classList.remove('is-online'); }
      if ($('#btnSyncSignIn')) $('#btnSyncSignIn').hidden = true;
      if ($('#btnSyncSignOut')) $('#btnSyncSignOut').hidden = true;
      return;
    }
    if (dot) dot.className = 'sync-dot ' + (sync.user ? 'is-on' : (sync.loading ? 'is-busy' : ''));
    if (state) state.textContent = sync.user ? (sync.user.email || '로그인됨') + ' · 동기화 준비됨' : 'Firebase 설정을 찾았어요. Google로 로그인하세요.';
    if (help) help.textContent = sync.user ? '설정·자료·대화가 내 계정의 Firestore(users/' + sync.user.uid.slice(0, 6) + '…)에 저장됩니다.' : '로그인하면 내 계정에만 보이는 저장 공간이 생겨요.';
    if (chip) {
      chip.textContent = sync.user ? '☁️ 동기화' : '☁️ 로그인 필요';
      chip.classList.toggle('is-online', !!sync.user);
    }
    if ($('#btnSyncSignIn')) $('#btnSyncSignIn').hidden = !!sync.user;
    if ($('#btnSyncSignOut')) $('#btnSyncSignOut').hidden = !sync.user;
  }

  function startSync() {
    var conf = firebaseConf();
    if (!conf) { renderSyncState(); return; }
    if (sync.started) return;
    sync.started = true;
    sync.loading = true;
    renderSyncState();
    loadFirebaseSdk().then(function () {
      if (!window.firebase.apps.length) window.firebase.initializeApp(conf);
      sync.auth = window.firebase.auth();
      sync.db = window.firebase.firestore();
      sync.auth.onAuthStateChanged(function (user) {
        sync.user = user || null;
        sync.loading = false;
        renderSyncState();
        if (user) {
          pullSettings();
          if (cfg.syncKeys) pullKeys();
          listenMessages();
          listenShelf();
        }
      });
    }).catch(function () {
      sync.loading = false;
      renderSyncState();
      toast('Firebase를 불러오지 못했어요');
    });
  }

  function userDoc(path) { return sync.db.collection('users').doc(sync.user.uid).collection('settings').doc(path); }

  function pullSettings() {
    if (!sync.user) return;
    userDoc('main').get().then(function (snap) {
      if (!snap.exists) { pushSettingsRemote(); return; }
      var d = snap.data() || {};
      if (Array.isArray(d.agents)) {
        d.agents.forEach(function (ra) {
          if (!ra || !ra.id) return;
          var ac = agentCfg(ra.id);
          if (ra.provider && PROVIDERS[ra.provider]) ac.provider = ra.provider;
          if (typeof ra.model === 'string') ac.model = ra.model;
          if (typeof ra.persona === 'string' && ra.persona) ac.persona = ra.persona;
        });
      }
      if (d.keys && typeof d.keys === 'object') {
        ['openai', 'anthropic', 'gemini', 'nvidia'].forEach(function (p) {
          if (!cfg.keys[p] && typeof d.keys[p] === 'string') cfg.keys[p] = d.keys[p];
        });
      }
      if (typeof d.telegramNotify === 'boolean') cfg.tgNotify = d.telegramNotify;
      if (typeof d.telegramReceivePaused === 'boolean') cfg.tgReceivePaused = d.telegramReceivePaused;
      saveCfg();
      renderHeader();
      renderZone();
      placeEveryone();
    }).catch(function () { /* 규칙/네트워크 오류는 조용히 */ });
  }

  function pushSettingsRemote() {
    if (!sync.user) return;
    userDoc('main').set({
      agents: cfg.agents.map(function (a) {
        var s = meta(a.id);
        return { id: a.id, name: s.name, rank: s.rank, team: s.team, provider: a.provider, model: a.model, persona: a.persona };
      }),
      telegramNotify: !!cfg.tgNotify,
      telegramReceivePaused: !!cfg.tgReceivePaused,
      keys: cfg.syncKeys ? cfg.keys : null,
      updatedAt: Date.now()
    }, { merge: true }).catch(function () { /* 무시 */ });
  }

  function pushKeysRemote() {
    if (!sync.user || !cfg.syncKeys) return;
    userDoc('keys').set({
      openai: cfg.keys.openai, anthropic: cfg.keys.anthropic, gemini: cfg.keys.gemini, nvidia: cfg.keys.nvidia,
      geminiBackupKeys: cfg.geminiBackupKeys, geminiActiveIdx: cfg.geminiActiveIdx,
      agentKeys: cfg.agents.reduce(function (o, a) { if (a.key) o[a.id] = a.key; return o; }, {}),
      updatedAt: Date.now()
    }, { merge: true }).catch(function () { /* 무시 */ });
  }

  function pullKeys() {
    if (!sync.user) return;
    userDoc('keys').get().then(function (snap) {
      if (!snap.exists) { pushKeysRemote(); return; }
      var d = snap.data() || {};
      ['openai', 'anthropic', 'gemini', 'nvidia'].forEach(function (p) {
        if (!cfg.keys[p] && typeof d[p] === 'string') cfg.keys[p] = d[p];
      });
      if (Array.isArray(d.geminiBackupKeys)) cfg.geminiBackupKeys = d.geminiBackupKeys.slice(0, 10);
      if (d.agentKeys && typeof d.agentKeys === 'object') {
        cfg.agents.forEach(function (a) { if (!a.key && typeof d.agentKeys[a.id] === 'string') a.key = d.agentKeys[a.id]; });
      }
      saveCfg();
      renderHeader();
      placeEveryone();
      if (!$('#settingsModal').hidden) fillSettingsForm();
    }).catch(function () { /* 무시 */ });
  }

  function pushMessageRemote(m) {
    if (!sync.user) return;
    sync.db.collection('users').doc(sync.user.uid).collection('messages').add({
      role: m.role, agentId: m.agentId || '', name: m.name || '', text: String(m.text || '').slice(0, 4000),
      ts: m.ts || Date.now(), device: 'web'
    }).catch(function () { /* 무시 */ });
  }

  function listenMessages() {
    if (!sync.user || sync._msgUnsub) return;
    try {
      sync._msgUnsub = sync.db.collection('users').doc(sync.user.uid).collection('messages')
        .orderBy('ts', 'desc').limit(40)
        .onSnapshot(function (snap) {
          snap.docChanges().forEach(function (ch) {
            if (ch.type !== 'added') return;
            var d = ch.doc.data() || {};
            if (d.device === 'web' || d.device === 'telegram') {
              if (d.role !== 'assistant') return;
            }
            var exists = chat.some(function (c) { return c.remoteId === ch.doc.id; });
            if (exists) return;
            pushChat({
              id: uid(), remoteId: ch.doc.id, role: d.role === 'user' ? 'user' : 'assistant',
              agentId: d.agentId || 'nico', name: d.name || meta(d.agentId || 'nico').full,
              text: d.text || '', live: true, ts: d.ts || Date.now()
            });
          });
        }, function () { /* 무시 */ });
    } catch (e) { /* 무시 */ }
  }

  function pushShelfRemote(item) {
    if (!sync.user) return;
    if ((item.size || 0) > 800 * 1024) return;
    sync.db.collection('users').doc(sync.user.uid).collection('shelf').doc(item.id).set({
      title: item.title || '', content: item.content || '', kind: item.kind || 'note',
      ts: item.ts || Date.now(), size: item.size || 0, data: item.data || ''
    }).catch(function () { /* 무시 */ });
  }

  function deleteShelfRemote(id) {
    if (!sync.user) return;
    sync.db.collection('users').doc(sync.user.uid).collection('shelf').doc(id).delete().catch(function () { /* 무시 */ });
  }

  function listenShelf() {
    if (!sync.user || sync._shelfUnsub) return;
    try {
      sync._shelfUnsub = sync.db.collection('users').doc(sync.user.uid).collection('shelf')
        .orderBy('ts', 'desc').limit(60)
        .onSnapshot(function (snap) {
          var changed = false;
          snap.docChanges().forEach(function (ch) {
            if (ch.type !== 'added') return;
            if (shelf.some(function (s) { return s.id === ch.doc.id; })) return;
            var d = ch.doc.data() || {};
            shelf.unshift({ id: ch.doc.id, title: d.title, content: d.content, kind: d.kind || 'note', ts: d.ts, size: d.size || 0, data: d.data || '' });
            changed = true;
          });
          if (changed) { write(LS.shelf, shelf); renderShelf(); renderZone(); }
        }, function () { /* 무시 */ });
    } catch (e) { /* 무시 */ }
  }

  function signIn() {
    if (!firebaseConf()) {
      toast('firebase-config.js에 설정을 먼저 넣어 주세요');
      return;
    }
    startSync();
    var go = function () {
      var provider = new window.firebase.auth.GoogleAuthProvider();
      sync.auth.signInWithPopup(provider).then(function () {
        toast('☁️ 동기화를 켰어요');
      }).catch(function (e) {
        toast('로그인을 마치지 못했어요');
      });
    };
    if (window.firebase && window.firebase.auth && sync.auth) go();
    else setTimeout(go, 1200);
  }

  function signOut() {
    if (sync.auth) sync.auth.signOut();
    toast('로그아웃했어요');
  }

  function notifyTelegram(payload) {
    if (!cfg.tgNotify || !sync.user) return;
    try {
      sync.user.getIdToken().then(function (token) {
        fetch('/api/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
          body: JSON.stringify(payload)
        }).catch(function () { /* 브리지가 없으면 조용히 */ });
      }).catch(function () { /* 무시 */ });
    } catch (e) { /* 무시 */ }
  }

  /* ============================================================
     모달 · 메뉴 · 설치
     ============================================================ */
  function openModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    m.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    m.hidden = true;
    if (!$$('.modal:not([hidden])').length) document.body.style.overflow = '';
  }
  function closeAllModals() {
    $$('.modal').forEach(function (m) { m.hidden = true; });
    document.body.style.overflow = '';
  }

  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
  });

  var INSTALL_STEPS = {
    android: ['Chrome에서 오른쪽 위 ⋮ 메뉴를 엽니다.', '「앱 설치」 또는 「홈 화면에 추가」를 누릅니다.', '설치를 누르면 다른 앱처럼 열려요.'],
    ios: ['Safari로 이 페이지를 엽니다.', '아래 공유 버튼(⬆️)을 누릅니다.', '「홈 화면에 추가」를 선택하고 추가를 누릅니다.'],
    pc: ['Chrome·Edge 주소창 오른쪽의 설치 아이콘을 누릅니다.', '또는 ⋮ 메뉴에서 「앱 설치」를 고릅니다.', '바탕화면에서 앱처럼 실행돼요.']
  };
  function renderInstall(tab) {
    var steps = $('#installSteps');
    if (steps) steps.innerHTML = INSTALL_STEPS[tab].map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    $$('#installTabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
    var tip = $('#installTip');
    if (tip) tip.textContent = '이미 설치했거나 설치 창을 닫았다면 위 방법으로 홈 화면에 추가할 수 있어요.';
    var url = $('#installUrl');
    if (url) url.value = location.href;
  }
  function openInstall() {
    if (deferredInstall && deferredInstall.prompt) {
      deferredInstall.prompt();
      deferredInstall = null;
      return;
    }
    var tab = /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'ios' : (/Android/i.test(navigator.userAgent) ? 'android' : 'pc');
    renderInstall(tab);
    openModal('installModal');
  }

  function setChatOpen(open) {
    ui.chatOpen = !!open;
    write(LS.ui, ui);
    var card = $('#chatCard');
    if (card) card.hidden = !open;
    var btn = $('#btnChatToggle');
    if (btn) btn.classList.toggle('is-on', !!open);
    if (open) {
      renderChat();
      var log = $('#chatLog');
      if (log) log.scrollTop = log.scrollHeight;
      $('#chatUnread').hidden = true;
      $('#chatUnread').textContent = '0';
      var input = $('#msgInput');
      if (window.innerWidth >= 980 && input) setTimeout(function () { input.focus(); }, 80);
    }
  }

  function toggleMenu(force) {
    var menu = $('#actionMenu');
    if (!menu) return;
    var show = typeof force === 'boolean' ? force : menu.hidden;
    menu.hidden = !show;
    var btn = $('#btnMenu');
    if (btn) btn.classList.toggle('is-on', show);
  }

  function cafeRest() {
    AUTO.holdUntil = Date.now() + 12500; /* 쉬는 동안에는 자동 이동을 멈춥니다 */
    STAFF.forEach(function (s) { placeActor(s.id, 'lounge'); });
    toast('☕ 다섯 명이 라운지로 내려갔어요');
    say('hayun', '커피 한 잔 하고 올게요!');
    pushChat({ id: uid(), role: 'system', text: '☕ 잠깐 카페 휴식 — 다섯 명이 라운지에 모였어요.', ts: Date.now() });
    setTimeout(function () { AUTO.holdUntil = 0; placeEveryone(); }, 12000);
    renderZone();
  }

  /* ============================================================
     이벤트 연결
     ============================================================ */
  function bindEvents() {
    /* 상단 */
    $('#btnSettings').addEventListener('click', function () {
      fillSettingsForm();
      openModal('settingsModal');
    });
    $('#syncChip').addEventListener('click', function () {
      if (!firebaseConf()) {
        fillSettingsForm();
        openModal('settingsModal');
        setTimeout(function () {
          var sb = $('.sync-box');
          if (sb) sb.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 200);
      } else if (!sync.user) signIn();
      else { fillSettingsForm(); openModal('settingsModal'); }
    });
    $('#modeChip').addEventListener('click', function () {
      fillSettingsForm();
      openModal('settingsModal');
      setTimeout(function () { var k = $('#keyGemini'); if (k) k.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 220);
    });

    /* 구역 카드 액션 */
    document.addEventListener('click', function (ev) {
      var actEl = ev.target.closest ? ev.target.closest('[data-act]') : null;
      if (actEl) {
        var act = actEl.getAttribute('data-act');
        if (act === 'settings') { fillSettingsForm(); openModal('settingsModal'); }
        else if (act === 'status') { renderStatus(); openModal('statusModal'); }
        else if (act === 'meeting') { openMeeting(); }
        else if (act === 'shelf') { renderShelf(); openModal('shelfModal'); }
        else if (act === 'cafe') { cafeRest(); }
        else if (act === 'install') { toggleMenu(false); openInstall(); }
        else if (act === 'zone-close') { closeZone(); }
        toggleMenu(false);
        return;
      }
      var closeEl = ev.target.closest ? ev.target.closest('[data-close]') : null;
      if (closeEl) { closeModal(closeEl.getAttribute('data-close')); }
    });

    /* 핀 바깥을 누르면 이름표 접기 */
    $('#stage').addEventListener('click', function (ev) {
      if (ev.target.closest && ev.target.closest('.pin')) return;
      clearPinSheet();
      $$('.pin.is-open').forEach(function (p) { p.classList.remove('is-open'); });
      /* 캐릭터를 누르면 그 비서와 대화 */
      try {
        var rect = scene.stage.getBoundingClientRect();
        var mx = (ev.clientX - rect.left) / rect.width * 100;
        var my = (ev.clientY - rect.top) / rect.height * 100;
        var hit = null;
        STAFF.forEach(function (s) {
          var a = actorOf(s.id);
          if (Math.abs(a.x - mx) < 5 && my > a.y - 17 && my < a.y + 2) hit = s.id;
        });
        if (hit) {
          ui.target = hit;
          write(LS.ui, ui);
          renderTargets();
          setChatOpen(true);
          say(hit, clickLine(hit));
        }
      } catch (e) { /* 무시 */ }
    });

    /* 채팅 */
    $('#targetRow').addEventListener('click', function (ev) {
      var b = ev.target.closest('.target-chip');
      if (!b) return;
      ui.target = b.getAttribute('data-target');
      write(LS.ui, ui);
      renderTargets();
      var id = ui.target;
      say(id === 'all' ? 'nico' : id, id === 'all' ? '무엇이든 말씀해 주세요.' : '네, ' + meta(id).name + '입니다.');
    });
    $('#composer').addEventListener('submit', function (ev) {
      ev.preventDefault();
      sendMessage($('#msgInput').value);
    });
    $('#msgInput').addEventListener('input', function () { autoGrow(this); });
    $('#msgInput').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        sendMessage(this.value);
      }
    });
    $('#btnChatClose').addEventListener('click', function () { setChatOpen(false); });
    $('#btnChatToggle').addEventListener('click', function () { setChatOpen(!ui.chatOpen); });
    $('#quickRow').addEventListener('click', function (ev) {
      var b = ev.target.closest('.quick-btn');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'meeting') openMeeting();
      else if (act === 'shelf') { renderShelf(); openModal('shelfModal'); }
      else if (act === 'status') { renderStatus(); openModal('statusModal'); }
    });
    $('#btnTgRecv').addEventListener('click', function () {
      if (!syncedToCloud()) {
        toast('☁️ Firebase 동기화를 먼저 켜 주세요');
        fillSettingsForm();
        openModal('settingsModal');
        return;
      }
      cfg.tgReceivePaused = !cfg.tgReceivePaused;
      saveCfg();
      renderHeader();
      if (sync.user) pushSettingsRemote();
      toast(cfg.tgReceivePaused ? '📥 텔레그램 수신을 멈췄어요' : '📥 텔레그램 수신을 켰어요');
    });

    /* 툴바 */
    $('#btnMenu').addEventListener('click', function (ev) { ev.stopPropagation(); toggleMenu(); });
    $('#btnStatus').addEventListener('click', function () { renderStatus(); openModal('statusModal'); });
    $('#btnShelf').addEventListener('click', function () { renderShelf(); openModal('shelfModal'); });
    $('#actionMenu').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      toggleMenu(false);
      if (act === 'meeting') openMeeting();
      else if (act === 'cafe') cafeRest();
      else if (act === 'shelf') { renderShelf(); openModal('shelfModal'); }
      else if (act === 'install') openInstall();
    });
    document.addEventListener('click', function (ev) {
      if (!ev.target.closest('#actionMenu') && !ev.target.closest('#btnMenu')) toggleMenu(false);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      toggleMenu(false);
      clearPinSheet();
      if ($$('.modal:not([hidden])').length) closeAllModals();
    });

    /* 설정 */
    $('#btnAddGeminiBackup').addEventListener('click', function () {
      if (cfg.geminiBackupKeys.length >= 8) { toast('예비 키는 8개까지 저장할 수 있어요'); return; }
      var vals = $$('#geminiBackupList input').map(function (i) { return i.value.trim(); });
      cfg.geminiBackupKeys = vals.concat(['']);
      renderGeminiBackups();
      var inputs = $$('#geminiBackupList input');
      if (inputs.length) inputs[inputs.length - 1].focus();
    });
    $('#geminiBackupList').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-gbdel]');
      if (!b) return;
      var i = Number(b.getAttribute('data-gbdel'));
      var vals = $$('#geminiBackupList input').map(function (inp) { return inp.value.trim(); });
      vals.splice(i, 1);
      cfg.geminiBackupKeys = vals;
      renderGeminiBackups();
    });
    $('#btnRotateGeminiKey').addEventListener('click', function () {
      var pool = geminiPool();
      if (pool.length < 2) { toast('예비 키를 먼저 추가해 주세요'); return; }
      var cur = cfg.geminiActiveIdx;
      var idx = 0;
      for (var i = 0; i < pool.length; i++) if (pool[i].idx === cur) idx = (i + 1) % pool.length;
      cfg.geminiActiveIdx = pool[idx].idx;
      saveCfg();
      renderGeminiState();
      toast('🔄 ' + pool[idx].label + '로 전환했어요');
    });
    $('#btnSaveSettings').addEventListener('click', saveSettings);
    $('#btnClearKeys').addEventListener('click', function () {
      if (!window.confirm('이 기기에 저장된 API 키를 모두 지울까요? (서버에는 아무것도 없습니다)')) return;
      cfg.keys = { openai: '', anthropic: '', gemini: '', nvidia: '' };
      cfg.geminiBackupKeys = [];
      cfg.agents.forEach(function (a) { a.key = ''; });
      saveCfg();
      fillSettingsForm();
      renderHeader();
      placeEveryone();
      toast('키를 모두 지웠어요');
    });
    $('#btnSyncSignIn').addEventListener('click', signIn);
    $('#btnSyncSignOut').addEventListener('click', signOut);
    $('#btnSaveFbConfig').addEventListener('click', function () {
      var raw = $('#fbConfigText').value.trim();
      if (!raw) { toast('설정 JSON을 붙여 넣어 주세요'); return; }
      var i = raw.indexOf('{'), j = raw.lastIndexOf('}');
      if (i >= 0 && j > i) raw = raw.slice(i, j + 1);
      var obj = null;
      try { obj = JSON.parse(raw); } catch (e) { obj = null; }
      if (!obj || !obj.apiKey || !obj.projectId) { toast('apiKey 와 projectId 가 있는 JSON이 필요해요'); return; }
      try { localStorage.setItem('aiOffice.firebase.v1', JSON.stringify(obj)); } catch (e) { /* 무시 */ }
      window.AI_OFFICE_FIREBASE = obj;
      sync.started = false;
      startSync();
      renderSyncState();
      toast('☁️ Firebase 설정을 저장했어요');
    });
    $('#btnClearFbConfig').addEventListener('click', function () {
      try { localStorage.removeItem('aiOffice.firebase.v1'); } catch (e) { /* 무시 */ }
      $('#fbConfigText').value = '';
      renderSyncState();
      toast('이 기기의 Firebase 설정을 지웠어요. 새로고침하면 반영됩니다.');
    });

    /* 상태창 */
    $('#btnStatusRefresh').addEventListener('click', function () {
      if (window.AIOfficeLive && window.AIOfficeLive.refresh) {
        window.AIOfficeLive.refresh();
        toast('현황을 다시 불러오는 중이에요');
      }
      renderStatus();
    });

    /* 자료실 */
    $('#agentSettings').addEventListener('change', function (ev) {
      var sel = ev.target.closest ? ev.target.closest('select[data-f="provider"]') : null;
      if (!sel) return;
      var card = sel.closest('.agent-card');
      var model = card ? card.querySelector('[data-f="model"]') : null;
      if (model) {
        model.value = '';
        model.placeholder = PROVIDERS[sel.value] ? PROVIDERS[sel.value].model : '';
      }
    });
    $('#btnAddNote').addEventListener('click', function () {
      var form = $('#noteForm');
      form.hidden = false;
      form.removeAttribute('data-edit');
      $('#noteTitle').value = '';
      $('#noteBody').value = '';
      $('#noteTitle').focus();
    });
    $('#btnNoteCancel').addEventListener('click', function () { $('#noteForm').hidden = true; });
    $('#btnNoteSave').addEventListener('click', function () {
      var title = $('#noteTitle').value.trim();
      var body = $('#noteBody').value.trim();
      if (!title && !body) { toast('제목이나 내용을 적어 주세요'); return; }
      var form = $('#noteForm');
      var editId = form.getAttribute('data-edit');
      if (editId) {
        shelf.forEach(function (it) { if (it.id === editId) { it.title = title || it.title; it.content = body; it.size = body.length; } });
        write(LS.shelf, shelf);
        renderShelf();
        renderZone();
        toast('메모를 고쳤어요');
      } else {
        addShelfItem({ id: uid(), kind: 'note', title: title || '메모', content: body, ts: Date.now(), size: body.length });
      }
      form.hidden = true;
      form.removeAttribute('data-edit');
      $('#noteTitle').value = '';
      $('#noteBody').value = '';
    });
    $('#fileInput').addEventListener('change', function () {
      if (this.files && this.files.length) handleFiles(this.files);
      this.value = '';
    });
    $('#shelfList').addEventListener('click', function (ev) {
      var op = ev.target.closest('[data-shelf-open]');
      var del = ev.target.closest('[data-shelf-del]');
      if (op) openShelfItem(op.getAttribute('data-shelf-open'));
      else if (del) deleteShelfItem(del.getAttribute('data-shelf-del'));
    });

    /* 회의 */
    $('#btnStartMeeting').addEventListener('click', startMeeting);
    $('#meetingTopic').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); startMeeting(); }
    });

    /* 설치 */
    $$('#installTabs button').forEach(function (b) {
      b.addEventListener('click', function () { renderInstall(b.getAttribute('data-tab')); });
    });
    $('#btnCopyUrl').addEventListener('click', function () {
      var v = location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(v).then(function () { toast('주소를 복사했어요'); });
      } else {
        var i = $('#installUrl');
        i.select();
        try { document.execCommand('copy'); toast('주소를 복사했어요'); } catch (e) { /* 무시 */ }
      }
    });

    /* 잠금 해제/현황 이벤트 */
    document.addEventListener('ai-office-live', function (e) {
      renderHeader();
      renderZone();
      if (!$('#statusModal').hidden) renderStatus();
    });

    window.addEventListener('resize', function () { paintScene(); });
    document.addEventListener('visibilitychange', function () { scene.last = 0; });
  }

  /* ============================================================
     시작
     ============================================================ */
  function init() {
    renderHeader();
    buildPins();
    renderTargets();
    renderChat();
    renderZone();
    renderShelf();
    setChatOpen(ui.chatOpen);
    startScene();
    bindEvents();
    renderSyncState();
    startSync();
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () { /* 무시 */ });
      });
    }
    /* 처음 방문 인사 */
    if (!chat.length) {
      pushChat({
        id: uid(), role: 'assistant', agentId: 'nico', name: '니코 실장',
        text: '어서 오세요! 3D 오피스가 문을 열었어요. 구역 핀을 눌러 오피스를 둘러보고, 아래 채팅에서 저나 팀원에게 말을 걸어 주세요.',
        ts: Date.now()
      });
    }
    if (ui.zone) openZone(ui.zone, false);
    /* PIN 잠금이 이미 풀린 상태로 열렸다면 현황을 한 번 더 그립니다. */
    setTimeout(renderHeader, 600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 다른 스크립트/테스트에서 쓸 수 있는 최소 인터페이스 */
  window.AIOffice = {
    send: function (t) { sendMessage(t); },
    openZone: openZone,
    goto: function (id, zone) { moveTo(id, zone, {}); },
    state: function () {
      var pos = {};
      Object.keys(scene.actors).forEach(function (k) {
        pos[k] = { x: Math.round(scene.actors[k].x * 10) / 10, y: Math.round(scene.actors[k].y * 10) / 10, home: scene.actors[k].home, zone: scene.actors[k].zone, act: scene.actors[k].act, moving: scene.actors[k].path.length > 0, say: scene.actors[k].sayUntil > Date.now() ? scene.actors[k].say : '' };
      });
      return { cfg: cfg, chat: chat, shelf: shelf, real: realCount(), zone: ui.zone, actors: pos, stage: { w: scene.W, h: scene.H } };
    }
  };
})();
