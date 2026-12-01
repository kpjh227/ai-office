'use strict';
/* ============================================================
   /api/telegram — 텔레그램 → 웹 오피스 (Vercel 서버리스)
   텔레그램 봇 웹훅으로 이 주소를 등록해 두면, 보낸 메시지를
   AI 비서(니코 실장)가 Gemini 로 답하고 Firestore 에 기록합니다.

   필요한 ENV
     TELEGRAM_BOT_TOKEN        봇 토큰 (BotFather)
     TELEGRAM_ALLOWED_CHAT_ID  허용할 chat_id (콤마로 여러 개)
     TELEGRAM_WEBHOOK_SECRET   웹훅 secret (setWebhook 의 secret_token)
     GEMINI_API_KEY            Gemini 키 — 콤마로 여러 개(자동 전환)
     GEMINI_DEFAULT_MODEL      (선택) 기본 모델, 예: gemini-2.0-flash
     FIREBASE_SERVICE_ACCOUNT  서비스 계정 JSON 한 줄
     FIREBASE_UID              내 uid (기록을 남길 계정)
     FIREBASE_PROJECT_ID       (선택)
   ============================================================ */

const admin = require('firebase-admin');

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

async function sendTelegram(chatId, text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: String(text).slice(0, 3900), disable_web_page_preview: true })
  }).catch(() => {});
}

async function callGemini(text, systemPrompt) {
  const keys = String(process.env.GEMINI_API_KEY || '')
    .split(',').map((k) => k.trim()).filter(Boolean);
  if (!keys.length) throw new Error('GEMINI_API_KEY 가 없습니다.');
  const model = process.env.GEMINI_DEFAULT_MODEL || 'gemini-2.0-flash';
  let lastErr = null;

  for (let i = 0; i < keys.length; i++) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(model) + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': keys[i] },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text }] }],
          generationConfig: { temperature: 0.8, maxOutputTokens: 700 }
        })
      });
      const j = await r.json().catch(() => null);
      if (!r.ok) {
        const msg = (j && j.error && j.error.message) || ('HTTP ' + r.status);
        lastErr = new Error(msg);
        /* 429·401·403 이면 다음 키로 */
        if ([429, 401, 403].indexOf(r.status) >= 0 && i + 1 < keys.length) continue;
        throw lastErr;
      }
      const parts = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
      const out = (parts || []).filter((p) => p && p.text).map((p) => p.text).join('').trim();
      if (!out) throw new Error('빈 응답');
      return out;
    } catch (e) {
      lastErr = e;
      if (i + 1 >= keys.length) throw lastErr;
    }
  }
  throw lastErr || new Error('AI 호출 실패');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(200).json({ ok: true, note: 'telegram webhook' });

  try {
    /* 웹훅 secret 검증 */
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (secret) {
      const got = String(req.headers['x-telegram-bot-api-secret-token'] || '');
      if (got !== secret) return res.status(401).json({ ok: false });
    }

    let update = req.body;
    if (typeof update === 'string') { try { update = JSON.parse(update || '{}'); } catch (e) { update = {}; } }
    const msg = update && (update.message || update.edited_message);
    if (!msg || !msg.chat) return res.status(200).json({ ok: true });

    const chatId = String(msg.chat.id);
    const allowed = String(process.env.TELEGRAM_ALLOWED_CHAT_ID || '')
      .split(',').map((s) => s.trim()).filter(Boolean);
    if (allowed.length && allowed.indexOf(chatId) === -1) {
      return res.status(200).json({ ok: true, note: 'chat not allowed' });
    }

    const text = String(msg.text || '').trim();
    if (!text) return res.status(200).json({ ok: true });

    /* 명령 */
    if (/^\/(id|chatid)\b/.test(text)) {
      await sendTelegram(chatId, '이 방의 chat_id: ' + chatId);
      return res.status(200).json({ ok: true });
    }
    if (/^\/(help|start)\b/.test(text)) {
      await sendTelegram(chatId,
        '나의 AI 오피스 텔레그램 브리지입니다.\n' +
        '· 아무 말이나 보내면 니코 실장이 답합니다.\n' +
        '· /id — 이 방의 chat_id\n' +
        '· 수신을 잠시 멈추려면 오피스 채팅의 📥 수신 버튼을 끄세요.');
      return res.status(200).json({ ok: true });
    }

    initAdmin();
    const db = admin.firestore();
    const uid = process.env.FIREBASE_UID;
    if (!uid) return res.status(200).json({ ok: true, note: 'FIREBASE_UID 없음' });

    const settingsRef = db.collection('users').doc(uid).collection('settings').doc('main');
    const snap = await settingsRef.get();
    const settings = snap.exists ? (snap.data() || {}) : {};

    if (settings.telegramReceivePaused === true) {
      return res.status(200).json({ ok: true, note: 'paused' });
    }

    const agents = Array.isArray(settings.agents) ? settings.agents : [];
    const nico = agents.find((a) => a && a.id === 'nico') || agents[0] || {};
    const name = nico.name || '니코';
    const persona = nico.persona ||
      '너는 사용자의 AI 비서실장이다. 짧고 또렷하게, 실제로 하지 않은 일은 했다고 말하지 않는다.';

    /* 기록 */
    const messages = db.collection('users').doc(uid).collection('messages');
    await messages.add({
      role: 'user', name: '텔레그램', text, ts: Date.now(), device: 'telegram', chatId
    }).catch(() => {});

    let reply;
    try {
      reply = await callGemini(text, persona + '\n한국어로 4문장 이내로 답한다.');
    } catch (e) {
      reply = '지금 AI 연결이 잠깐 막혀 답하지 못했어요. (' + String(e && e.message || e).slice(0, 120) + ')';
    }

    await messages.add({
      role: 'assistant', agentId: 'nico', name: name, text: reply, ts: Date.now(), device: 'telegram', chatId
    }).catch(() => {});

    await sendTelegram(chatId, reply);
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(200).json({ ok: false, error: String(err && err.message ? err.message : err) });
  }
};
