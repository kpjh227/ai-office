# 🏢 나의 AI 오피스 · 3D 미니어처 비서실

아이소메트릭 **3D 미니어처 오피스**에서 AI 비서 5명과 함께 일하는 개인 비서실입니다.
빌드 과정이 없는 정적 웹 앱(GitHub Pages)이고, 선택형으로 Firebase 동기화와 Vercel 텔레그램 브리지를 붙일 수 있어요.

- 라이브: <https://kpjh227.github.io/ai-office/>
- 구조: `index.html` + `app.css` + `app.js` + `lock.css` + `lock.js` + `assets/`

---

## 1. 화면

- **상단 바**: 브랜드 · `☁️ 동기화` 상태 · 모드 칩(`🎬 데모` / `🔑 실제 n/5`) · `⚙️ 설정`
- **3D 오피스 카드**: `assets/office-3d.png` 위에 투명 canvas 로 5명의 비서를 그리고, 다섯 구역 핀을 %좌표로 얹습니다.
  - 핀은 평소 **작은 반투명 다크 원 + 빛나는 초록 점**이고, 누르면 그 핀만 이름표와 함께 펼쳐지며 아래 요약 카드가 그 구역으로 바뀝니다.
  - 좌표: 지휘실(54%, 24%) · 회의실(20%, 33%) · 업무 데스크(47%, 56%) · 자료 책꽂이(84%, 34%) · 라운지(73%, 65%)
- **구역 요약 카드**
  - `지휘실` = 비서실 요약(전체/실제 API/데모) + 실제 안건 + `📊 상태창` · `⚙️ 설정`
  - `업무 데스크` = 근무 중인 비서와 모델·상태
  - `회의실` = `📣 회의 소집` + 최근 회의 메모
  - `자료 책꽂이` = `📚 자료실` + 자료 수·용량
  - `라운지` = 데모 모드 비서 + `☕ 카페 휴식`
- **채팅 카드**: 대상 칩(전체/비서별) · `📥 텔레그램 수신` · 대화록 · 입력창 · `📣 회의 소집` · `📚 자료실` · `📊 상태창`
- **하단 툴바**: `💬 채팅` · `🧰 메뉴` · `📊 상태` · `📚 자료실` · `🔒 잠금`
- **PWA**: `manifest.json` + `sw.js` — 홈 화면에 추가하면 앱처럼 열립니다. (`🧰 메뉴 → 📲 홈 화면에 추가`)

### 비서 5명

| id | 이름 | 역할 | 팀 |
|---|---|---|---|
| `nico` | 니코 실장 | 일정 총괄 · 지시 분배 · 요약 보고 | AI 비서실 |
| `tax` | 김민재 과장 | 홈택스·신고 · 지원사업·바우처 · 복지 | 세무·지원팀 |
| `life` | 이하윤 대리 | 일정·모닝콜 · 구매·배송 · 생활 정보 | 운영·생활팀 |
| `create` | 박서준 사원 | 웹툰·이미지 · 콘텐츠 기획 · 카피 | 크리에이티브팀 |
| `yu` | 최유진 사원 | 자료조사 · 고객응대 · 건강·문화 지원 | 자료·고객응대팀 |

캐릭터는 `assets/chars/` 의 3D 클레이 피규어 PNG(투명 256×320)입니다. 이동은 `현재 구역 문 → 중앙 복도 → 도착 구역 문 → 자기 자리` 순서로 걷고, 걷는 동안 살짝 튀고 서 있을 때는 호흡하는 움직임이 붙습니다.

**앉기 반응** — 자리에 도착하면 `*-sit.png`(같은 얼굴·머리·옷의 앉은 자세)로 바뀌어 실제로 앉습니다.
- 업무 데스크: 의자에 앉아 타자 치는 리듬으로 상체가 살짝 까딱이고, 그 책상 모니터에 은은한 빛과 흐르는 코드 줄이 뜹니다.
- 라운지(보라 소파·민트 안락의자): 편하게 앉아 느긋한 호흡과 함께 `☕` 가 떠오릅니다.
- 회의실 분홍 의자: `💬`, 지휘실 의자: `📋` 로 회의·현황 점검 중임을 보여 줍니다.
- 걷는 중이거나 자료 책꽂이 앞에 서 있을 때는 기존 `*-stand.png` 그대로입니다.

**자율 이동(살아 있는 오피스)** — 데모 모드에서도 다섯 명이 한자리에 서 있지 않습니다.
- 4~7초 간격으로 각자 다른 타이밍에 업무 데스크·라운지·자료 책꽂이·지휘실·회의실을 스스로 골라 걸어갑니다. (회의실은 자동으로는 1~2명만)
- 도착하면 그 구역에 맞는 행동과 말풍선(`보고서 정리 중`, `잠깐 커피 한 잔 ☕`, `자료 찾아보는 중 📚`, `전체 현황 점검 중`, `아이디어 얘기 중 💬`)을 보여 줍니다. 말풍선은 한 번에 1~2명만 띄워 화면이 지저분해지지 않습니다.
- 캐릭터를 누르면 지금 하는 일을 한마디로 말하고 그 비서와의 대화가 열립니다.
- 실제 API 키가 있는 비서는 업무 데스크를 우선하되 가끔 책꽂이·지휘실을 오갑니다.
- `📣 회의 소집`·`☕ 카페 휴식`처럼 사용자가 직접 부른 동작이 있으면 그동안은 자율 이동을 멈춥니다.

