'use strict';
/* ============================================================
   /api/nvidia — NVIDIA NIM 프록시 (Vercel 서버리스)
   브라우저에서 integrate.api.nvidia.com 을 직접 부를 수 없을 때
   (CORS 헤더 없음) 이 함수를 통해 호출합니다.

   요청: POST { model, messages, temperature, max_tokens, key? }
     · key 를 본문에 담아 보내면 그 키를 쓰고, 없으면 env NVIDIA_API_KEY 사용
   응답: NVIDIA 의 chat/completions JSON 을 그대로 돌려줍니다.
   ============================================================ */

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
  res.setHeader('Vary', 'Origin');
}

module.exports = async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body || '{}'); } catch (e) { body = {}; }
    }
    if (!body || typeof body !== 'object') body = {};

    const key = String(body.key || process.env.NVIDIA_API_KEY || '').trim();
    if (!key) return res.status(400).json({ error: 'NVIDIA API 키가 없습니다. 설정에서 키를 넣거나 Vercel ENV NVIDIA_API_KEY 를 지정하세요.' });

    const payload = {
      model: body.model || process.env.NVIDIA_DEFAULT_MODEL || 'nvidia/nemotron-3.5-bolt-e4b',
      messages: Array.isArray(body.messages) ? body.messages : [],
      temperature: typeof body.temperature === 'number' ? body.temperature : 0.7,
      max_tokens: typeof body.max_tokens === 'number' ? body.max_tokens : 700,
      stream: false
    };
    if (!payload.messages.length) return res.status(400).json({ error: 'messages 가 필요합니다.' });

    const upstream = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': 'Bearer ' + key
      },
      body: JSON.stringify(payload)
    });

    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.send(text);
  } catch (err) {
    return res.status(502).json({ error: 'NVIDIA 프록시 오류: ' + (err && err.message ? err.message : String(err)) });
  }
};
