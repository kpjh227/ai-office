/* ============================================================
   Firebase 공개 클라이언트 설정 (선택)
   ------------------------------------------------------------
   여기에 본인 Firebase 프로젝트의 "웹 앱" 설정을 넣으면
   ☁️ 동기화(설정·API 키·대화·자료실)가 켜집니다.

   · 여기에 들어가는 값은 비밀값이 아닙니다. Firebase 웹 설정은
     원래 브라우저에 공개되는 식별자이고, 실제 보호는 아래 두 가지로 합니다.
       1) Firestore 보안 규칙(firestore.rules) — users/{uid}/** 는 본인만
       2) Authentication 의 Google 로그인
   · 서비스 계정 키·봇 토큰 같은 진짜 비밀값은 절대 여기에 넣지 마세요.
     그 값들은 Vercel 환경변수(README 참고)에만 둡니다.

   예시:
   window.AI_OFFICE_FIREBASE = {
     apiKey: "AIza...",
     authDomain: "내프로젝트.firebaseapp.com",
     projectId: "내프로젝트",
     storageBucket: "내프로젝트.firebasestorage.app",
     messagingSenderId: "000000000000",
     appId: "1:000000000000:web:xxxxxxxxxxxx"
   };
   ============================================================ */
window.AI_OFFICE_FIREBASE = null;
