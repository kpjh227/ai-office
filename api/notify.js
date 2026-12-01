'use strict';
/* ============================================================
   /api/notify — 웹 오피스 → 텔레그램 (Vercel 서버리스)
   · Authorization: Bearer <Firebase ID Token> 을 검증합니다.
   · 허용된 사용자(FIREBASE_UID 또는 NOTIFY_ALLOWED_UIDS)만 발송할 수 있습니다.
   · chatId 는 서버 ENV 기본 방 또는 settings/main.telegramRooms 에 등록된 방만 허용합니다.
   · 분당 30건, 본문 3,500자 제한.

   필요한 ENV
     TELEGRAM_BOT_TOKEN        봇 토큰
     TELEGRAM_ALLOWED_CHAT_ID  기본 chat_id (콤마로 여러 개 가능)
     FIREBASE_SERVICE_ACCOUNT  서비스 계정 JSON 한 줄
     FIREBASE_UID              허용할 사용자 uid (선택: NOTIFY_ALLOWED_UIDS 콤마 목록)
   ============================================================ */

const admin = require('firebase-admin');

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
  res.setHeader('Vary', 'Origin');
}

function initAdmin() {
  if (admin.apps && admin.apps.length) return admin.app();
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다.');
  let cred;
  try { cred = JSON.parse(raw); } catch (e) { throw new Error('FIREBASE_SERVICE_ACCOUNT JSON 형식 오류'); }
  if (cred.private_key && cred.private_key.indexOf('\\n') >= 0) {
    cred.private_key = cred.private_key.replace(/\\n/g, '\n');
  }
  return admin.initializeApp({
    credential: admin.credential.cert(cred),
    projectId: cred.project_id || process.env.FIREBASE_PROJECT_ID
  });
}

const buckets = new Map();
function rateLimited(uid) {
  const now = Date.now();
  const b = buckets.get(uid) || { t: now, n: 0 };
  if (now - b.t > 60000) { b.t = now; b.n = 0; }
  b.n += 1;
  buckets.set(uid, b);
  return b.n > 30;
}

module.exports = async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) return res.status(500).json({ error: 'TELEGRAM_BOT_TOKEN 이 없습니다.' });

    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return res.status(401).json({ error: '로그인 토큰이 필요합니다.' });

    initAdmin();
    const decoded = await admin.auth().verifyIdToken(token);
    const uid = decoded.uid;

    const allowed = String(process.env.NOTIFY_ALLOWED_UIDS || process.env.FIREBASE_UID || '')
      .split(',').map((s) => s.trim()).filter(Boolean);
    if (allowed.length && allowed.indexOf(uid) === -1) {
      return res.status(403).json({ error: '허용되지 않은 사용자입니다.' });
    }
    if (rateLimited(uid)) return res.status(429).json({ error: '잠시 후 다시 시도하세요(분당 30건).' });

    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch (e) { body = {}; } }
    body = body || {};

    const text = String(body.text || '').slice(0, 3500);
    if (!text.trim()) return res.status(400).json({ error: '보낼 내용이 없습니다.' });

    const emoji = String(body.senderEmoji || '🔔').slice(0, 8);
    const who = String(body.senderName || '오피스').slice(0, 60);
    const kind = String(body.kind || 'system').slice(0, 20);
    const prefix = kind === 'meeting' ? '[회의] ' : (kind === 'agent' ? '' : '[' + kind + '] ');
    const message = emoji + ' ' + who + '\n' + prefix + text;

    /* 허용된 chat_id 결정 */
    const envChats = String(process.env.TELEGRAM_ALLOWED_CHAT_ID || '')
      .split(',').map((s) => s.trim()).filter(Boolean);
    let rooms = [];
    try {
      const snap = await admin.firestore().collection('users').doc(uid).collection('settings').doc('main').get();
      const d = snap.exists ? snap.data() : {};
      if (Array.isArray(d.telegramRooms)) rooms = d.telegramRooms.map((r) => String(r && r.id || '')).filter(Boolean);
    } catch (e) { /* 방 목록을 못 읽어도 ENV 기본 방으로 보냄 */ }

    const allowedChats = envChats.concat(rooms);
    let chatId = String(body.chatId || '').trim();
    if (chatId) {
      if (allowedChats.length && allowedChats.indexOf(chatId) === -1) {
        return res.status(403).json({ error: '허용되지 않은 chat_id 입니다.' });
      }
    } else {
      chatId = envChats[0] || rooms[0] || '';
    }
    if (!chatId) return res.status(400).json({ error: '보낼 텔레그램 방이 없습니다.' });

    const tg = await fetch('https://api.telegram.org/bot' + botToken + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: message, disable_web_page_preview: true })
    });
    const out = await tg.json().catch(() => ({}));
    if (!tg.ok || out.ok === false) {
      return res.status(502).json({ error: '텔레그램 전송 실패', detail: out });
    }
    return res.status(200).json({ ok: true, chatId });
  } catch (err) {
    return res.status(500).json({ error: String(err && err.message ? err.message : err) });
  }
};
