/* ============================================================
   나의 AI 오피스 — AI 비서실
   순수 바닐라 JS. 외부 라이브러리 없음.
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- 기본 정의 ---------------- */
  var LS = {
    agenda: 'jho.agendas.v1',
    bots: 'jho.customBots.v1',
    status: 'jho.status.v1',
    chat: 'jho.chat.v1',
    ai: 'jho.ai.v1',
    seeded: 'jho.seeded.v1'
  };

  var CORE_STAFF = [
    { id: 'nico', name: '니코', rank: '비서실장', short: '실장', team: 'AI 비서실',
      gender: 'f', look: 'nico', color: '#ff8a3d', badge: 'ㄴ',
      duty: ['일정 총괄', '지시 분배', '요약·보고'],
      speech: '안건부터 순서대로 정리해 볼까요?' },
    { id: 'tax', name: '김민재', rank: '과장', short: '과장', team: '세무·지원팀',
      gender: 'm', look: 'minjae', color: '#46d5bf',
      duty: ['홈택스·신고', '지원사업·바우처', '복지·건강검진'],
      speech: '기한이 짧은 건부터 확인하겠습니다.' },
    { id: 'life', name: '이하윤', rank: '대리', short: '대리', team: '운영·생활팀',
      gender: 'f', look: 'hayun', color: '#7aa7ff',
      duty: ['일정·모닝콜', '구매·배송', '생활 정보'],
      speech: '주문과 일정은 제가 챙기겠습니다.' },
    { id: 'create', name: '박서준', rank: '사원', short: '사원', team: '크리에이티브팀',
      gender: 'm', look: 'seojun', color: '#f47bb0',
      duty: ['웹툰·이미지', '콘텐츠 기획', '카피·디자인'],
      speech: '소재는 이미 몇 개 준비해 뒀습니다.' },
    { id: 'yu', name: '최유진', rank: '사원', short: '사원', team: '자료조사·고객응대팀',
      gender: 'f', look: 'yujin', color: '#b3a0f0',
      duty: ['자료조사', '고객응대', '홍보 지원'],
      speech: '자료 조사와 고객 응대는 제가 맡을게요.' }
  ];

  var AGENDA_SEED = [
    { title: '이번 달 매출·지출 정리', tag: 'tax', due: '2026-11-30' },
    { title: '신규 콘텐츠 기획안 검토', tag: 'cre', due: '2026-12-05' },
    { title: '연말 정산 서류 준비', tag: 'tax', due: '2026-12-31' },
    { title: '내년 업무 계획 초안 작성', tag: 'life', due: '2026-12-31' }
  ];

  var RANK_BY_TAG = { all: '니코 실장', tax: '김민재 과장', life: '이하윤 대리', cre: '박서준 사원', yu: '최유진 사원' };

  /* ---------------- 인물 인형 (전신 SVG) ----------------
     2.7등신 미니 피규어. viewBox 0 0 48 74, 발끝이 y=74.
     부품마다 클래스를 두어 CSS 로 포즈(자세)를 바꿉니다. */
  var LOOKS = {
    nico: {
      skin: '#ffd9bd', skinD: '#efb794', hair: '#6f4128', style: 'bob',
      top: '#ef7a2c', topD: '#c9601b', shirt: '#fff3e4', accent: '#ff8a3d', accentD: '#e0701e',
      bottom: '#4d5768', shoe: '#6a4023',
      skirt: true, glasses: false, tie: false, scarf: true, badge: true, earrings: true
    },
    minjae: {
      skin: '#f6cfae', skinD: '#e0b08c', hair: '#241d28', style: 'short',
      top: '#2a3852', topD: '#1e2a40', shirt: '#f4f7fb', accent: '#46d5bf', accentD: '#2fae9c',
      bottom: '#26314a', shoe: '#1b1f28',
      skirt: false, glasses: true, tie: true
    },
    hayun: {
      skin: '#ffe0c8', skinD: '#f0c1a4', hair: '#8a5a34', style: 'pony',
      top: '#9fd8c6', topD: '#7fbfab', shirt: '#fff6ea', accent: '#7aa7ff', accentD: '#5b86db',
      bottom: '#7386a3', shoe: '#efe4d6',
      skirt: true, earrings: true, buttons: true, flats: true
    },
    yujin: {
      skin: '#ffdcc4', skinD: '#f0bd9f', hair: '#3b2a2e', style: 'halfup',
      top: '#a99ae6', topD: '#8e7fd0', shirt: '#fbf8ff', accent: '#f4a3b8', accentD: '#e0879f',
      bottom: '#5f6482', shoe: '#f4ece1',
      skirt: true, earrings: true, buttons: true, flats: true
    },
    seojun: {
      skin: '#f7d3b0', skinD: '#e3b28c', hair: '#2a2129', style: 'fringe',
      top: '#c9925f', topD: '#a97a4c', shirt: '#fbf7f0', accent: '#f47bb0', accentD: '#d95f94',
      bottom: '#4a6a92', shoe: '#f2f2f2',
      skirt: false, sneaker: true
    },
    m1: {
      skin: '#f3cba8', skinD: '#dda884', hair: '#2b232d', style: 'short',
      top: '#3a6b63', topD: '#2c534d', shirt: '#f2f6f4', accent: '#46d5bf', accentD: '#2fae9c',
      bottom: '#3c4a5e', shoe: '#232a34', skirt: false
    },
    m2: {
      skin: '#ffd7b8', skinD: '#eab290', hair: '#3a2b22', style: 'fringe',
      top: '#4a4f5c', topD: '#3a3f4b', shirt: '#ffffff', accent: '#9d8bd8', accentD: '#7d6cb8',
      bottom: '#3d4250', shoe: '#20242c', skirt: false, glasses: true, tie: true
    },
    f1: {
      skin: '#ffdcc4', skinD: '#efb99c', hair: '#4a2f26', style: 'bob',
      top: '#e08aa8', topD: '#c77391', shirt: '#fff3f6', accent: '#f47bb0', accentD: '#d95f94',
      bottom: '#5d6478', shoe: '#7a4a3a', skirt: true, earrings: true, buttons: true
    },
    f2: {
      skin: '#ffe2cc', skinD: '#f2c3a6', hair: '#6b4a33', style: 'long',
      top: '#8f86cc', topD: '#7770b4', shirt: '#f6f4ff', accent: '#9d8bd8', accentD: '#7d6cb8',
      bottom: '#5a6178', shoe: '#3a3f4b', skirt: true, earrings: true
    }
  };

  /* 뒤통수/긴머리 — 몸통보다 먼저 그립니다 */
  function hairBack(L) {
    if (L.style === 'long') {
      return '<path d="M12.6 21c-2.8 8.6-2.2 16 1 20.8h5.6c-3.2-7.6-3.8-14-3-20.8z" fill="' + L.hair + '"/>' +
        '<path d="M35.4 21c2.8 8.6 2.2 16-1 20.8h-5.6c3.2-7.6 3.8-14 3-20.8z" fill="' + L.hair + '"/>';
    }
    if (L.style === 'pony') {
      return '<path d="M33.2 14.4c5.2 1.6 8.2 5.6 7.4 10.6-.7 4.6-3.4 8-7.2 9.2 1.8-6.6 1.4-13.4-.2-19.8z" fill="' + L.hair + '"/>' +
        '<circle cx="33.6" cy="15.6" r="2.1" fill="' + L.accent + '"/>';
    }
    if (L.style === 'halfup') {
      return '<path d="M12.6 21c-2.8 8.6-2.2 16 1 20.8h5.6c-3.2-7.6-3.8-14-3-20.8z" fill="' + L.hair + '"/>' +
        '<path d="M35.4 21c2.8 8.6 2.2 16-1 20.8h-5.6c3.2-7.6 3.8-14 3-20.8z" fill="' + L.hair + '"/>' +
        '<ellipse cx="24" cy="8.6" rx="6.1" ry="4.2" fill="' + L.hair + '"/>' +
        '<path d="M29.4 5.4c1.8-1.2 3.6-.5 4 1.3.4 1.7-.7 3.1-2.5 3.3-1.6.2-2.7-.7-2.9-2z" fill="' + L.accent + '"/>' +
        '<circle cx="28.6" cy="7.6" r="1.15" fill="' + L.accentD + '"/>';
    }
    return '';
  }

  /* 앞머리 — 얼굴 위에 얹습니다 */
  function hairFront(L) {
    var h = L.hair;
    if (L.style === 'bob') {
      return '<path d="M12.4 22.2C10.8 12.6 16 7.4 24 7.4s13.2 5.2 11.6 14.8c-1.2-4.2-3.1-6.9-5.2-9-1.8 1.5-4 2.3-6.4 2.3-2.5 0-4.6-.8-6.2-2.1-2.1 2.2-3.9 5.2-5.2 8.8z" fill="' + h + '"/>' +
        '<path d="M17.4 13.6c-1.6 1.6-2.8 3.8-3.4 6.4-.4 2.4-.2 4.6.4 6.4 1.4-.8 2.2-2.6 2.4-5.4.2-2.6.4-5 .6-7.4z" fill="' + h + '"/>' +
        '<path d="M30.6 13.6c1.6 1.6 2.8 3.8 3.4 6.4.4 2.4.2 4.6-.4 6.4-1.4-.8-2.2-2.6-2.4-5.4-.2-2.6-.4-5-.6-7.4z" fill="' + h + '"/>';
    }
    if (L.style === 'short') {
      return '<path d="M13 21.8c-.9-7.4 3.6-12.6 11-12.6s11.9 5.2 11 12.6c-1.2-4.8-3.2-6.8-6.4-6.8-2 0-2.8.8-4.6.8-2.6 0-3.6-1.4-5.4-.2-1.8 1.2-3.4 3.2-5.6 6.2z" fill="' + h + '"/>';
    }
    if (L.style === 'pony') {
      return '<path d="M13 22c-1-8 3.6-13.6 11-13.6S36 14 35 22c-.6-3-1.6-5-3-6.4-2.4 1.8-5 2.6-8 2.6s-5.6-.8-8-2.6c-1.4 1.4-2.4 3.4-3 6.4z" fill="' + h + '"/>' +
        '<path d="M14.6 13.4c2.4-1.8 5.2-2.6 9.4-2.6" fill="none" stroke="#a9744f" stroke-width="1" stroke-linecap="round" opacity=".55"/>';
    }
    if (L.style === 'long') {
      return '<path d="M12.8 22.4c-1.2-8.8 3.8-14.6 11.2-14.6s12.4 5.8 11.2 14.6c-.8-3.6-2-5.8-3.6-7.2-2.2 1.8-4.6 2.6-7.6 2.6s-5.4-.8-7.6-2.6c-1.6 1.4-2.8 3.6-3.6 7.2z" fill="' + h + '"/>';
    }
    if (L.style === 'halfup') {
      return '<path d="M12.9 22.2c-1.2-8.8 3.6-14.4 11.1-14.4s12.3 5.6 11.1 14.4c-.7-3.4-1.9-5.6-3.4-7-2.3 1.7-4.7 2.5-7.7 2.5s-5.4-.8-7.7-2.5c-1.5 1.4-2.7 3.6-3.4 7z" fill="' + h + '"/>' +
        '<path d="M15.4 12.6c-1.3 1.5-2.2 3.4-2.8 5.8-.4 1.7-.4 3.3 0 4.8 1.1-.8 1.7-2.2 1.9-4.3.2-2.1.5-4.2 1.5-6.1z" fill="' + h + '"/>' +
        '<path d="M32.6 12.6c1.3 1.5 2.2 3.4 2.8 5.8.4 1.7.4 3.3 0 4.8-1.1-.8-1.7-2.2-1.9-4.3-.2-2.1-.5-4.2-1.5-6.1z" fill="' + h + '"/>';
    }
    /* fringe */
    return '<path d="M12.8 21.8c-.8-7.6 3.8-12.8 11.2-12.8s12 5.2 11.2 12.8c-1-5.2-3.6-7.6-6.2-7.6-2.6 0-3.6 1.4-6 1.4s-3.4-1.4-5.8-1.4c-2.6 0-3.6 2.8-4.4 7.6z" fill="' + h + '"/>';
  }

  /* 얼굴 — 48×48 기준(머리 중심 y=20.2) */
  function headInner(L) {
    var s = '';
    /* 귀 */
    s += '<circle cx="13.9" cy="21.7" r="1.9" fill="' + L.skin + '"/><circle cx="34.1" cy="21.7" r="1.9" fill="' + L.skin + '"/>';
    /* 얼굴 */
    s += '<ellipse cx="24" cy="20.2" rx="10.3" ry="11" fill="' + L.skin + '"/>';
    /* 앞머리 */
    s += hairFront(L);
    /* 눈 */
    if (L.skirt) {
      s += '<g class="eyes">' +
        '<ellipse cx="19.8" cy="20.7" rx="1.8" ry="2.1" fill="#3a2b33"/><ellipse cx="28.2" cy="20.7" rx="1.8" ry="2.1" fill="#3a2b33"/>' +
        '<circle cx="20.45" cy="19.9" r=".62" fill="#fff"/><circle cx="28.85" cy="19.9" r=".62" fill="#fff"/>' +
        '<circle cx="19.15" cy="21.6" r=".3" fill="#d9a9b6" opacity=".85"/><circle cx="27.55" cy="21.6" r=".3" fill="#d9a9b6" opacity=".85"/>' +
        '<path d="M17.9 18.3l-1.4-.5M30.1 18.3l1.4-.5" stroke="#4a3138" stroke-width=".8" stroke-linecap="round"/>' +
        '</g>';
    } else {
      s += '<g class="eyes">' +
        '<ellipse cx="19.9" cy="20.9" rx="1.35" ry="1.65" fill="#2a2229"/><ellipse cx="28.1" cy="20.9" rx="1.35" ry="1.65" fill="#2a2229"/>' +
        '<circle cx="20.35" cy="20.3" r=".44" fill="#fff" opacity=".92"/><circle cx="28.55" cy="20.3" r=".44" fill="#fff" opacity=".92"/>' +
        '</g>';
    }
    /* 눈썹 */
    s += '<path d="M18.2 16.6c.8-.6 1.9-.7 2.6-.2M27.2 16.4c.7-.5 1.8-.4 2.6.2" stroke="' + L.hair + '" stroke-width=".75" stroke-linecap="round" opacity=".6" fill="none"/>';
    /* 코 */
    s += '<path d="M24 21.9v1.2" stroke="' + L.skinD + '" stroke-width=".85" stroke-linecap="round"/>';
    /* 입 */
    s += '<path d="M21.6 25c1.4 1.7 3.4 1.7 4.8 0" fill="none" stroke="#c4636f" stroke-width="1.05" stroke-linecap="round"/>';
    /* 볼 */
    s += '<ellipse cx="17.4" cy="23.5" rx="2" ry="1.25" fill="#ff9d9d" opacity=".4"/>' +
      '<ellipse cx="30.6" cy="23.5" rx="2" ry="1.25" fill="#ff9d9d" opacity=".4"/>';
    /* 안경 */
    if (L.glasses) {
      s += '<g fill="none" stroke="#e3cd97" stroke-width=".85" opacity=".95">' +
        '<circle cx="19.9" cy="20.9" r="3.2"/><circle cx="28.1" cy="20.9" r="3.2"/>' +
        '<path d="M23.1 20.9h1.8"/><path d="M16.7 20.3l-1.9-.6M31.3 20.3l1.9-.6"/></g>';
    }
    /* 귀걸이 */
    if (L.earrings) {
      s += '<circle cx="13.8" cy="24.4" r=".72" fill="#ffd166"/><circle cx="34.2" cy="24.4" r=".72" fill="#ffd166"/>';
    }
    return s;
  }

  /* 커피잔 — 오른손에 쥔 채 팔과 함께 움직입니다 */
  function mugSVG() {
    return '<g class="prop prop-mug">' +
      '<rect x="29.6" y="42" width="7.8" height="7.6" rx="1.8" fill="#ffffff" stroke="#93a7bd" stroke-width=".6"/>' +
      '<path d="M37.4 44.2h1.6a2 2 0 0 1 0 4h-1.6" fill="none" stroke="#93a7bd" stroke-width="1.15"/>' +
      '<rect x="30" y="45.6" width="7" height="2" fill="#5b8de0" opacity=".85"/>' +
      '<ellipse cx="33.5" cy="42.2" rx="3.9" ry="1.2" fill="#7a4c2c"/>' +
      '<ellipse cx="33.5" cy="42.2" rx="3" ry=".8" fill="#452818"/>' +
      '<g class="steam">' +
      '<path d="M31.2 40.6c-1.2-1.6.8-2.8-.4-4.4" fill="none" stroke="#ffffff" stroke-width="1" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M34.8 40.4c-1.2-1.9 1-2.8 0-4.3" fill="none" stroke="#ffffff" stroke-width="1" stroke-linecap="round" opacity=".5"/>' +
      '<path d="M37 40.6c-1-1.4.7-2.4-.2-3.8" fill="none" stroke="#ffffff" stroke-width=".9" stroke-linecap="round" opacity=".38"/>' +
      '</g></g>';
  }

  /* 수다 미니 말풍선·반짝이 (이모지 대신 SVG 로 그려 어디서나 같게 보이도록) */
  function puffSVG() {
    return '<g class="prop prop-puff">' +
      '<g class="puff puff-a"><rect x="31" y="3.4" width="12" height="7.6" rx="3.4" fill="#ffffff" opacity=".94"/>' +
      '<path d="M33.4 10.6l-1.6 3 3.2-1.5z" fill="#ffffff" opacity=".94"/>' +
      '<circle cx="34.4" cy="7.2" r=".8" fill="#8b9aad"/><circle cx="37" cy="7.2" r=".8" fill="#8b9aad"/><circle cx="39.6" cy="7.2" r=".8" fill="#8b9aad"/></g>' +
      '<g class="puff puff-b"><rect x="4.6" y="6.6" width="10.4" height="6.8" rx="3" fill="#ffe6c9" opacity=".95"/>' +
      '<path d="M15 12.4l2 2.6-3.6-.9z" fill="#ffe6c9" opacity=".95"/>' +
      '<circle cx="8.2" cy="10" r=".75" fill="#d59a5c"/><circle cx="10.4" cy="10" r=".75" fill="#d59a5c"/><circle cx="12.6" cy="10" r=".75" fill="#d59a5c"/></g>' +
      '<g class="puff puff-c"><path d="M38.4 20.6l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#ffe08a"/></g>' +
      '</g>';
  }

  function dollSVG(lookKey) {
    var L = LOOKS[lookKey] || LOOKS.m1;
    var s = '';
    var legFill = L.skirt ? L.skin : L.bottom;

    /* 그림자 */
    s += '<ellipse class="d-sh" cx="24" cy="71.2" rx="10.6" ry="2.4" fill="#07090d" opacity=".3"/>';
    s += '<g class="d-body">';

    /* 뒤머리 */
    s += '<g class="d-hairback" transform="translate(24 20.2) scale(1.16) translate(-24 -20.2)">' + hairBack(L) + '</g>';

    /* 다리 */
    for (var i = 0; i < 2; i++) {
      var left = i === 0;
      var cx = left ? 19.4 : 28.6;
      var x = left ? 16.3 : 25.7;
      s += '<g class="leg ' + (left ? 'leg-l' : 'leg-r') + '">' +
        '<rect x="' + x + '" y="50.6" width="6.4" height="18.6" rx="3.2" fill="' + legFill + '"/>';
      if (L.sneaker) {
        s += '<path d="M' + (cx - 4.8) + ' 67.4h9.6c.9 0 1.4 1.4.6 2.1-.8.7-2 .9-3.4.9h-4c-1.4 0-2.6-.4-3.2-1.2-.6-.8-.4-1.8.4-1.8z" fill="' + L.shoe + '"/>' +
          '<path d="M' + (cx - 4.6) + ' 69.4h9" stroke="#d8d8d8" stroke-width=".8" stroke-linecap="round"/>' +
          '<circle cx="' + (cx + 2.2) + '" cy="68.2" r=".5" fill="' + L.accent + '"/>';
      } else if (L.flats) {
        s += '<ellipse cx="' + cx + '" cy="69.2" rx="4.5" ry="2.6" fill="' + L.shoe + '"/>' +
          '<path d="M' + (cx - 3.4) + ' 67.6h6.8" stroke="#cbbdab" stroke-width=".8" stroke-linecap="round"/>';
      } else {
        s += '<ellipse cx="' + cx + '" cy="69.3" rx="4.3" ry="2.6" fill="' + L.shoe + '"/>' +
          '<path d="M' + (cx - 2.6) + ' 67.9h5.2" stroke="#000" stroke-width=".6" opacity=".18" stroke-linecap="round"/>';
      }
      s += '</g>';
    }

    /* 목 */
    s += '<rect x="21.5" y="25.6" width="5" height="9" rx="2.2" fill="' + L.skinD + '"/>';

    /* 몸통 */
    s += '<g class="d-torso">';
    if (L.skirt) {
      s += '<path d="M15.4 43.6h17.2l3 11.8c-4.6 2.4-19 2.4-23.6 0z" fill="' + L.bottom + '"/>' +
        '<path d="M15.4 43.6h17.2l.6 2.4H14.8z" fill="' + L.bottom + '" opacity=".55"/>';
    } else {
      s += '<path d="M15.6 43.4h16.8v10.8c-4 1.8-12.8 1.8-16.8 0z" fill="' + L.bottom + '"/>' +
        '<path d="M23.4 46.2h1.2v9.4h-1.2z" fill="' + L.bottom + '" opacity=".45"/>';
    }
    /* 재킷·상의 */
    s += '<path d="M24 31.4c6.2 0 10.2 2.6 10.8 7.2l1.1 8.4c.2 1.5-1 2.6-2.5 2.6H14.6c-1.5 0-2.7-1.1-2.5-2.6l1.1-8.4c.6-4.6 4.6-7.2 10.8-7.2z" fill="' + L.top + '"/>';
    /* 셔츠 */
    s += '<path d="M20.8 33.2h6.4l2.4 7.2-5.6 4.4-5.6-4.4z" fill="' + L.shirt + '"/>';
    /* 넥타이 */
    if (L.tie) {
      s += '<path d="M23 32.2h2l.6 2.4-1.6 1.2z" fill="' + L.accentD + '"/>' +
        '<path d="M24 35.2l2 2.2-2 9.2-2-9.2z" fill="' + L.accent + '"/>';
    }
    /* 스카프 (니코) */
    if (L.scarf) {
      s += '<path d="M19 31.2h10c1.9 0 2.4 2.2.7 3.4-3.2 2.4-8.2 2.4-11.4 0-1.7-1.2-1.2-3.4.7-3.4z" fill="' + L.accent + '"/>' +
        '<path d="M22.4 34.6l-1.6 6 2.4.7 1.2-5.6z" fill="' + L.accentD + '"/>';
    }
    /* 라펠 */
    s += '<path d="M20.4 31.8l-3.2 13.4M27.6 31.8l3.2 13.4" stroke="#ffffff" stroke-width=".8" opacity=".26" fill="none" stroke-linecap="round"/>';
    /* 카디건 단추 (하윤) */
    if (L.buttons) {
      s += '<path d="M24 33.4v13" stroke="#ffffff" stroke-width=".7" opacity=".34"/>' +
        '<circle cx="24" cy="37.6" r=".85" fill="#ffffff" opacity=".62"/>' +
        '<circle cx="24" cy="41.8" r=".85" fill="#ffffff" opacity=".62"/>';
    }
    /* 캐주얼 — 흰 티가 보이게 (서준) */
    if (L.sneaker) {
      s += '<path d="M20.2 32.2l3.8 12.6 3.8-12.6z" fill="' + L.shirt + '" opacity=".95"/>' +
        '<circle cx="29.6" cy="40" r="1.1" fill="' + L.accent + '"/>';
    }
    /* 명찰 (니코) */
    if (L.badge) {
      s += '<g><rect x="27.2" y="36.2" width="5.6" height="4.6" rx="1.3" fill="#fff7ee"/>' +
        '<path d="M28.9 37.6v2.2h2.4" stroke="#e0701e" stroke-width=".95" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>';
    }
    s += '</g>';

    /* 팔 */
    s += '<g class="arm arm-l">' +
      '<rect x="12.3" y="33.4" width="5.6" height="15.6" rx="2.8" fill="' + L.top + '"/>' +
      '<rect x="12.6" y="45.4" width="5" height="3.4" rx="1.6" fill="' + L.shirt + '" opacity=".9"/>' +
      '<circle cx="15.1" cy="49.6" r="2.7" fill="' + L.skin + '"/>' +
      '</g>';
    s += '<g class="arm arm-r">' +
      '<rect x="30.1" y="33.4" width="5.6" height="15.6" rx="2.8" fill="' + L.top + '"/>' +
      '<rect x="30.4" y="45.4" width="5" height="3.4" rx="1.6" fill="' + L.shirt + '" opacity=".9"/>' +
      '<circle cx="32.9" cy="49.6" r="2.7" fill="' + L.skin + '"/>' +
      mugSVG() +
      '</g>';

    /* 머리 */
    s += '<g class="head"><g transform="translate(24 20.2) scale(1.16) translate(-24 -20.2)">' + headInner(L) + '</g></g>';

    /* 수다 미니 말풍선 */
    s += puffSVG();
    s += '</g>';

    return '<svg class="doll-svg" viewBox="0 0 48 74" aria-hidden="true">' + s + '</svg>';
  }
  /* ---------------- DOM 헬퍼 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function store(key, value) {
    try {
      if (value === undefined) { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; }
      localStorage.setItem(key, JSON.stringify(value));
      return value;
    } catch (e) { return null; }
  }
  function drop(key) { try { localStorage.removeItem(key); } catch (e) {} }

  /* ---------------- 상태 ---------------- */
  var state = {
    agendas: [],
    customStaff: [],
    chat: [],
    ai: { provider: 'off', key: '', model: '' },
    filter: 'all',
    aiBusy: false,
    mode: 'live',
    scene: null,
    lastPhase: null,
    autoMeeting: false,
    seenScenes: {}
  };

  function loadState() {
    var a = store(LS.agenda);
    if (!a || !a.length) {
      if (!store(LS.seeded)) {
        state.agendas = AGENDA_SEED.map(function (x, i) {
          return { id: 'a' + (i + 1) + '-' + Date.now().toString(36), title: x.title, tag: x.tag, due: x.due, done: false, created: Date.now() };
        });
        store(LS.agenda, state.agendas);
        store(LS.seeded, 1);
      } else { state.agendas = []; }
    } else { state.agendas = a; }

    var cb = store(LS.bots);
    if (cb) state.customStaff = cb;

    var c = store(LS.chat);
    if (c && c.length) state.chat = c;

    var ai = store(LS.ai);
    if (ai) state.ai = Object.assign(state.ai, ai);
  }

  function saveAgendas() { store(LS.agenda, state.agendas); }
  function saveChat() { store(LS.chat, state.chat.slice(-60)); }
  function saveCustomStaff() { store(LS.bots, state.customStaff); }

  /* ---------------- 날짜 ---------------- */
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function todayStart() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function daysLeft(iso) {
    if (!iso) return null;
    var p = String(iso).split('-');
    if (p.length !== 3) return null;
    var due = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return Math.round((due - todayStart()) / 86400000);
  }
  function dLabel(iso) {
    var d = daysLeft(iso);
    if (d === null) return '';
    if (d === 0) return 'D-DAY';
    if (d > 0) return 'D-' + d;
    return 'D+' + Math.abs(d);
  }
  function dClass(iso) {
    var d = daysLeft(iso);
    if (d === null) return '';
    if (d <= 3) return 'urgent';
    if (d <= 7) return 'soon';
    return '';
  }
  function prettyDate(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    return Number(p[1]) + '월 ' + Number(p[2]) + '일';
  }
  function timeNow() {
    var n = new Date();
    return pad(n.getHours()) + ':' + pad(n.getMinutes());
  }
  function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }

  /* ---------------- 근무 스케줄 ---------------- */
  var PHASE = {
    before:  { label: '출근 전',   scene: 'before',  light: 'night', win: 'night',   status: '출근 전' },
    commute: { label: '출근 인사', scene: 'commute', light: 'day',   win: 'morning', status: '출근' },
    am:      { label: '오전 업무', scene: 'work',    light: 'day',   win: 'day',     status: '업무 중' },
    lunch:   { label: '점심·탕비실', scene: 'lunch', light: 'day',   win: 'day',     status: '휴식 중' },
    pm:      { label: '오후 업무', scene: 'work',    light: 'day',   win: 'day',     status: '업무 중' },
    off:     { label: '퇴근 완료', scene: 'off',     light: 'night', win: 'night',   status: '퇴근' }
  };

  var MANUAL = {
    commute: { phase: 'commute', scene: 'commute', light: 'day',   win: 'morning', label: '출근 인사',   note: '체험 · 출근 08:55' },
    lunch:   { phase: 'lunch',   scene: 'lunch',   light: 'day',   win: 'day',     label: '점심·탕비실', note: '체험 · 점심 12:20' },
    meeting: { phase: 'meeting', scene: 'meeting', light: 'day',   win: 'day',     label: '전체 회의 중', note: '체험 · 회의 14:00' },
    off:     { phase: 'off',     scene: 'off',     light: 'night', win: 'night',   label: '퇴근 완료',   note: '체험 · 퇴근 18:05' }
  };

  function livePhase(mins) {
    if (mins < 530) return 'before';      /* ~08:50 */
    if (mins < 550) return 'commute';     /* 08:50~09:10 */
    if (mins < 720) return 'am';          /* 09:10~12:00 */
    if (mins < 780) return 'lunch';       /* 12:00~13:00 */
    if (mins < 1080) return 'pm';         /* 13:00~18:00 */
    return 'off';                          /* 18:00~ */
  }

  function windowFor(hour) {
    if (hour >= 5 && hour < 8) return 'morning';
    if (hour >= 8 && hour < 16.5) return 'day';
    if (hour >= 16.5 && hour < 19) return 'sunset';
    return 'night';
  }

  function resolveScene() {
    var mins = nowMin();
    if (state.mode === 'live') {
      var ph = livePhase(mins);
      var m = PHASE[ph];
      var h = mins / 60;
      var light = (h < 6.6 || h >= 19) ? 'night' : 'day';
      return {
        phase: ph, scene: m.scene, label: m.label, status: m.status,
        light: light, win: windowFor(h),
        note: '지금 ' + timeNow() + ' · ' + m.label, live: true
      };
    }
    var x = MANUAL[state.mode] || MANUAL.lunch;
    return {
      phase: x.phase, scene: x.scene, label: x.label, status: (x.phase === 'off' ? '퇴근' : (x.phase === 'lunch' ? '휴식 중' : '업무 중')),
      light: x.light, win: x.win, note: x.note, live: false
    };
  }

  /* ---------------- 오피스 좌표계 (장면 viewBox 360×270) ----------------
     좌표는 인형의 '발끝' 위치입니다. */
  var VB = { w: 360, h: 300 };

  var SPOT = {
    /* 업무 데스크 2열 × 3행 — d6 은 신규 채용 여분 자리 */
    d1: { x: 30, y: 166, pose: 'typing', sit: 'desk', ly: -24, zone: 'desk' },
    d2: { x: 92, y: 166, pose: 'typing', sit: 'desk', ly: -24, zone: 'desk' },
    d3: { x: 30, y: 216, pose: 'typing', sit: 'desk', ly: -24, zone: 'desk' },
    d4: { x: 92, y: 216, pose: 'typing', sit: 'desk', ly: -24, zone: 'desk' },
    d5: { x: 30, y: 266, pose: 'typing', sit: 'desk', ly: -24, zone: 'desk' },
    d6: { x: 92, y: 266, pose: 'typing', sit: 'desk', ly: -24, zone: 'desk' },
    /* 회의실 테이블 — 앞줄 4석 + 뒤줄 2석 */
    m1: { x: 142, y: 190, pose: 'meet', sit: 'meet', ly: -34, zone: 'meeting' },
    m2: { x: 180, y: 190, pose: 'meet', sit: 'meet', ly: -18, zone: 'meeting' },
    m3: { x: 218, y: 190, pose: 'meet', sit: 'meet', ly: -34, zone: 'meeting' },
    m4: { x: 160, y: 172, pose: 'meet', sit: 'meet', ly: 17, zone: 'meeting' },
    m5: { x: 198, y: 172, pose: 'meet', sit: 'meet', ly: 33, zone: 'meeting' },
    m6: { x: 236, y: 172, pose: 'meet', sit: 'meet', ly: 17, zone: 'meeting' },
    /* 탕비실 */
    t1: { x: 256, y: 206, pose: 'coffee', sit: 'stool', zone: 'pantry' },
    t2: { x: 342, y: 206, pose: 'coffee', sit: 'stool', zone: 'pantry' },
    s1: { x: 288, y: 158, pose: 'coffee', sit: 0, zone: 'pantry' },
    p2: { x: 318, y: 158, pose: 'coffee', sit: 0, zone: 'pantry' },
    c1: { x: 260, y: 264, pose: 'chat', sit: 0, face: 'r', zone: 'pantry' },
    c2: { x: 296, y: 280, pose: 'chat', sit: 0, face: 'l', zone: 'pantry' },
    /* 출입구 */
    e1: { x: 136, y: 274, pose: 'idle', zone: 'door' },
    e2: { x: 156, y: 292, pose: 'idle', zone: 'door' },
    e3: { x: 176, y: 274, pose: 'idle', zone: 'door' },
    e4: { x: 196, y: 292, pose: 'idle', zone: 'door' },
    e5: { x: 216, y: 274, pose: 'idle', zone: 'door' },
    e6: { x: 236, y: 292, pose: 'idle', zone: 'door' },
    sb1: { x: 16, y: 250, pose: 'idle', sit: 0, zone: 'standby' },
    sb2: { x: 42, y: 258, pose: 'idle', sit: 0, zone: 'standby' },
    sb3: { x: 68, y: 250, pose: 'idle', sit: 0, zone: 'standby' },
    sb4: { x: 94, y: 258, pose: 'idle', sit: 0, zone: 'standby' }
  };

  /* 장면별 기본 자리 */
  var PLAN = {
    before: {},
    commute: { tax: 'd1', life: 'd2', create: 'd3', nico: 'd4', yu: 'd5' },
    work: { tax: 'd1', life: 'd2', create: 'd3', nico: 'd4', yu: 'd5' },
    lunch: { nico: 't1', tax: 't2', yu: 's1', life: 'c1', create: 'c2' },
    meeting: { nico: 'm1', tax: 'm2', life: 'm3', create: 'm4', yu: 'm5' },
    off: { nico: 'd4' }
  };

  var CORE_IDS = ['nico', 'tax', 'life', 'create', 'yu'];

  /* 여분 책상 — 신규 채용 팀원이 자동으로 앉는 자리 */
  var EXTRA_DESKS = ['d6'];
  var EXTRA_MEET = ['m6'];
  var EXTRA_LUNCH = ['p2'];
  var STANDBY_MAX = 4;

  function customIds() {
    return state.customStaff.map(function (b) { return b.id; });
  }
  function seatedCustomIds() { return customIds().slice(0, EXTRA_DESKS.length); }
  function standbyCustom() { return state.customStaff.slice(EXTRA_DESKS.length); }
  function activeIds() {
    return CORE_IDS.concat(seatedCustomIds()).filter(function (id) { return !!seatEl(id); });
  }
  function planFor(scene) {
    var plan = {}, base = PLAN[scene] || {};
    Object.keys(base).forEach(function (k) { plan[k] = base[k]; });
    seatedCustomIds().forEach(function (id, i) {
      if (scene === 'work' || scene === 'commute') plan[id] = EXTRA_DESKS[i] || null;
      else if (scene === 'meeting') plan[id] = EXTRA_MEET[i] || null;
      else if (scene === 'lunch') plan[id] = EXTRA_LUNCH[i] || null;
      else plan[id] = null;
    });
    return plan;
  }
  var POSES = ['typing', 'coffee', 'chat', 'meet', 'walk', 'idle'];

  function seatEl(id) { return document.querySelector('.seat[data-bot="' + id + '"]'); }

  /* 신규 채용 팀원의 좌석을 무대에 만들고, 자리를 잃은 좌석은 걷어냅니다 */
  function ensureCustomSeats() {
    var stage = $('#stage');
    if (!stage) return;
    var want = seatedCustomIds();
    $$('.seat[data-custom="1"]', stage).forEach(function (el) {
      if (want.indexOf(el.getAttribute('data-bot')) < 0 && el.parentNode) el.parentNode.removeChild(el);
    });
    want.forEach(function (id) {
      if (stage.querySelector('.seat[data-bot="' + id + '"]')) return;
      var el = document.createElement('button');
      el.className = 'seat';
      el.setAttribute('data-bot', id);
      el.setAttribute('data-custom', '1');
      el.setAttribute('data-face', 'v');
      el.innerHTML = '<span class="doll"></span>';
      el.addEventListener('click', function () { tapSeat(el); });
      stage.insertBefore(el, $('#labelLayer'));
    });
  }

  function setPose(seat, pose) {
    POSES.forEach(function (p) { seat.classList.remove('p-' + p); });
    seat.classList.add('p-' + (pose || 'idle'));
    seat.setAttribute('data-pose', pose || 'idle');
  }

  function placeSeat(seat, sp, walk) {
    seat.style.left = (sp.x / VB.w * 100).toFixed(2) + '%';
    seat.style.top = (sp.y / VB.h * 100).toFixed(2) + '%';
    seat.style.zIndex = String(Math.round(sp.y));
    seat.setAttribute('data-ly', String(sp.y + (sp.ly || 0)));
    if (sp.sit) seat.setAttribute('data-sit', sp.sit); else seat.removeAttribute('data-sit');
    seat.classList.toggle('sit', !walk && !!sp.sit);
    seat.setAttribute('data-face', sp.face || 'v');
    if (walk) {
      POSES.forEach(function (p) { seat.classList.remove('p-' + p); });
      seat.classList.add('p-walk');
      seat.setAttribute('data-pose', 'walk');
    }
    syncLabels();
  }

  /* ---------------- 자율 생활 루프 ---------------- */
  var LIFE = { timer: null, beat: null, home: {}, spot: {}, ret: {} };

  function lifeStop() {
    if (LIFE.timer) { clearTimeout(LIFE.timer); LIFE.timer = null; }
    if (LIFE.beat) { clearTimeout(LIFE.beat); LIFE.beat = null; }
    Object.keys(LIFE.ret).forEach(function (k) { clearTimeout(LIFE.ret[k]); });
    LIFE.ret = {};
  }

  function retLater(id, fn, ms) {
    if (LIFE.ret[id]) clearTimeout(LIFE.ret[id]);
    LIFE.ret[id] = setTimeout(fn, ms);
  }

  function lifeWalkTo(id, key, opts) {
    var seat = seatEl(id), sp = SPOT[key];
    if (!seat || !sp) return;
    opts = opts || {};
    LIFE.spot[id] = key;
    var key0 = key;
    var depart = function () {
      if (LIFE.spot[id] !== key0) return;
      seat.setAttribute('data-spot', key0);
      placeSeat(seat, sp, true);
      retLater(id, function () {
        if (LIFE.spot[id] !== key0) return;
        setPose(seat, opts.pose || sp.pose);
        seat.classList.toggle('sit', !!sp.sit);
        if (opts.hold) {
          retLater(id, function () {
            if (LIFE.spot[id] !== key0) return;
            if (opts.then) opts.then();
          }, opts.hold);
        }
      }, opts.instant ? 0 : 700);
    };
    if (opts.instant || !seat.classList.contains('sit')) {
      seat.classList.remove('sit');
      depart();
    } else {
      /* 앉아 있다가 일어나서 출발 */
      seat.classList.remove('sit');
      setPose(seat, 'idle');
      retLater(id, function () {
        if (LIFE.spot[id] !== key0) return;
        depart();
      }, 320);
    }
  }

  function lifeGoHome(id, instant) {
    var key = LIFE.home[id];
    if (!key || !SPOT[key]) return;
    lifeWalkTo(id, key, { instant: !!instant });
  }

  var PANTRY_SPOTS = ['s1', 't1', 't2', 'p2'];

  function spotTaken(key, exceptId) {
    var ids = Object.keys(LIFE.spot);
    for (var i = 0; i < ids.length; i++) {
      if (ids[i] !== exceptId && LIFE.spot[ids[i]] === key) return true;
    }
    return false;
  }

  function freeAtHome() {
    return activeIds().filter(function (id) {
      var seat = seatEl(id);
      return seat && LIFE.home[id] && LIFE.spot[id] === LIFE.home[id];
    });
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function lifeBeat() {
    var ph = LIFE.phase;
    if (!ph) return;
    if (ph === 'work' || ph === 'pm' || ph === 'am') {
      var free = freeAtHome();
      if (!free.length) return;
      var who = pick(free);
      var r = Math.random();
      if (r < 0.52) {
        /* 탕비실에 커피를 내리러 감 */
        var open = PANTRY_SPOTS.filter(function (k) { return !spotTaken(k, who); });
        var key = pick(open.length ? open : PANTRY_SPOTS);
        lifeWalkTo(who, key, {
          hold: 7000 + Math.random() * 5000,
          then: function () { lifeGoHome(who); }
        });
      } else if (r < 0.8 && free.length > 1 && !spotTaken('c1') && !spotTaken('c2')) {
        /* 둘이 탕비실에서 마주 서서 수다 */
        var other = pick(free.filter(function (x) { return x !== who; }));
        var hold = 9000 + Math.random() * 4000;
        lifeWalkTo(who, 'c1', { pose: 'chat', hold: hold, then: function () { lifeGoHome(who); } });
        setTimeout(function () {
          lifeWalkTo(other, 'c2', { pose: 'chat', hold: hold - 600, then: function () { lifeGoHome(other); } });
        }, 380);
      } else {
        /* 자리에서 기지개 */
        var seat = seatEl(who);
        if (!seat) return;
        seat.classList.add('stretch');
        setTimeout(function () { seat.classList.remove('stretch'); }, 2600);
      }
    } else if (ph === 'lunch') {
      var ids = activeIds().filter(function (id) { return seatEl(id) && !seatEl(id).classList.contains('away'); });
      if (!ids.length) return;
      var w = pick(ids);
      var spots = ['t1', 't2', 'c1', 'c2', 's1', 'p2'];
      var k = pick(spots.filter(function (x) { return x !== LIFE.spot[w] && !spotTaken(x, w); }));
      lifeWalkTo(w, k, { hold: 8000 + Math.random() * 6000, then: function () { lifeGoHome(w); } });
    } else if (ph === 'meeting') {
      var m = pick(activeIds());
      var s2 = seatEl(m);
      if (!s2) return;
      s2.classList.add('lift');
      setTimeout(function () { s2.classList.remove('lift'); }, 2200);
    }
  }

  function lifeLoop() {
    LIFE.timer = setTimeout(function () {
      try { lifeBeat(); } catch (e) { /* 한 번 실패해도 루프는 계속 */ }
      lifeLoop();
    }, 4200 + Math.random() * 2800);
  }

  function lifeScene(sc) {
    lifeStop();
    LIFE.phase = sc.phase;
    LIFE.spot = {};
    var ids = activeIds();
    ids.forEach(function (id) {
      var seat = seatEl(id);
      if (!seat) return;
      seat.classList.remove('stretch', 'lift', 'show-bubble');
    });

    if (sc.scene === 'before') {
      ids.forEach(function (id) {
        var seat = seatEl(id);
        if (seat) { seat.classList.add('away'); LIFE.home[id] = null; }
      });
      return;
    }

    if (sc.scene === 'off') {
      var EXITS = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6'];
      ids.forEach(function (id, i) {
        var seat = seatEl(id);
        if (!seat) return;
        seat.classList.remove('away');
        var e = EXITS[i % EXITS.length];
        if (id === 'nico') {
          LIFE.home[id] = 'd4';
          lifeWalkTo(id, 'd4', { instant: true, pose: 'typing' });
        } else if (e) {
          LIFE.home[id] = null;
          lifeWalkTo(id, e, { pose: 'walk' });
          var s2 = seat;
          setTimeout(function () { s2.classList.add('away'); syncLabels(); }, 1650);
        }
      });
      return;
    }

    if (sc.scene === 'commute') {
      var plan = planFor('commute');
      ids.forEach(function (id, i) {
        var seat = seatEl(id);
        if (!seat) return;
        LIFE.home[id] = plan[id];
        var eKey = 'e' + (i + 1);
        /* 한 명씩 들어와 입구에서 인사한 뒤 자기 자리로 걸어간다 */
        seat.classList.add('away');
        setTimeout(function () {
          seat.classList.remove('away');
          LIFE.spot[id] = eKey;
          placeSeat(seat, SPOT[eKey], true);
          setPose(seat, 'chat');
          syncLabels();
          setTimeout(function () {
            lifeWalkTo(id, plan[id], {
              hold: 900,
              then: function () {
                var s3 = seatEl(id);
                if (s3) setPose(s3, 'typing');
              }
            });
          }, 1000);
        }, 400 + i * 1500);
      });
      return;
    }

    /* work · lunch · meeting */
    var plan2 = planFor(sc.scene === 'work' ? 'work' : sc.scene);
    ids.forEach(function (id, i) {
      var seat = seatEl(id);
      if (!seat) return;
      seat.classList.remove('away');
      LIFE.home[id] = plan2[id] || null;
      if (!LIFE.home[id]) { seat.classList.add('away'); return; }
      var from = LIFE.spot[id];
      var awayFar = !from || !SPOT[from] || Math.abs(SPOT[from].x - SPOT[LIFE.home[id]].x) > 120
        || Math.abs(SPOT[from].y - SPOT[LIFE.home[id]].y) > 60;
      placeSeat(seat, SPOT[LIFE.home[id]], awayFar);
      seat.setAttribute('data-spot', LIFE.home[id]);
      LIFE.spot[id] = LIFE.home[id];
      if (awayFar) {
        (function (seatEl2, key) {
          retLater(id, function () {
            if (LIFE.spot[id] !== key) return;
            setPose(seatEl2, SPOT[key].pose);
            seatEl2.classList.toggle('sit', !!SPOT[key].sit);
            syncLabels();
          }, 740);
        })(seat, LIFE.home[id]);
      } else {
        setPose(seat, SPOT[LIFE.home[id]].pose);
        seat.classList.toggle('sit', !!SPOT[LIFE.home[id]].sit);
      }
    });
    lifeLoop();
  }

  /* ---------------- 상태 표시 ---------------- */
  var STATUS_TEXT = {
    on: '근무 중', focus: '회의 중', lunch: '휴식 중', off: '퇴근', move: '이동 중'
  };

  function statusOf(id) {
    var seat = seatEl(id);
    if (!seat) return 'off';
    if (seat.classList.contains('away')) return 'off';
    var sc = state.scene || {};
    if (sc.scene === 'before') return 'off';
    if (sc.scene === 'off' && id !== 'nico') return 'off';
    var pose = seat.getAttribute('data-pose') || 'idle';
    return POSE_STATUS[pose] || 'on';
  }

  var POSE_STATUS = { typing: 'on', coffee: 'lunch', chat: 'lunch', meet: 'focus', walk: 'move', idle: 'on' };

  function statusFor(id) { return statusOf(id); }

  /* ---------------- 직원 목록 ---------------- */
  function allStaff() { return CORE_STAFF.concat(state.customStaff); }
  function staffById(id) {
    var all = allStaff();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return CORE_STAFF[0];
  }
  function staffLabel(bot) { return bot.name + ' ' + (bot.short || bot.rank || ''); }

  /* 받침에 맞춰 '이/가' 같은 조사를 붙입니다 */
  function withJosa(word, pair) {
    var p = String(pair || '이/가').split('/');
    var str = String(word || '');
    var code = str.charCodeAt(str.length - 1);
    var hasFinal = (code - 0xAC00) % 28 !== 0;
    return str + (hasFinal ? p[0] : p[1]);
  }

  function renderAvatar(bot) {
    return dollSVG(bot.look || (bot.gender === 'f' ? 'f1' : 'm1'));
  }

  /* ---------------- 헤더 시계 ---------------- */
  function tickClock() {
    var now = new Date();
    var t = $('#clockTime'), d = $('#clockDate');
    if (t) t.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());
    if (d) d.textContent = (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + WEEK[now.getDay()] + '요일';

    var sc = resolveScene();
    if (state.mode === 'live' && state.lastPhase && state.lastPhase !== sc.phase) {
      state.lastPhase = sc.phase;
      applyScene();
      maybePhaseLine(sc.phase, false);
      return;
    }
    state.lastPhase = sc.phase;
    if (state.mode === 'live') applyScene();
  }

  /* ---------------- 안건 계산 ---------------- */
  function agendaStats() {
    var todo = state.agendas.filter(function (a) { return !a.done; });
    var done = state.agendas.filter(function (a) { return a.done; });
    var sorted = todo.slice().sort(function (x, y) {
      var dx = daysLeft(x.due), dy = daysLeft(y.due);
      if (dx === null && dy === null) return 0;
      if (dx === null) return 1;
      if (dy === null) return -1;
      return dx - dy;
    });
    var urgent = sorted.filter(function (a) { var d = daysLeft(a.due); return d !== null && d <= 7; });
    return {
      total: state.agendas.length,
      pending: todo.length,
      done: done.length,
      sorted: sorted,
      urgent: urgent.length,
      next: sorted[0] || null,
      today: new Date()
    };
  }

  /* ---------------- 오피스 씬 적용 ---------------- */
  var lastSceneKey = '';

  function applyScene(force) {
    var sc = resolveScene();
    state.scene = sc;
    var stage = $('#stage'), card = $('#roomCard');
    if (!stage) return;

    stage.setAttribute('data-scene', sc.scene);
    stage.setAttribute('data-light', sc.light);
    stage.setAttribute('data-win', sc.win);
    if (card) card.setAttribute('data-light', sc.light);

    /* 신규 채용 팀원은 여분 책상으로, 자리가 차면 대기석으로 */
    ensureCustomSeats();
    var filled = seatedCustomIds().length > 0;
    stage.setAttribute('data-seat6', filled ? 'filled' : 'vacant');
    var vt = $('#vacantTag');
    if (vt) vt.hidden = filled;

    /* 무대 위 인형 채우기 */
    $$('.seat').forEach(function (seat) {
      var id = seat.getAttribute('data-bot');
      var bot = staffById(id);
      var av = $('.doll', seat);
      if (av && !av.getAttribute('data-fill')) {
        av.innerHTML = dollSVG(bot.look || (bot.gender === 'f' ? 'f1' : 'm1'));
        av.setAttribute('data-fill', '1');
      }
      seat.style.setProperty('--seat-color', bot.color);
    });

    var key = sc.phase + '|' + sc.scene;
    if (force || key !== lastSceneKey) {
      lastSceneKey = key;
      lifeScene(sc);
    }
    updateSeatLabels();

    var note = $('#sceneNote');
    if (note) {
      if (sc.scene === 'before') {
        note.hidden = false;
        note.textContent = '출근 전 · 08:50부터 출근 인사가 시작됩니다';
      } else { note.hidden = true; }
    }

    var cap = $('#roomCap');
    if (cap) cap.textContent = sc.note;

    var staff = $('#staffLine');
    if (staff) {
      if (sc.scene === 'before') staff.textContent = '출근 전';
      else if (sc.scene === 'off') staff.textContent = '퇴근 완료';
      else if (sc.scene === 'lunch') staff.textContent = '점심시간';
      else if (sc.scene === 'meeting') staff.textContent = '전체 회의';
      else if (sc.scene === 'commute') staff.textContent = '출근 인사';
      else staff.textContent = sc.label;
    }

    $$('.mode-chip').forEach(function (chip) {
      var on = state.mode === 'live' ? chip.getAttribute('data-mode') === 'live' : chip.getAttribute('data-mode') === state.mode;
      chip.classList.toggle('on', on);
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    if ($('#tab-bots') && $('#tab-bots').classList.contains('active')) renderStaff();
  }

  /* 이름표·상태 갱신 (이동할 때마다) */
  function updateSeatLabels() {
    $$('.seat').forEach(function (seat) {
      var id = seat.getAttribute('data-bot');
      var st = statusOf(id);
      seat.setAttribute('data-status', st);
      seat.setAttribute('aria-label', staffLabel(staffById(id)) + ' · ' + (STATUS_TEXT[st] || '') + ' — 눌러서 한마디');
    });
    syncLabels();
    if ($('#tab-bots') && $('#tab-bots').classList.contains('active')) renderStaff();
  }

  /* 인형 발밑 이름표 — 가구에 가리지 않도록 무대 위 별도 레이어 */
  function syncLabels() {
    var layer = $('#labelLayer');
    if (!layer) return;
    var boxes = [];
    $$('.seat').forEach(function (seat) {
      var id = seat.getAttribute('data-bot');
      var el = layer.querySelector('[data-for="' + id + '"]');
      if (!el) {
        el = document.createElement('span');
        el.className = 'olabel';
        el.setAttribute('data-for', id);
        layer.appendChild(el);
      }
      var st = statusOf(id);
      el.textContent = staffLabel(staffById(id));
      el.style.left = seat.style.left;
      var ly = parseFloat(seat.getAttribute('data-ly'));
      if (isNaN(ly)) ly = parseFloat(seat.style.top) * VB.h / 100;
      el.className = 'olabel' + (seat.classList.contains('away') ? ' away' : '') +
        (state.scene && state.scene.scene === 'off' && id === 'nico' ? ' duty' : '');
      el.setAttribute('data-status', st);
      boxes.push({ el: el, x: parseFloat(seat.style.left) * VB.w / 100, y: ly, taken: false });
    });
    /* 가까이 붙은 이름표는 한 줄씩 내려 겹치지 않게 (한 번 훑고 끝) */
    boxes.sort(function (a, b) { return a.y - b.y; });
    for (var i = 0; i < boxes.length; i++) {
      for (var j = 0; j < i; j++) {
        if (Math.abs(boxes[i].x - boxes[j].x) < 30 && boxes[i].y < boxes[j].y + 9) {
          boxes[i].y = boxes[j].y + 10.5;
        }
      }
      if (boxes[i].y > VB.h - 9) boxes[i].y = VB.h - 9;
    }
    var stageW = ($('#stage') || {}).clientWidth || 360;
    boxes.forEach(function (b) {
      b.el.style.top = b.y / VB.h * 100 + '%';
      /* 무대 밖으로 넘치지 않게 가로 보정 */
      var w = (b.el.offsetWidth || 40) / stageW * VB.w;
      var half = w / 2 + 2;
      var shift = 0;
      if (b.x < half) shift = half - b.x;
      else if (b.x > VB.w - half) shift = VB.w - half - b.x;
      b.el.style.transform = 'translate(' + (-50) + '%, 3px) translateX(' + Math.round(shift) + 'px)';
    });
  }

  function setMode(mode, opts) {
    opts = opts || {};
    hideBubble();
    state.mode = mode === 'live' ? 'live' : (MANUAL[mode] ? mode : 'live');
    state.autoMeeting = !!opts.auto && mode === 'meeting';
    applyScene();
    if (!opts.silent) {
      var sc = state.scene;
      toast(sc.live ? '실시간 장면으로 돌아왔습니다' : '시간대 체험 · ' + sc.label);
      if (mode !== 'live') maybePhaseLine(sc.phase, true);
    }
    if (state.autoMeeting) {
      clearTimeout(meetingTimer);
      meetingTimer = setTimeout(function () {
        if (state.mode === 'meeting' && state.autoMeeting) { state.autoMeeting = false; setMode('live', { silent: true }); }
      }, 30000);
    }
  }
  var meetingTimer = null;

  /* ---------------- 직원 한마디 ---------------- */
  function shortTitle(t) { return t.length > 12 ? t.slice(0, 11) + '…' : t; }

  var POSE_LINE = {
    coffee: ['아이스 아메리카노 한 잔 내리는 중이에요 ☕', '커피 한 잔 하고 금방 돌아올게요 ☕', '따뜻한 차 한 모금 마시는 중이에요 🍵', '탕비실에서 잠깐 숨 고르는 중입니다 ☕'],
    chat: ['탕비실에서 잠깐 수다 떠는 중이에요 💬', '커피 마시면서 이야기 중이에요 ☕', '쉬는 시간에 수다 한 판! ✨', '옆자리 얘기 듣다가 왔어요 💬'],
    meet: ['회의 자료 넘겨 보는 중입니다.', '다음 안건 순서 맞추고 있어요.', '여기 표시해 둔 부분 다시 볼게요.', '회의 의견 정리해서 올릴게요.'],
    walk: ['잠깐 탕비실 다녀올게요!', '자료 가지러 갔다 올게요.', '이쪽으로 이동 중이에요 ~', '금방 자리로 돌아갑니다!'],
    idle: ['잠깐 쉬는 중이에요.', '정리하고 있는 중입니다.', '부르시면 바로 갈게요!']
  };

  /* 실제 작업 문구를 쓸 수 있는 순간인지 판단해 {text, live} 로 돌려줍니다. */
  function staffLineInfo(id) {
    var sc = state.scene;
    var phase = sc ? sc.phase : 'am';
    var seat = seatEl(id);
    var pose = seat ? (seat.getAttribute('data-pose') || 'typing') : 'typing';
    if (phase !== 'off' && (pose === 'typing' || !POSE_LINE[pose])) {
      var liveText = liveStaff(id);
      if (liveText) return { text: liveText, live: true };
    }
    return { text: staffLine(id), live: false };
  }

  function staffLine(id) {
    var s = agendaStats();
    var sc = state.scene;
    var phase = sc ? sc.phase : 'am';
    var seat = seatEl(id);
    var pose = seat ? (seat.getAttribute('data-pose') || 'typing') : 'typing';

    if (phase === 'off' && id === 'nico') return '야간 당직 중입니다. 급한 일이 생기면 바로 부르세요.';
    if (pose !== 'typing' && POSE_LINE[pose]) return pick(POSE_LINE[pose]);

    /* 실제 작업 현황이 있으면 그 문구를 그대로 보여줍니다 */
    var liveText = liveStaff(id);
    if (liveText) return liveText;

    if (id === 'nico') {
      if (phase === 'lunch') return '점심 드시고 오세요, 사장님. 커피는 제가 내렸습니다.';
      if (phase === 'commute') return '좋은 아침입니다! 다섯 명 모두 출근 준비됐습니다.';
      if (!s.next) return '안건이 모두 정리됐습니다. 새 안건을 올려 주세요.';
      return '마감 임박 ' + s.urgent + '건, "' + shortTitle(s.next.title) + '"부터 볼까요?';
    }
    if (id === 'tax') {
      if (phase === 'lunch') return '잠깐 커피 한 잔 하고 오겠습니다.';
      if (phase === 'off') return '세무 쪽 확인 건은 내일 오전에 마무리하겠습니다.';
      return '세무 자료 정리하고 있어요! 매출 정리 11/30, 연말 정산 서류 12/31 마감입니다.';
    }
    if (id === 'life') {
      if (phase === 'lunch') return '탕비실에 간식 채워 뒀어요. 드세요!';
      if (phase === 'off') return '내일 아침 모닝콜 7시로 잡아 뒀습니다.';
      return '장비 주문은 아직 전이고, 모닝콜은 그대로 유지 중입니다.';
    }
    if (id === 'create') {
      if (phase === 'lunch') return '점심시간에 연말 카드뉴스 시안 좀 볼까요?';
      if (phase === 'off') return '오늘 시안 정리해 두고 퇴근합니다.';
      return '연말 체크리스트 카드뉴스 시안, 뽑아 둘까요?';
    }
    if (id === 'yu') {
      if (phase === 'lunch') return '자료 정리하다가 커피 한 잔 하고 올게요 ☕';
      if (phase === 'off') return '오늘 모은 자료는 정리해서 내일 오전에 올리겠습니다.';
      if (phase === 'commute') return '출근했습니다! 오늘 문의는 제가 먼저 확인할게요.';
      return '고객 문의 답변 초안과 자료 조사 목록 정리하고 있어요.';
    }
    var b = staffById(id);
    return b.team + ' 업무 보고 있습니다. 부르시면 바로 갈게요!';
  }

  /* ---------------- 말풍선 ---------------- */
  var bubbleId = null, bubbleTimer = null;

  function hideBubble() {
    bubbleId = null;
    clearTimeout(bubbleTimer);
    var b = $('#bubble');
    if (b) b.classList.remove('show', 'below');
  }

  function tapSeat(seat) {
    var id = seat.getAttribute('data-bot');
    var b = $('#bubble');
    var stage = $('#stage');
    if (!b || !stage) return;

    if (bubbleId === id && b.classList.contains('show')) { hideBubble(); return; }
    clearTimeout(bubbleTimer);
    bubbleId = id;

    var bot = staffById(id);
    var info = staffLineInfo(id);
    $('.bubble-who', b).textContent = staffLabel(bot) + ' · ' + bot.team + (info.live ? ' · 실시간' : '');
    $('.bubble-text', b).textContent = info.text;

    var seatBox = seat.getBoundingClientRect();
    var st = stage.getBoundingClientRect();
    var cx = seatBox.left + seatBox.width / 2 - st.left;

    b.style.top = (seatBox.top - st.top - 4) + 'px';
    b.style.left = cx + 'px';
    b.style.transform = 'translate(-50%, -100%)';
    b.classList.remove('below');
    b.classList.add('show');

    requestAnimationFrame(function () {
      var bw = b.offsetWidth || 150;
      var half = bw / 2 + 6;
      var shift = 0;
      if (cx < half) shift = half - cx;
      else if (cx > st.width - half) shift = st.width - half - cx;
      var tr = 'translate(calc(-50% + ' + Math.round(shift) + 'px), -100%)';
      var bh = b.offsetHeight || 60;
      if (seatBox.top - st.top - bh - 6 < 2) {
        b.classList.add('below');
        b.style.top = (seatBox.bottom - st.top + 2) + 'px';
        tr = 'translate(calc(-50% + ' + Math.round(shift) + 'px), 0)';
      }
      b.style.transform = tr;
    });

    bubbleTimer = setTimeout(hideBubble, 6000);
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
  }

  /* ---------------- 대화 렌더 ---------------- */
  function msgHTML(m) {
    if (m.who === 'sys') {
      return '<div class="msg sys"><div class="m-text">' + esc(m.text) + '</div></div>';
    }
    if (m.who === 'me') {
      return '<div class="msg me"><div class="m-body"><div class="m-text">' + esc(m.text) + '</div></div></div>';
    }
    var bot = staffById(m.who);
    return '<div class="msg" style="--m-color:' + bot.color + '">' +
      '<div class="m-avatar">' + renderAvatar(bot) + '</div>' +
      '<div class="m-body"><div class="m-meta">' + esc(staffLabel(bot)) + '<span>' + esc(bot.team) + ' · ' + esc(m.time || '') + '</span></div>' +
      '<div class="m-text">' + esc(m.text) + '</div></div></div>';
  }

  function renderChat() {
    var box = $('#msgs');
    if (!box) return;
    box.innerHTML = state.chat.map(function (m) { return msgHTML(m); }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function addMsg(m) {
    m.time = m.time || timeNow();
    state.chat.push(m);
    saveChat();
    var box = $('#msgs');
    if (box) {
      box.insertAdjacentHTML('beforeend', msgHTML(m));
      box.scrollTop = box.scrollHeight;
    }
  }

  var typingEl = null;
  function showTyping(botId) {
    var box = $('#msgs');
    if (!box) return;
    hideTyping();
    var bot = staffById(botId);
    typingEl = document.createElement('div');
    typingEl.className = 'msg';
    typingEl.style.setProperty('--m-color', bot.color);
    typingEl.innerHTML = '<div class="m-avatar">' + renderAvatar(bot) + '</div>' +
      '<div class="m-body"><div class="m-meta">' + esc(staffLabel(bot)) + '<span>입력 중…</span></div>' +
      '<div class="typing"><i></i><i></i><i></i></div></div>';
    box.appendChild(typingEl);
    box.scrollTop = box.scrollHeight;
  }
  function hideTyping() {
    if (typingEl && typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
    typingEl = null;
  }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------------- 스케줄 대화 ---------------- */
  var SCHED = {
    commute: { sys: '08:55 · 출근 시간 — 사무실 문 열림', who: 'nico', text: '좋은 아침입니다, 사장님! 김민재 과장, 이하윤 대리, 박서준 사원, 최유진 사원 모두 출근했습니다.' },
    am:      { sys: '09:10 · 오전 업무 시작', who: 'tax', text: '오전 업무 시작했습니다. 마감이 가까운 건부터 확인할게요.' },
    lunch:   { sys: '12:00 · 점심시간 — 탕비실로', who: 'life', text: '점심시간입니다. 탕비실에 커피 내렸으니 잠깐 쉬다 오세요.' },
    pm:      { sys: '13:00 · 오후 업무 시작', who: 'create', text: '오후 업무 시작합니다. 콘텐츠 쪽은 제가 먼저 정리해 둘게요.' },
    off:     { sys: '18:00 · 퇴근 시간', who: 'nico', text: '오늘 업무 마쳤습니다. 모두 퇴근 완료했고, 야간에는 제가 당직으로 대기합니다.' }
  };

  function maybePhaseLine(phase, experience) {
    var line = SCHED[phase];
    if (!line) return;
    if (state.mode !== 'live' && !experience) return;
    var dup = state.chat.some(function (m) { return m.text === line.text; });
    if (dup) return;
    addMsg({ who: 'sys', text: (experience ? '체험 장면 · ' : '') + line.sys });
    addMsg({ who: line.who, text: line.text });
  }

  /* ---------------- 대화 엔진 (시뮬레이션) ---------------- */
  function ctx() {
    var s = agendaStats();
    return {
      pending: s.pending,
      done: s.done,
      total: s.total,
      urgent: s.urgent,
      next: s.next,
      nextTitle: s.next ? s.next.title : ''
    };
  }

  var REPLY = {
    nico: [
      function (c) { return '네, 확인했습니다.\n지금 안건은 ' + c.pending + '건 남았고, 그중 마감이 일주일 안인 건 ' + c.urgent + '건입니다. 담당자부터 차례로 정리하겠습니다.'; },
      function (c) { return c.next ? '먼저 "' + c.next.title + '"부터 보겠습니다. 기한이 ' + dLabel(c.next.due) + '이라 이번 주에 결론을 내는 게 안전합니다.' : '안건이 모두 끝났습니다. 다음 회의 안건을 올려 주세요.'; },
      function (c) { return '정리해서 보고드리겠습니다.\n' + (c.urgent ? '급한 ' + c.urgent + '건은 오늘 안에 처리 순서를 잡고' : '남은 건은 기한에 맞춰') + ', 결과는 한 줄 요약으로 다시 올리겠습니다.'; },
      function () { return '네, 받았습니다. 김민재 과장님께 먼저 넘기고, 제가 마지막에 결론만 정리해 드리겠습니다.'; },
      function () { return '회의 순서는 김민재 과장 → 이하윤 대리 → 박서준 사원 → 최유진 사원입니다. 결정이 필요한 것만 표시해 두겠습니다.'; }
    ],
    tax: [
      function () { return '세무·지원 쪽에서 급한 건 두 가지입니다.\n이번 달 매출 정리는 11월 30일까지, 연말 정산 서류는 12월 31일까지 준비하면 됩니다. 신고 내역과 지출 증빙을 함께 모아 두는 게 좋습니다.'; },
      function () { return '사업자 기준으로 보면, 올해 신고 매출 내역이 확인되면 지원사업 대상 여부가 갈립니다. 신고 내역부터 확인하는 게 순서입니다.'; },
      function () { return '연말 기한을 정리했습니다.\n매출·지출 정리 11/30 → 연말 정산 서류 12/31 → 내년 계획 초안 12/31. 세 건 모두 온라인으로 시작할 수 있습니다.'; },
      function () { return '세무 신고 자체는 지금 급한 건 없습니다. 다만 12월 결제 건은 사업자 명의로 모아두시면 다음 신고가 편합니다. 제가 월말에 정리해 올리겠습니다.'; },
      function () { return '이 건은 제가 홈택스에서 확인해 보겠습니다. 조회 결과와 함께 신청 링크까지 정리해 드리겠습니다.'; }
    ],
    life: [
      function () { return '장비 주문 건은 아직 결정 전입니다.\n모델별 재고가 들쭉날쭉해서 대체 모델 비교표를 만들어 뒀습니다. 화질·설치 난이도·가격 세 줄로 정리해 드릴까요?'; },
      function () { return '일정 쪽은 모닝콜 시간 그대로 유지하고 있습니다. 내일 아침에도 같은 시간에 걸어드릴까요?'; },
      function () { return '구매·배송은 제가 추적합니다. 결제만 확인되면 도착 예정 시간과 함께 알려드리고, 설치 예약도 잡아드릴 수 있습니다.'; },
      function () { return '생활 쪽 남은 일은 두 개입니다. 장비 주문 결정, 그리고 연말 정산 서류 확인입니다. 진행 상황은 제가 조회해 볼게요.'; },
      function () { return '이 건은 제가 오늘 안에 확인해서 정리해 두겠습니다. 결정만 해 주시면 나머지는 제가 진행합니다.'; }
    ],
    yu: [
      function () { return '오늘 확인할 자료는 제가 먼저 모아 뒀습니다.\n고객 문의는 3건 접수됐고, 두 건은 바로 답변 가능한 내용이라 초안을 만들어 두겠습니다.'; },
      function () { return '자료조사 쪽은 공공기관 안내문과 신청 서식을 출처별로 정리했습니다. 필요한 부분만 발췌해서 한 장으로 올려 드릴까요?'; },
      function () { return '고객응대는 응답 문구를 세 가지 톤(정중·간단·안내형)으로 준비해 두었습니다. 상황에 맞춰 골라 쓰시면 됩니다.'; },
      function (c) { return c.next ? '"' + c.next.title + '" 관련 안내문과 신청 조건을 확인해 두었습니다. 기한은 ' + dLabel(c.next.due) + '이고, 필요한 서류는 네 가지입니다.' : '지금은 대기 중인 문의가 없습니다. 새 문의가 들어오면 바로 정리해 올리겠습니다.'; },
      function () { return '네, 제가 원문과 요약본을 같이 준비하겠습니다. 확인이 필요한 부분은 형광 표시해 둘게요.'; }
    ],
    create: [
      function () { return '콘텐츠로는 "연말 정산 체크리스트" 카드뉴스가 지금 시점에 잘 맞습니다.\n8컷으로 짜면 정산·일정·지원 세 줄이 자연스럽게 들어갑니다. 시안 두 개 뽑아볼까요?'; },
      function () { return '기존 캐릭터로 이어가면 좋겠습니다. "연말 정산 챙기는 사장님" 4컷이면 충분하고, 톤은 지금까지처럼 따뜻하게 가겠습니다.'; },
      function () { return '이미지 작업은 오늘 바로 가능합니다. 원하시는 분위기를 한 단어로 주시면 3장 뽑아서 비교해 드리겠습니다.'; },
      function () { return '지난 시리즈 이후로 새 시리즈 감이 없었는데, 이번 안건 묶음을 소재로 쓰면 자연스럽습니다. 기획안 한 장으로 정리해 둘게요.'; },
      function () { return '문구는 짧고 담백하게 다듬겠습니다. 제목 후보 3개 먼저 올려 드릴게요.'; }
    ]
  };

  var KEYWORDS = {
    tax: ['세무', '세금', '부가세', '종소세', '종합소득세', '홈택스', '신고', '납부', '지원', '지원금', '지원사업', '바우처', '소상공인', '교육', '건강검진', '검진', '복지', '에너지', '사업자', '매출', '김민재', '민재'],
    life: ['일정', '모닝콜', '알람', '배송', '주문', '쿠팡', '카메라', '후방', '구매', '택배', '예약', '병원', '날씨', '장보기', '생활', '가격', '설치', '결제', '이하윤', '하윤'],
    create: ['웹툰', '이미지', '그림', '콘텐츠', '디자인', '기획', '캐릭터', '영상', '썸네일', '카드뉴스', '카피', '문구', '창작', '애니', '시안', '박서준', '서준'],
    yu: ['자료', '조사', '자료조사', '고객', '응대', '문의', '홍보', '안내문', '민원', '상담', '최유진', '유진'],
    nico: ['회의', '전체', '모두', '안건', '할일', '할 일', '요약', '브리핑', '정리', '계획', '뭐부터', '순서', '오피스', '니코']
  };

  function route(text, forced) {
    if (forced === 'all' || forced === 'brief') return CORE_IDS.slice();
    if (forced) return [forced];
    var t = String(text || '');
    if (/전체|모두|다\s*같이|회의\s*(시작|소집)|다 같이/.test(t)) return CORE_IDS.slice();

    var custom = null;
    state.customStaff.forEach(function (b) { if (t.indexOf(b.name) >= 0) custom = b.id; });
    if (custom) return ['nico', custom];

    var scores = {};
    Object.keys(KEYWORDS).forEach(function (id) {
      scores[id] = KEYWORDS[id].reduce(function (n, k) { return n + (t.indexOf(k) >= 0 ? 1 : 0); }, 0);
    });
    var best = 'nico', bestScore = 0;
    Object.keys(scores).forEach(function (id) {
      if (id === 'nico') return;
      if (scores[id] > bestScore) { best = id; bestScore = scores[id]; }
    });
    if (bestScore === 0) return ['nico'];
    var targets = [best];
    Object.keys(scores).forEach(function (id) {
      if (id !== best && id !== 'nico' && scores[id] > 0 && scores[id] === bestScore) targets.push(id);
    });
    if (targets.length === 1 && scores.nico > 0 && best !== 'nico') targets.push('nico');
    if (targets.length === 1 && best !== 'nico' && /결정|어떻게|어떡|추천|괜찮/.test(t)) targets.push('nico');
    return targets.slice(0, 2);
  }

  function simulatedReply(botId, text) {
    var c = ctx();
    if (String(botId).indexOf('custom:') === 0) {
      var b = staffById(botId);
      return '[' + staffLabel(b) + '] 말씀하신 내용 확인했습니다. ' + b.team + ' 범위에서 정리해서 니코 실장님께 보고드리겠습니다.';
    }
    var list = REPLY[botId] || REPLY.nico;
    var seed = (String(text).length + Math.floor(Math.random() * 3)) % list.length;
    return list[seed](c);
  }

  /* ---------------- AI 연결 ---------------- */
  function aiEnabled() { return state.ai.provider !== 'off' && !!state.ai.key; }

  function systemPrompt() {
    var c = ctx();
    var agendas = state.agendas.map(function (a) {
      return '- [' + (a.done ? '완료' : '진행') + '] ' + a.title + (a.due ? ' (마감 ' + a.due + ')' : '') + ' · 담당 ' + (RANK_BY_TAG[a.tag] || '니코 실장');
    }).join('\n');
    var sc = state.scene || resolveScene();
    return [
      '너는 "나의 AI 오피스(AI 비서실)"의 회의실에 있는 AI 직원 팀이다.',
      '팀 구성: nico(니코 실장·비서실장/총괄), tax(김민재 과장·세무지원팀), life(이하윤 대리·운영생활팀), create(박서준 사원·크리에이티브팀), yu(최유진 사원·자료조사고객응대팀).',
      '지금 사무실 상황: ' + sc.label + '.',
      '규칙:',
      '1. 한국어 존댓말. 각 직원은 자기 담당 영역만 말하고 2~3문장으로 짧게.',
      '2. 회의실 대화이므로 앞사람 말을 자연스럽게 이어받고, 서로 이름과 직급을 부르며 협업한다.',
      '3. 확인되지 않은 사실을 단정하지 않는다. 모르면 "확인해 보겠습니다"라고 말한다.',
      '4. 사용자가 전체 회의를 요청하면 nico가 시작하고 tax, life, create, yu가 각자 한마디씩 한다.',
      '5. 출력은 JSON 배열만. 다른 텍스트 금지. 형식: [{"bot":"nico","text":"..."}] (1~4개)',
      '',
      '현재 안건 (' + c.pending + '건 진행, ' + c.done + '건 완료):',
      agendas || '(없음)'
    ].join('\n');
  }

  function extractJson(s) {
    var t = String(s || '').trim();
    t = t.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    var a = t.indexOf('['), b = t.lastIndexOf(']');
    if (a >= 0 && b > a) t = t.slice(a, b + 1);
    return JSON.parse(t);
  }

  async function callAI(userText) {
    var cfg = state.ai;
    var history = state.chat.slice(-8).filter(function (m) { return m.who !== 'sys'; }).map(function (m) {
      return (m.who === 'me' ? '사용자: ' : (staffLabel(staffById(m.who)) + ': ')) + m.text;
    }).join('\n');

    if (cfg.provider === 'openai') {
      var model = cfg.model || 'gpt-4o-mini';
      var res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key },
        body: JSON.stringify({
          model: model,
          temperature: 0.8,
          messages: [
            { role: 'system', content: systemPrompt() },
            { role: 'user', content: '지난 대화:\n' + (history || '(없음)') + '\n\n새 지시: ' + userText }
          ]
        })
      });
      if (!res.ok) throw new Error('OpenAI ' + res.status + ' — ' + (await res.text()).slice(0, 160));
      var j = await res.json();
      return j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '';
    }

    var gmodel = cfg.model || 'gemini-2.0-flash';
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(gmodel) +
      ':generateContent?key=' + encodeURIComponent(cfg.key);
    var r2 = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt() }] },
        contents: [{ role: 'user', parts: [{ text: '지난 대화:\n' + (history || '(없음)') + '\n\n새 지시: ' + userText }] }],
        generationConfig: { temperature: 0.8 }
      })
    });
    if (!r2.ok) throw new Error('Gemini ' + r2.status + ' — ' + (await r2.text()).slice(0, 160));
    var j2 = await r2.json();
    var cand = j2.candidates && j2.candidates[0];
    return cand && cand.content && cand.content.parts ? cand.content.parts.map(function (p) { return p.text || ''; }).join('') : '';
  }

  /* ---------------- 응답 시퀀스 ---------------- */
  var runId = 0;

  async function respond(userText, forcedTarget) {
    var my = ++runId;
    hideTyping();
    var targets = route(userText, forcedTarget);

    /* 전체 회의면 오피스가 회의실로 모임 */
    if (targets.length === CORE_IDS.length && state.mode !== 'meeting') {
      setMode('meeting', { auto: true, silent: true });
    }

    if (aiEnabled()) {
      showTyping(targets[0]);
      try {
        var raw = await callAI(userText);
        if (my !== runId) return;
        hideTyping();
        var arr = extractJson(raw);
        if (!Array.isArray(arr) || !arr.length) throw new Error('응답 형식을 읽지 못했습니다.');
        for (var i = 0; i < arr.length; i++) {
          if (my !== runId) return;
          var it = arr[i];
          var id = it && it.bot ? String(it.bot) : 'nico';
          if (!it || !it.text) continue;
          if (i > 0) { showTyping(id); await sleep(500); if (my !== runId) return; hideTyping(); }
          addMsg({ who: id, text: String(it.text) });
          markSpeaking(id);
          await sleep(420);
        }
        return;
      } catch (err) {
        if (my !== runId) return;
        hideTyping();
        addMsg({ who: 'sys', text: 'AI 연결에 실패해 시뮬레이션으로 대신 답했습니다. (' + String(err.message || err).slice(0, 90) + ')' });
        targets = route(userText, forcedTarget);
      }
    }

    for (var k = 0; k < targets.length; k++) {
      if (my !== runId) return;
      var bid = targets[k];
      showTyping(bid);
      await sleep(560 + Math.random() * 480);
      if (my !== runId) return;
      hideTyping();
      addMsg({ who: bid, text: simulatedReply(bid, userText) });
      markSpeaking(bid);
      await sleep(260);
    }
  }

  function markSpeaking(id) {
    var seat = document.querySelector('.seat[data-bot="' + id + '"]');
    if (!seat) return;
    seat.classList.add('speaking');
    setTimeout(function () { seat.classList.remove('speaking'); }, 700);
  }

  /* ---------------- 메시지 전송 ---------------- */
  function send(text, forced) {
    var t = String(text || '').trim();
    if (!t) return;
    addMsg({ who: 'me', text: t });
    if (navigator.vibrate) { try { navigator.vibrate(9); } catch (e) {} }
    respond(t, forced);
  }

  function quickTarget(chip) {
    var map = { 'all': 'all', 'tax': 'tax', 'life': 'life', 'create': 'create', 'yu': 'yu', 'brief': 'brief' };
    return map[chip.getAttribute('data-target')] || null;
  }

  /* ---------------- 안건 렌더 ---------------- */
  function tagName(tag) { return RANK_BY_TAG[tag] || RANK_BY_TAG.all; }

  function renderAgendas() {
    var box = $('#agendaList');
    if (!box) return;
    var list = state.agendas.slice();
    if (state.filter === 'todo') list = list.filter(function (a) { return !a.done; });
    if (state.filter === 'done') list = list.filter(function (a) { return a.done; });
    list.sort(function (x, y) {
      if (x.done !== y.done) return x.done ? 1 : -1;
      var dx = daysLeft(x.due), dy = daysLeft(y.due);
      if (dx === null && dy === null) return 0;
      if (dx === null) return 1;
      if (dy === null) return -1;
      return dx - dy;
    });

    if (!list.length) {
      box.innerHTML = '<div class="empty">' + (state.filter === 'done' ? '완료한 안건이 없습니다.' : '안건이 없습니다. 아래에서 추가해 보세요.') + '</div>';
    } else {
      box.innerHTML = list.map(function (a) {
        var dl = dLabel(a.due);
        return '<div class="agenda' + (a.done ? ' done' : '') + '" data-id="' + a.id + '">' +
          '<button class="check" data-act="toggle" aria-label="' + (a.done ? '완료 취소' : '완료 표시') + '"><svg><use href="#i-check"/></svg></button>' +
          '<div class="a-body"><div class="a-title">' + esc(a.title) + '</div>' +
          '<div class="a-meta"><span class="tag ' + a.tag + '">' + tagName(a.tag) + '</span>' +
          (a.due ? '<span class="d-day ' + dClass(a.due) + '">' + dl + ' · ' + prettyDate(a.due) + '</span>' : '<span class="d-day">기한 없음</span>') +
          '</div></div>' +
          '<div class="a-actions">' +
          '<button class="icon-btn" data-act="raise" aria-label="회의에 올리기" title="회의에 올리기"><svg><use href="#i-up"/></svg></button>' +
          '<button class="icon-btn" data-act="del" aria-label="삭제" title="삭제"><svg><use href="#i-trash"/></svg></button>' +
          '</div></div>';
      }).join('');
    }

    var s = agendaStats();
    var pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
    $('#agendaCount').textContent = s.done + ' / ' + s.total;
    $('#progressText').textContent = pct + '%';
    $('#progressBar').style.width = pct + '%';
    var badge = $('#agendaBadge');
    if (badge) {
      if (s.pending > 0) { badge.textContent = s.pending; badge.classList.add('show'); }
      else { badge.classList.remove('show'); }
    }
    var sum = $('#dataSummary');
    if (sum) sum.textContent = '안건 ' + s.total + '건(진행 ' + s.pending + ') · 팀원 ' + allStaff().length + '명';
  }

  /* ---------------- 팀원 렌더 ---------------- */
  function renderStaff() {
    var box = $('#botList');
    if (!box) return;
    var sc = state.scene || resolveScene();

    function statusPill(id) {
      var st = statusFor(id, sc.scene);
      var cls = st === 'lunch' ? 'lunch' : (st === 'off' ? 'off' : 'work');
      var label = st === 'off' ? '퇴근 완료' : (st === 'lunch' ? '휴식 중' : (st === 'focus' ? '회의 중' : sc.label));
      return '<span class="bot-status ' + cls + '">' + label + '</span>';
    }

    function dutyCount(tag) {
      var n = state.agendas.filter(function (a) { return !a.done && a.tag === tag; }).length;
      var d = liveReady();
      if (d && d.agendas) {
        n += d.agendas.filter(function (a) { return a.tag === tag && a.status !== 'done'; }).length;
      }
      return n;
    }

    var html = CORE_STAFF.map(function (b) {
      var tag = b.id === 'nico' ? 'all' : (b.id === 'create' ? 'cre' : b.id);
      var n = b.id === 'nico'
        ? state.agendas.filter(function (a) { return !a.done; }).length
        : dutyCount(tag);
      return '<div class="card bot-card" data-botcard="' + b.id + '">' +
        '<div class="bot-top">' +
        '<div class="bot-avatar" style="--c:' + b.color + '">' + renderAvatar(b) + '</div>' +
        '<div class="bot-id"><b>' + esc(b.name) + '<span class="rank">' + esc(b.rank) + '</span></b><span>' + esc(b.team) + '</span></div>' +
        statusPill(b.id) +
        '</div>' +
        '<div class="bot-duty">' + b.duty.map(function (d) { return '<span class="tag">' + esc(d) + '</span>'; }).join('') + '</div>' +
        (liveStaff(b.id) ? '<div class="bot-live"><span class="live-tag">실시간</span><span>' + esc(liveStaff(b.id)) + '</span></div>' : '') +
        '<div class="bot-meta"><svg><use href="#i-clock"/></svg>근무 09:00~18:00 · 담당 안건 ' + n + '건</div>' +
        '<div class="bot-foot">' +
        '<button class="btn sm" data-call="' + b.id + '">오피스에서 부르기</button>' +
        '<span class="hint">' + esc(b.speech) + '</span>' +
        '</div></div>';
    }).join('');

    html += state.customStaff.map(function (b, ci) {
      var seatedHere = ci < EXTRA_DESKS.length;
      return '<div class="card bot-card" data-botcard="' + b.id + '">' +
        '<div class="bot-top">' +
        '<div class="bot-avatar" style="--c:' + b.color + '">' + renderAvatar(b) + '</div>' +
        '<div class="bot-id"><b>' + esc(b.name) + '<span class="rank">' + esc(b.rank || '팀원') + '</span></b><span>' + esc(b.team || '신규 팀') + '</span></div>' +
        (seatedHere ? statusPill(b.id) : '<span class="bot-status">대기석</span>') +
        '</div>' +
        '<div class="bot-duty">' + (b.duty || []).map(function (d) { return '<span class="tag">' + esc(d) + '</span>'; }).join('') + '</div>' +
        '<div class="bot-foot">' +
        '<button class="btn sm" data-call="' + b.id + '">오피스에서 부르기</button>' +
        '<button class="btn sm danger" data-remove="' + b.id + '">내보내기</button>' +
        '</div></div>';
    }).join('');

    box.innerHTML = html;
    var cnt = $('#botCount');
    if (cnt) cnt.textContent = allStaff().length + '명';
  }

  function renderStandby() {
    var row = $('#standbyRow');
    if (!row) return;
    var list = standbyCustom();
    if (!list.length) { row.hidden = true; row.innerHTML = ''; return; }
    row.hidden = false;
    row.innerHTML = '<span class="sb-label">대기석</span>' + list.map(function (b) {
      return '<span class="standby-chip"><i class="sb-doll">' + renderAvatar(b) + '</i><b>' + esc(b.name) +
        '</b><span class="sb-rank">' + esc(b.rank || '') + '</span></span>';
    }).join('');
  }

  /* ---------------- 설정 ---------------- */
  var MODELS = { openai: 'gpt-4o-mini', gemini: 'gemini-2.0-flash' };

  function renderSettings() {
    var p = $('#aiProvider'), k = $('#aiKey'), m = $('#aiModel');
    if (!p) return;
    p.value = state.ai.provider || 'off';
    k.value = state.ai.key || '';
    m.value = state.ai.model || '';
    m.placeholder = '모델명 (예: ' + (MODELS[state.ai.provider] || 'gpt-4o-mini') + ')';
    updateAIStatus('idle');
  }

  function updateAIStatus(kind, extra) {
    var s = $('#aiStatus');
    var badge = $('#modeBadge');
    if (!s) return;
    var live = aiEnabled();
    if (badge) {
      badge.textContent = live ? 'AI 연결' : '시뮬레이션';
      badge.classList.toggle('live', live);
    }
    if (kind === 'ok') { s.className = 'ai-status ok'; s.textContent = extra || '연결 확인 완료'; return; }
    if (kind === 'err') { s.className = 'ai-status err'; s.textContent = extra || '연결 실패'; return; }
    if (kind === 'saved') { s.className = 'ai-status ok'; s.textContent = extra; return; }
    s.className = 'ai-status';
    if (!live) s.textContent = '현재: 시뮬레이션 모드 (내장 응답)';
    else s.textContent = '현재: ' + (state.ai.provider === 'openai' ? 'OpenAI' : 'Gemini') + ' · ' + (state.ai.model || MODELS[state.ai.provider]) + ' 연결됨';
  }

  /* ---------------- 탭 ---------------- */
  function switchTab(name) {
    if (['meeting', 'agenda', 'bots', 'settings'].indexOf(name) < 0) return;
    $$('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.id === 'tab-' + name); });
    $$('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (location.hash !== '#' + name) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { location.hash = name; }
    }
    if (name === 'agenda') renderAgendas();
    if (name === 'bots') renderStaff();
    if (name === 'settings') renderSettings();
    if (name === 'meeting') { var box = $('#msgs'); if (box) box.scrollTop = box.scrollHeight; }
  }

  /* ---------------- 토스트 ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }

  /* ---------------- 초기 대화 ---------------- */
  function seedChatIfEmpty() {
    if (state.chat.length) return;
    var now = new Date();
    var s = agendaStats();
    var sc = resolveScene();
    state.chat = [];
    addMsg({ who: 'sys', text: (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + WEEK[now.getDay()] + '요일 · 오피스 입장 (직원 5명)' });
    if (sc.phase === 'before') {
      addMsg({ who: 'nico', text: '아직 출근 전입니다, 사장님. 08:50부터 직원들이 하나둘 들어옵니다. 위쪽 시간대 스위치로 출근 장면부터 미리 보실 수 있어요.' });
    } else if (sc.phase === 'off' || sc.phase === 'commute' || sc.phase === 'lunch') {
      var line = SCHED[sc.phase];
      addMsg({ who: 'sys', text: line.sys });
      addMsg({ who: line.who, text: line.text });
    } else {
      addMsg({ who: 'nico', text: '오늘 안건은 ' + s.pending + '건이고 마감 임박이 ' + s.urgent + '건입니다.' + (s.next ? ' 가장 급한 건 "' + s.next.title + '"(' + dLabel(s.next.due) + ')입니다.' : '') });
      addMsg({ who: 'nico', text: '아래 버튼으로 전체 회의를 열거나, 직원 이름을 불러 바로 지시하실 수 있습니다.' });
    }
    saveChat();
  }

  /* ---------------- 실시간 연동 (live-status.json) ----------------
     잠금이 풀린 뒤 lock.js 가 복호화해 둔 실제 업무 현황을 화면에 반영합니다.
     현황이 없는 동안에는 기존 시뮬레이션 화면이 그대로 동작합니다. */
  var LIVE_STATUS = { done: '완료', doing: '진행 중', waiting: '대기' };

  function liveApi() { return window.AIOfficeLive || null; }
  function liveReady() {
    var L = liveApi();
    return L && L.state === 'ready' && L.data ? L.data : null;
  }
  function liveStaff(id) {
    var d = liveReady();
    return d && d.staff && d.staff[id] ? String(d.staff[id]) : '';
  }
  function findStaff(id) {
    var all = allStaff();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function liveStamp() {
    var L = liveApi();
    if (!L || !L.updatedAt) return '';
    var d = new Date(L.updatedAt);
    if (isNaN(d.getTime())) return '';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' 기준';
  }

  function renderLiveStrip() {
    var strip = $('#liveStrip');
    if (!strip) return;
    var L = liveApi();
    var st = (L && L.state) || 'locked';
    strip.setAttribute('data-state', st);
    var txt = $('#liveStripText'), meta = $('#liveStripMeta'), btn = $('#liveRefresh');
    var tag = $('#liveSettingsTag');
    if (tag) tag.textContent = st === 'ready' ? '연동됨' : (st === 'loading' ? '불러오는 중' : (st === 'error' ? '오류' : '잠김'));
    if (!txt) return;
    if (st === 'ready') {
      txt.textContent = '실시간 연동됨';
      if (meta) meta.textContent = (L.message ? L.message : liveStamp());
      if (btn) { btn.hidden = false; btn.setAttribute('data-act', 'refresh'); btn.title = '실시간 현황 새로고침'; }
    } else if (st === 'loading') {
      txt.textContent = '실시간 현황 불러오는 중…';
      if (meta) meta.textContent = '';
      if (btn) btn.hidden = true;
    } else if (st === 'empty') {
      txt.textContent = '실시간 연동 대기';
      if (meta) meta.textContent = (L && L.message) || '아직 올린 현황이 없습니다';
      if (btn) { btn.hidden = false; btn.setAttribute('data-act', 'refresh'); btn.title = '실시간 현황 새로고침'; }
    } else if (st === 'error') {
      txt.textContent = '실시간 연동 오류';
      if (meta) meta.textContent = (L && L.message) || '';
      if (btn) { btn.hidden = false; btn.setAttribute('data-act', 'refresh'); btn.title = '다시 불러오기'; }
    } else if (st === 'unsupported') {
      txt.textContent = '실시간 연동 잠금';
      if (meta) meta.textContent = (L && L.message) || '';
      if (btn) btn.hidden = true;
    } else {
      txt.textContent = '실시간 연동 잠김';
      if (meta) meta.textContent = 'PIN을 한 번 더 입력하면 표시됩니다';
      if (btn) { btn.hidden = false; btn.setAttribute('data-act', 'unlock'); btn.title = 'PIN 입력해서 실시간 현황 열기'; }
    }
  }

  function renderLiveLog() {
    var box = $('#liveLog'), list = $('#liveLogList');
    if (!box || !list) return;
    var d = liveReady();
    if (!d || !d.log || !d.log.length) {
      box.hidden = true; list.innerHTML = ''; return;
    }
    box.hidden = false;
    var t = $('#liveLogTime');
    if (t) t.textContent = liveStamp();
    list.innerHTML = d.log.slice(-14).map(function (it) {
      var bot = findStaff(it.who);
      var who = bot ? staffLabel(bot) : (it.who || '오피스');
      var color = bot ? bot.color : '#9dbcff';
      return '<div class="ll-item" style="--m-color:' + color + '">' +
        '<span class="ll-time">' + esc(it.time || '') + '</span>' +
        '<span class="ll-who">' + esc(who) + '</span>' +
        '<span class="ll-msg">' + esc(it.text || '') + '</span>' +
        '</div>';
    }).join('');
    list.scrollTop = list.scrollHeight;
  }

  function renderLiveAgenda() {
    var box = $('#liveAgenda'), list = $('#liveAgendaList');
    if (!box || !list) return;
    var d = liveReady();
    if (!d || !d.agendas || !d.agendas.length) {
      box.hidden = true; list.innerHTML = ''; return;
    }
    box.hidden = false;
    var t = $('#liveAgendaTime');
    if (t) t.textContent = liveStamp();
    list.innerHTML = d.agendas.map(function (a) {
      var st = LIVE_STATUS[a.status] ? a.status : 'doing';
      var dl = a.due ? dLabel(a.due) : '';
      var link = a.link
        ? '<a class="la-link" href="' + esc(a.link) + '" target="_blank" rel="noopener">결과물 열기 ↗</a>'
        : '';
      return '<div class="la-item" data-status="' + st + '">' +
        '<div class="la-top"><span class="la-status ' + st + '">' + esc(LIVE_STATUS[st]) + '</span>' +
        '<span class="la-title">' + esc(a.title) + '</span></div>' +
        '<div class="la-meta">' + (a.owner ? '<span class="la-owner">' + esc(a.owner) + '</span>' : '') +
        (dl ? '<span class="d-day ' + dClass(a.due) + '">' + dl + ' · ' + prettyDate(a.due) + '</span>' : '') +
        '</div>' +
        (a.result ? '<div class="la-result">' + esc(a.result) + '</div>' : '') +
        link + '</div>';
    }).join('');
  }

  function renderLive() {
    renderLiveStrip();
    renderLiveLog();
    renderLiveAgenda();
    if ($('#tab-bots') && $('#tab-bots').classList.contains('active')) renderStaff();
  }

  function bindLive() {
    var btn = $('#liveRefresh');
    if (btn) btn.addEventListener('click', function () {
      var L = liveApi();
      if (!L) return;
      if (btn.getAttribute('data-act') === 'unlock') {
        if (window.AIOfficeLock && !window.AIOfficeLock.isLocked()) window.AIOfficeLock.lock();
        else toast('PIN을 입력하면 실시간 현황이 열립니다');
        return;
      }
      if (L.state === 'ready') { L.refresh(); toast('실시간 현황을 새로 불러옵니다'); }
      else { L.refresh(); }
    });
    document.addEventListener('ai-office-live', renderLive);
    var sbtn = $('#liveSettingsRefresh');
    if (sbtn) sbtn.addEventListener('click', function () {
      var L = liveApi();
      if (!L) return;
      if (L.state === 'ready') { L.refresh(); toast('실시간 현황을 새로 불러옵니다'); }
      else if (window.AIOfficeLock && !window.AIOfficeLock.isLocked()) window.AIOfficeLock.lock();
      else toast('PIN을 입력하면 실시간 현황이 열립니다');
    });
    document.addEventListener('visibilitychange', function () {
      var L = liveApi();
      if (document.visibilityState === 'visible' && L && L.state === 'ready') L.refresh();
    });
    setInterval(function () {
      var L = liveApi();
      if (document.visibilityState === 'visible' && L && L.state === 'ready') L.refresh();
    }, 120000);
  }

  /* ---------------- 이벤트 연결 ---------------- */
  function bind() {
    $$('.seat').forEach(function (seat) {
      seat.addEventListener('click', function () { tapSeat(seat); });
    });

    $$('.mode-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        setMode(chip.getAttribute('data-mode'));
      });
    });

    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); });
    });

    $$('#quickRow .chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var tgt = quickTarget(chip);
        if (tgt === 'brief') { send('오늘 브리핑 정리해 주세요.', 'brief'); return; }
        if (tgt === 'all') { setMode('meeting', { auto: true, silent: true }); send('전체 회의 시작해 주세요.', 'all'); return; }
        var staff = staffById(tgt);
        send('@' + staffLabel(staff) + ' 이 건 확인해 주세요.', tgt);
      });
    });

    var form = $('#composer');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = $('#input');
        if (!input) return;
        var v = input.value;
        input.value = '';
        send(v);
      });
    }

    var msgsBox = $('#msgs');
    if (msgsBox) msgsBox.addEventListener('scroll', function () {
      msgsBox.classList.toggle('scrolled', msgsBox.scrollTop > 6);
    });

    var reset = $('#resetChat');
    if (reset) reset.addEventListener('click', function () {
      if (!state.chat.length) return;
      if (!window.confirm('오늘 대화를 새로 시작할까요? 지난 대화는 지워집니다.')) return;
      state.chat = [];
      saveChat();
      runId++;
      hideTyping();
      seedChatIfEmpty();
      renderChat();
      toast('새 대화를 시작했습니다');
    });

    $$('#filters .chip').forEach(function (c) {
      c.addEventListener('click', function () {
        state.filter = c.getAttribute('data-filter');
        $$('#filters .chip').forEach(function (x) { x.classList.toggle('on', x === c); });
        renderAgendas();
      });
    });

    var list = $('#agendaList');
    if (list) list.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var row = btn.closest('.agenda');
      if (!row) return;
      var id = row.getAttribute('data-id');
      var a = state.agendas.filter(function (x) { return x.id === id; })[0];
      if (!a) return;
      var act = btn.getAttribute('data-act');
      if (act === 'toggle') {
        a.done = !a.done;
        saveAgendas();
        renderAgendas();
        if (a.done) toast('완료로 표시했습니다');
      } else if (act === 'del') {
        state.agendas = state.agendas.filter(function (x) { return x.id !== id; });
        saveAgendas();
        renderAgendas();
        toast('안건을 삭제했습니다');
      } else if (act === 'raise') {
        switchTab('meeting');
        var target = a.tag === 'cre' ? 'create' : (a.tag === 'tax' || a.tag === 'life' ? a.tag : null);
        send('"' + a.title + '"' + (a.due ? ' (' + prettyDate(a.due) + ' 마감)' : '') + ' 안건을 회의에 올립니다. 어떻게 처리할까요?', target);
      }
    });

    var addForm = $('#addAgendaForm');
    if (addForm) addForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var title = $('#agendaTitle');
      var due = $('#agendaDue');
      var tag = $('#agendaTag');
      var v = title.value.trim();
      if (!v) { title.focus(); return; }
      state.agendas.unshift({
        id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        title: v, tag: tag.value, due: due.value || '', done: false, created: Date.now()
      });
      saveAgendas();
      title.value = ''; due.value = '';
      renderAgendas();
      toast('안건을 추가했습니다');
    });

    var clearBtn = $('#agendaClear');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      $('#agendaTitle').value = ''; $('#agendaDue').value = ''; $('#agendaTag').value = 'all';
    });

    var botList = $('#botList');
    if (botList) botList.addEventListener('click', function (e) {
      var callBtn = e.target.closest('[data-call]');
      if (callBtn) {
        var bid = callBtn.getAttribute('data-call');
        switchTab('meeting');
        send('@' + staffLabel(staffById(bid)) + ' 지금 상황 보고해 주세요.', bid);
        return;
      }
      var rm = e.target.closest('[data-remove]');
      if (rm) {
        var rid = rm.getAttribute('data-remove');
        if (!window.confirm('이 팀원을 내보낼까요?')) return;
        state.customStaff = state.customStaff.filter(function (b) { return b.id !== rid; });
        saveCustomStaff();
        renderStaff();
        renderStandby();
        applyScene(true);
        toast('팀원을 내보냈습니다');
      }
    });

    var abForm = $('#addBotForm');
    if (abForm) abForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#botName').value.trim();
      var rank = $('#botRank').value;
      var gender = $('#botGender').value;
      var team = $('#botRole').value.trim() || '신규 팀';
      var dutyRaw = $('#botDuty').value.trim();
      if (!name) { $('#botName').focus(); return; }
      if (state.customStaff.length >= EXTRA_DESKS.length + STANDBY_MAX) {
        toast('여분 책상과 대기석이 모두 찼습니다'); return;
      }
      var palette = ['#ffb05c', '#8bd6c4', '#9fb8ff', '#e6a0ff', '#ffd166', '#7ad3ff'];
      var looksF = ['f1', 'f2'], looksM = ['m1', 'm2'];
      var pool = gender === 'f' ? looksF : looksM;
      state.customStaff.push({
        id: 'custom:' + Date.now().toString(36),
        name: name, rank: rank, short: rank, team: team, gender: gender,
        look: pool[state.customStaff.length % 2],
        duty: dutyRaw ? dutyRaw.split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4) : [team],
        color: palette[(state.customStaff.length + 2) % palette.length],
        speech: team + ' 담당으로 합류했습니다.'
      });
      saveCustomStaff();
      $('#botName').value = ''; $('#botRole').value = ''; $('#botDuty').value = '';
      ensureCustomSeats();
      renderStaff();
      renderStandby();
      applyScene(true);
      var seated = state.customStaff.length <= EXTRA_DESKS.length;
      toast(withJosa(name + ' ' + rank, '이/가') + (seated ? ' 여분 책상에 앉았습니다' : ' 대기석에 합류했습니다'));
    });

    var save = $('#aiSave');
    if (save) save.addEventListener('click', function () {
      var p = $('#aiProvider').value;
      state.ai = { provider: p, key: $('#aiKey').value.trim(), model: $('#aiModel').value.trim() };
      store(LS.ai, state.ai);
      updateAIStatus('saved', p === 'off' ? '시뮬레이션 모드로 저장했습니다.' :
        (state.ai.key ? '저장했습니다. 이제 회의실 응답이 실제 AI로 나갑니다.' : 'API 키를 입력해야 AI 모드가 켜집니다.'));
    });
    var clr = $('#aiClear');
    if (clr) clr.addEventListener('click', function () {
      state.ai = { provider: 'off', key: '', model: '' };
      drop(LS.ai);
      renderSettings();
      updateAIStatus('saved', 'AI 연결을 해제했습니다. 시뮬레이션 모드로 동작합니다.');
    });
    var prov = $('#aiProvider');
    if (prov) prov.addEventListener('change', function () {
      var m = $('#aiModel');
      if (m) m.placeholder = '모델명 (예: ' + MODELS[prov.value] + ')';
    });

    var ex = $('#exportData');
    if (ex) ex.addEventListener('click', function () {
      var data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        agendas: state.agendas,
        customStaff: state.customStaff,
        chat: state.chat.slice(-20)
      };
      var text = JSON.stringify(data, null, 2);
      function done() { toast('데이터를 복사했습니다'); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
      } else { fallbackCopy(text, done); }
    });

    var rs = $('#resetData');
    if (rs) rs.addEventListener('click', function () {
      if (!window.confirm('안건·대화·팀원·AI 설정을 모두 지우고 처음 상태로 돌아갑니다. 계속할까요?')) return;
      Object.keys(LS).forEach(function (k) { drop(LS[k]); });
      runId++;
      hideTyping();
      state.agendas = []; state.chat = []; state.customStaff = [];
      state.ai = { provider: 'off', key: '', model: '' };
      loadState();
      if (!state.agendas.length) {
        state.agendas = AGENDA_SEED.map(function (x, i) {
          return { id: 'a' + (i + 1) + '-reset', title: x.title, tag: x.tag, due: x.due, done: false, created: Date.now() };
        });
        saveAgendas();
      }
      renderAll();
      seedChatIfEmpty();
      renderChat();
      toast('모든 데이터를 초기화했습니다');
    });
  }

  function fallbackCopy(text, cb) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); cb(); } catch (e) { toast('복사에 실패했습니다'); }
    document.body.removeChild(ta);
  }

  /* ---------------- 전체 렌더 ---------------- */
  function renderAll() {
    applyScene();
    renderAgendas();
    renderStaff();
    renderStandby();
    renderSettings();
  }

  /* ---------------- 시작 ---------------- */
  function init() {
    loadState();
    tickClock();
    setInterval(tickClock, 15000);
    bind();
    bindLive();
    renderAll();
    renderLive();
    seedChatIfEmpty();
    renderChat();
    updateAIStatus('idle');
    state.lastPhase = resolveScene().phase;
    if (['commute', 'lunch', 'off'].indexOf(state.lastPhase) >= 0) maybePhaseLine(state.lastPhase, false);
    var h = (location.hash || '').replace('#', '');
    if (['agenda', 'bots', 'settings'].indexOf(h) >= 0) switchTab(h);
    window.addEventListener('hashchange', function () {
      var name = (location.hash || '').replace('#', '');
      if (['meeting', 'agenda', 'bots', 'settings'].indexOf(name) >= 0) switchTab(name);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