---

## 2. PIN 잠금과 실제 업무 현황

- 4자리 PIN 잠금(`lock.css` · `lock.js`)이 화면을 가립니다. PIN 원문은 저장되지 않고 `SHA-256(SALT+PIN)` 해시만 코드에 있습니다.
- 잠금이 풀린 **그 순간에만** PIN 으로 키를 유도해 `live-status.json`(AES-256-GCM, PBKDF2-SHA256 250,000회)을 복호화합니다.
  - 저장소가 공개이므로 현황은 평문이 아니라 암호문만 올라갑니다. 형식: `{ v, alg, kdf, salt, iv, ct }`
  - 복호화된 내용은 메모리와 `sessionStorage`에만 있고, `🔒 잠금`을 누르거나 탭을 닫으면 사라집니다.
  - `sw.js`는 `live-status.json` 을 절대 캐시하지 않습니다.
- 복호화된 현황(`updatedAt`, `headline`, `staff`, `agendas`, `log`)은 지휘실 카드·업무 데스크·`📊 상태창`에 실시간으로 표시됩니다.

> 현황을 새로 올릴 때는 같은 PIN으로 암호화한 뒤 `live-status.json`만 교체하면 됩니다. (PIN을 바꾸려면 `lock.js`의 해시와 암호문을 함께 갱신)

---

## 3. 실제 AI 대화

- `⚙️ 설정 → AI 제공사 키`에 키를 넣으면 그 제공사의 비서가 **업무 데스크로 출근**합니다. 키가 없으면 **데모 모드**로 라운지에서 쉽니다.
- 지원 제공사: **OpenAI**, **Anthropic**, **Google Gemini**(예비 키 여러 개 + 429/401/403 자동 전환 + 수동 `🔄 다음 키로 전환`), **NVIDIA NIM**(무료 제공사, `/api/nvidia` 프록시 폴백)
- 비서마다 제공사·모델·개별 키·역할(시스템 프롬프트)을 따로 정할 수 있습니다. 개별 키가 있으면 공통 키보다 먼저 씁니다.
- 키 저장 위치
  - 기본: 브라우저 `localStorage` (`aiOffice.v2.cfg`)
  - `☁️ Google로 로그인` + `API 키도 내 계정에 동기화`를 켠 경우: 본인 계정의 Firestore `users/{uid}/settings/keys`
  - **서버로는 전송되지 않습니다.** (AI 제공사 API 로 직접 호출)
- 호출이 실패하면 그 비서는 데모 답변으로 내려가고, 이유를 한 줄로 알려 줍니다.

---

## 4. 파일 구성

```
index.html            화면(마크업)
app.css               라이트 파스텔 테마
app.js                오피스 렌더링 · 핀 · 채팅 · 회의 · 자료실 · 설정 · 동기화
lock.css / lock.js    PIN 잠금 + live-status 복호화 (그대로 사용)
firebase-config.js    Firebase 공개 설정 (기본 null = 동기화 꺼짐)
firestore.rules       users/{uid}/** 본인만 읽기/쓰기
manifest.json / sw.js PWA
assets/office-3d.png  3D 미니어처 오피스 (webp 212KB 우선 로딩)
assets/chars/*.png    3D 클레이 피규어(서기/앉기/얼굴)
api/telegram.js       텔레그램 → 웹 (웹훅)
api/notify.js         웹 → 텔레그램
api/nvidia.js         NVIDIA NIM CORS 프록시
vercel.json           함수 설정 · CORS 헤더
package.json          firebase-admin 의존성
```

---

## 5. Firebase 동기화 (선택)

1. Firebase 콘솔에서 프로젝트를 만들고 **웹 앱**을 추가합니다.
2. **Authentication → Sign-in method → Google** 을 사용 설정합니다.
3. **Firestore Database** 를 만듭니다(프로덕션 모드).
4. `firebase-config.js` 의 `window.AI_OFFICE_FIREBASE = null;` 을 본인 웹 앱 설정 객체로 바꿉니다.
   ```js
   window.AI_OFFICE_FIREBASE = {
     apiKey: "AIza...", authDomain: "내프로젝트.firebaseapp.com",
     projectId: "내프로젝트", storageBucket: "내프로젝트.firebasestorage.app",
     messagingSenderId: "000000000000", appId: "1:...:web:..."
   };
   ```
5. 보안 규칙을 올립니다.
   ```bash
   firebase deploy --only firestore:rules   # firestore.rules 사용
   ```
6. 웹에서 `☁️ Google로 로그인` → `API 키도 내 계정에 동기화` 를 켜고 저장합니다.

저장 위치:

| 경로 | 내용 |
|---|---|
| `users/{uid}/settings/main` | 비서 목록·제공사·모델·페르소나, 텔레그램 설정, (동기화 시) 키 |
| `users/{uid}/settings/keys` | 제공사 키, Gemini 예비 키, 비서별 키 |
| `users/{uid}/messages` | 대화 기록(최근 200개 구독) |
| `users/{uid}/shelf` | 자료실 메모·파일 |

`firebase-config.js`의 값은 **비밀값이 아닙니다**(브라우저 공개 식별자). 실제 보호는 위 보안 규칙과 Google 로그인이 담당합니다.

---

## 6. Vercel 텔레그램 · NVIDIA 브리지 (선택)

이 저장소를 Vercel에 그대로 올리면 `api/` 아래 함수 3개가 함께 배포됩니다.
GitHub Pages는 정적 호스팅이라 `api/`가 동작하지 않으므로, 브리지를 쓰려면 Vercel(또는 다른 Node 호스팅)에 같은 저장소를 연결하세요.

### 환경변수

| 이름 | 필수 | 설명 |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | ✅ | BotFather 봇 토큰 |
| `TELEGRAM_ALLOWED_CHAT_ID` | ✅ | 허용할 chat_id (콤마로 여러 개) |
| `TELEGRAM_WEBHOOK_SECRET` | ✅ | 웹훅 secret_token (임의의 긴 문자열) |
| `GEMINI_API_KEY` | ✅ | Gemini 키 — 콤마로 여러 개 넣으면 자동 전환 |
| `GEMINI_DEFAULT_MODEL` | – | 기본 `gemini-2.0-flash` |
| `FIREBASE_SERVICE_ACCOUNT` | ✅ | 서비스 계정 JSON **한 줄** |
| `FIREBASE_UID` | ✅ | 내 계정 uid (기록을 남길 곳) |
| `FIREBASE_PROJECT_ID` | – | 서비스 계정에 없을 때 |
| `NOTIFY_ALLOWED_UIDS` | – | `/api/notify` 허용 uid 목록 |
| `NVIDIA_API_KEY` | – | `/api/nvidia` 기본 키(브라우저가 키를 보내면 생략 가능) |
| `NVIDIA_DEFAULT_MODEL` | – | 기본 NVIDIA 모델 |

> ⚠️ 서비스 계정 키·봇 토큰은 **절대 저장소에 커밋하지 마세요.** Vercel 환경변수에만 둡니다.

### 웹훅 등록

```bash
curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://<내-vercel-도메인>/api/telegram","secret_token":"<TELEGRAM_WEBHOOK_SECRET>"}'
```

- `/api/telegram`: 텔레그램 메시지를 받아 Gemini 로 답하고 `users/{uid}/messages` 에 기록 + 텔레그램 회신합니다.
  - `settings/main.telegramReceivePaused === true` 이면 일반 메시지는 조용히 건너뜁니다(`/id`, `/help` 는 동작).
- `/api/notify`: `Authorization: Bearer <Firebase ID Token>` 검증 → 허용된 방으로만 발송. 분당 30건 · 3,500자 제한.
- `/api/nvidia`: `POST { model, messages, key? }` → NVIDIA `chat/completions` 로 중계(CORS 허용).

브리지를 붙인 뒤 웹에서 `☁️ 로그인` + `회의·답변을 텔레그램으로 받기`를 켜면, 비서의 답변과 회의 메모가 텔레그램으로도 갑니다.

---

## 7. 개인정보 · 보안 원칙

- 공개 저장소입니다. **실명·상호·전화번호·주소 같은 개인정보와 어떤 API 키·비밀값도 코드/커밋에 넣지 않습니다.**
- 실제 업무 현황은 암호문(`live-status.json`)으로만 올라가고, PIN을 아는 사람만 브라우저에서 풀 수 있습니다.
- 사용자 API 키는 브라우저 또는 본인 계정 Firestore에만 저장되고, AI 제공사 API 로만 전송됩니다.
- Firebase 보안 규칙상 다른 사용자는 내 `users/{uid}/**` 를 읽을 수 없습니다.
- 잠금(`🔒`)을 누르면 복호화 키와 화면의 현황이 즉시 지워집니다.

---

## 8. 배포

GitHub Pages(브랜치 `main`, 폴더 `/`)에 그대로 올리면 됩니다. `.nojekyll` 이 있어 `assets/` 가 그대로 서빙됩니다.

```bash
git add -A
git commit -m "3D 미니어처 오피스로 개편"
git push origin main
```

`sw.js` 의 `CACHE` 버전을 올리면 방문자 브라우저의 캐시도 새 버전으로 바뀝니다.
