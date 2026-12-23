const MAX_LENGTH = 100;
const STORAGE_KEY = 'todo-app.todos';
const CATEGORIES = ['업무', '개인', '공부'];

// 자동 분류 키워드와 점수. 영어는 소문자로 적음.
//   3: 주제가 분명한 말(골프, 보고서)  2: 보통  1: 여러 분야에 붙는 약한 말(연습, 수업)
// '골프 연습'은 '연습'이 아니라 주제인 '골프'가 정하도록, 여러 분야에 붙는 말은 1점만 줌.
// 띄어쓰기가 있는 표현은 붙여 써도 찾음 ('장 보기' = '장보기').
// ^로 시작하면 단어 첫머리에서만 찾음 ('^요가'는 '필요가'에서 찾지 않음)
const CATEGORY_KEYWORDS = {
  '업무': {
    3: ['보고서', '거래처', '결재', '견적', '제안서', '인수인계', '업무', '출장', '야근', '회의록', '주간 보고',
      '기안', '품의', '발주', '납품', '입찰', '매출', '세금 계산서', '인보이스', '고객사', '협력사', '클라이언트',
      '접대', '코드 리뷰', '발표 연습', '발표 자료', 'pt 발표', '이사님', '이사회', '사업 계획', '프레젠테이션', '월간 보고', '근태', 'kpi'],
    2: ['회의', '미팅', '고객', '계약', '기획', '팀장', '부장님', '과장님', '차장님', '대리님', '대표님', '출근',
      '워크숍', '워크샵', '세미나', '정산', '영업', '마케팅', '채용', '면접', '부서', '팀원', '상사', '회식', '연차',
      '재고', '실적', '업체', '제품', '컨펌', '배포', '서버', 'meeting', 'ppt'],
    1: ['메일', '프로젝트', '마감', '회사', '발표', '자료', '동료', '엑셀', '피드백', '개발', '일정 조율'],
  },
  '개인': {
    3: [
      // 운동
      '골프', '^스크린', '테니스', '배드민턴', '탁구', '축구', '풋살', '야구', '농구', '배구', '볼링', '^당구', '수영',
      '등산', '^요가', '필라테스', '헬스', '^러닝', '조깅', '마라톤', '자전거', '클라이밍', '^스키', '스노보드',
      '서핑', '복싱', '태권도', '운동',
      // 취미와 여가
      '캠핑', '낚시', '여행', '피아노', '바이올린', '기타 연습', '기타 레슨', '기타 치', '우쿨렐레', '드럼', '노래방',
      '뜨개질', '베이킹', '콘서트', '뮤지컬', '전시회', '동호회', '수학 여행',
      // 생활, 건강, 가족
      '장 보기', '가족 회의', '가족 모임', '은행 업무', '결혼식', '돌잔치', '장례식', '생일', '병원 예약', '물리 치료',
      '건강 검진', '예방 접종', '미용실', '집안일', '분리 수거', '연말 정산', '운전 면허 시험', '운전 면허',
      '운전 연습', '공과금', '관리비', '이사 견적', '포장 이사', '머리 자르', '머리 하러'],
    2: ['마트', '병원', '치과', '한의원', '약국', '영양제', '감기약', '다이어트', '^pt', '산책', '청소', '빨래', '세탁',
      '설거지', '쓰레기', '요리', '반찬', '김장', '냉장고', '가족', '부모님', '엄마', '아빠', '할머니', '할아버지',
      '남편', '아내', '여자 친구', '남자 친구', '육아', '유치원', '어린이집', '선물', '쇼핑', '택배', '은행', '적금',
      '보험', '카드값', '여권', '항공권', '비행기', '호텔', '숙소', '영화', '드라마', '게임', '유튜브', '넷플릭스',
      '노래', '공연', '^춤 연습', '^춤추', '댄스', '그림', '사진', '데이트', '소개팅', '카페', '커피', '집들이', '맛집', '외식', '강아지', '고양이',
      '화분', '이발', '자동차', '정비소', '우리 아이', '^아이들', '^아이 학교', '데려다', '염색', '세차', '주유', '^이사', '명절', '동창', '낮잠', '명상'],
    1: ['친구', '약속', '모임', '주말', '퇴근', '저녁', '연습', '레슨', '놀러', '놀기', '먹기', '먹으러', '보러',
      '구경', '휴가', '취미'],
  },
  '공부': {
    3: ['공부', '시험', '숙제', '복습', '예습', '토익', '토플', '텝스', '오픽', '문제집', '문제 풀', '자격증', '인강',
      '스터디', '중간 고사', '기말 고사', '모의 고사', '수능', '오답 노트', '한국사', '컴활', '정처기', '발음 연습',
      '머신 러닝', '딥 러닝', '이러닝', 'toeic', 'toefl', 'jlpt'],
    2: ['강의', '과제', '영어', '영단어', '일본어', '중국어', '스페인어', '프랑스어', '독일어', '한자', '회화', '문법',
      '단어', '수학', '과학', '물리', '화학', '통계', '독서', '책 읽', '학습', '논문', '교재', '참고서', '암기', '필기',
      '전공', '학점', '코딩', '파이썬', '^자바', '리액트', '알고리즘', '튜토리얼', 'python', 'java', 'sql'],
    1: ['수업', '학원', '학교', '도서관', '외우기', '읽기', '리포트', '레포트'],
  },
};
// 키워드가 우연히 들어 있는 단어: 키워드를 찾을 때 건너뜀 (스'마트', '청소'년, 사'회의')
const IGNORED_WORDS = ['스마트', '청소년', '사회의'];

// 긴 표현부터 찾아야 '가족 회의'가 '회의'로 따로 계산되지 않음
const KEYWORD_RULES = CATEGORIES
  .flatMap((category) => Object.entries(CATEGORY_KEYWORDS[category])
    .flatMap(([score, words]) => words.map((entry) => {
      const word = entry.replace('^', '');
      const start = entry.startsWith('^') ? '(?<![가-힣a-z0-9])' : '';
      return {
        category,
        word,
        score: Number(score),
        pattern: new RegExp(start + word.replaceAll(' ', '\\s*'), 'g'),
      };
    })))
  .sort((a, b) => b.word.length - a.word.length);

// 직접 고른 카테고리로 배운 단어: Map(단어 또는 할일 전체 글자 → 카테고리)
const LEARNED_KEY = 'todo-app.learned';
const MAX_LEARNED = 500;
const LEARNED_SCORE = 2;
// 어느 카테고리에나 나오는 말이라 배우지 않음
const GENERIC_WORDS = new Set(['하기', '준비', '정리', '확인', '작성', '예약', '보내기', '만들기', '사기',
  '가기', '보기', '오기', '하러', '오늘', '내일', '모레', '이번', '다음', '이번주', '다음주', '오전', '오후',
  '아침', '점심', '시작', '완료', '제출', '연락', '전화', '신청', '등록', '관련', '함께', '같이']);
const learned = loadLearned();

// 분류 설정. fallback: 단서가 없을 때 쓸 카테고리 ('last'는 마지막에 직접 고른 것)
const SETTINGS_KEY = 'todo-app.settings';
const DEFAULT_SETTINGS = { auto: true, reclassifyOnEdit: true, learn: true, fallback: 'last' };
const settings = loadSettings();

// 할일 데이터: { id, text, category, categoryManual, done, startDate, createdAt, completedAt }
// categoryManual은 카테고리를 직접 골랐는지: true면 자동 재분류가 건드리지 않음
// startDate는 달력 날짜 'YYYY-MM-DD', createdAt과 completedAt은 시각이 있는 ISO 문자열
let todos = load();

// 수정 중인 할일의 id (없으면 null)와 수정 중 오류 문구
let editingId = null;
let editError = '';
// 수정 중인 값: 오류로 다시 그려도 입력하던 글자, 날짜, 분류가 사라지지 않게 따로 둠
let editDraft = null;
// 오류가 있는 칸: 'text' 또는 'date'
let editErrorField = 'text';

// 목록을 다시 그리는 중인지 표시: 그리는 동안 지워지는 입력창의 focusout은 무시해야 함
let isRendering = false;

// 다시 그린 뒤 키보드 포커스를 돌려줄 곳: { id, target: 'checkbox' | 'edit' } 또는 'input'
let pendingFocus = null;

// 방금 재분류한 내용: [{ id, from, to }]. [되돌리기]에 쓰고, 다른 변경이 생기면 비움
let reclassified = [];

// 설정 팝업의 재분류 목록에서 선택한 할일의 id
let reviewSelected = new Set();

const form = document.getElementById('add-form');
const input = document.getElementById('todo-input');
const startInput = document.getElementById('start-input');
const categorySelect = document.getElementById('category-select');
const message = document.getElementById('form-message');
const categoryHint = document.getElementById('category-hint');

// 키워드가 없을 때 쓸 카테고리: 마지막으로 직접 고른 값
let baseCategory = CATEGORIES[0];
// 지금 입력 중인 할일의 카테고리를 직접 골랐는지: 골랐으면 추가할 때까지 자동 분류를 멈춤
let isCategoryManual = false;
const list = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const notice = document.getElementById('reclass-notice');
const settingsDialog = document.getElementById('settings');
const settingsOpen = document.getElementById('settings-open');
const fallbackSelect = document.getElementById('option-fallback');
const reviewList = document.getElementById('review-list');

// 시작일자 칸에 기본으로 넣은 날짜. 사용자가 바꿨는지 구분하는 데 씀
let defaultStartDate = '';

// 오늘 날짜를 머리글과 시작일자 기본값에 반영. 날짜를 직접 골랐으면 건드리지 않음
function refreshToday() {
  const now = new Date();
  document.getElementById('today').textContent =
    now.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  const today = toDateString(now);
  if (startInput.value === defaultStartDate && today !== defaultStartDate) startInput.value = today;
  defaultStartDate = today;
}

// ===== 날짜 =====

// Date를 이 컴퓨터의 시각 기준 'YYYY-MM-DD'로 바꿈
function toDateString(date) {
  const pad = (n, length) => String(n).padStart(length, '0');
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

// 실제로 있는 날짜인지 확인 (2026-02-30 같은 값은 거름)
function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && toDateString(date) === value;
}

// 시각이 있는 ISO 문자열을 현지 날짜로 바꿈. 읽을 수 없으면 null
function isoToDate(iso) {
  const date = new Date(iso ?? NaN);
  return Number.isNaN(date.getTime()) ? null : toDateString(date);
}

// ===== 저장 / 불러오기 =====

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (error) {
    // 저장 공간이 꽉 찼거나 저장이 막힌 환경: 앱은 계속 쓰되 알려줌
    console.warn('할일을 저장하지 못했어요:', error);
    message.textContent = '저장하지 못했어요. 새로고침하면 최근 변경이 사라질 수 있어요.';
  }
}

// 저장값이 없거나, JSON이 깨졌거나, 모양이 이상하면 빈 배열로 시작
function load() {
  let parsed;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    parsed = JSON.parse(raw);
  } catch (error) {
    console.warn('저장된 할일을 읽지 못해 빈 목록으로 시작해요:', error);
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  // 항목마다 필드를 점검: id와 text가 없는 항목은 버리고, 나머지는 안전한 값으로 맞춤
  return parsed
    .filter((t) => t && typeof t.id === 'string' && typeof t.text === 'string' && t.text.trim() !== '')
    .map((t) => {
      const done = t.done === true;
      return {
        id: t.id,
        text: t.text.trim().slice(0, MAX_LENGTH),
        category: CATEGORIES.includes(t.category) ? t.category : CATEGORIES[0],
        categoryManual: t.categoryManual === true,
        done,
        // startDate가 없던 때에 추가한 할일은 추가한 날을 시작일자로 씀
        startDate: isValidDate(t.startDate) ? t.startDate : isoToDate(t.createdAt) ?? toDateString(new Date()),
        createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
        completedAt: done && typeof t.completedAt === 'string' ? t.completedAt : null,
      };
    });
}

// ===== 카테고리 자동 분류 =====

function loadLearned() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LEARNED_KEY) || '[]');
    if (!Array.isArray(parsed)) return new Map();
    return new Map(parsed.filter((entry) =>
      Array.isArray(entry) && typeof entry[0] === 'string' && CATEGORIES.includes(entry[1])));
  } catch (error) {
    console.warn('기억한 단어를 읽지 못해 처음부터 시작해요:', error);
    return new Map();
  }
}

function saveLearned() {
  try {
    localStorage.setItem(LEARNED_KEY, JSON.stringify([...learned]));
  } catch (error) {
    console.warn('고른 카테고리를 기억하지 못했어요:', error);
  }
}

// 저장된 설정에서 올바른 값만 쓰고 나머지는 기본값으로 채움
function loadSettings() {
  const result = { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    for (const key of ['auto', 'reclassifyOnEdit', 'learn']) {
      if (typeof parsed?.[key] === 'boolean') result[key] = parsed[key];
    }
    if (CATEGORIES.includes(parsed?.fallback)) result.fallback = parsed.fallback;
  } catch (error) {
    console.warn('분류 설정을 읽지 못해 기본값으로 시작해요:', error);
  }
  return result;
}

function updateSetting(key, value) {
  settings[key] = value;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('분류 설정을 저장하지 못했어요:', error);
    message.textContent = '설정을 저장하지 못했어요. 새로고침하면 원래대로 돌아갈 수 있어요.';
  }
}

function normalizeText(text) {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

// 글자에서 키워드(hits)와, 키워드가 아닌 나머지 단어(unknownWords)를 찾음
function analyzeText(text) {
  const blank = (match) => ' '.repeat(match.length);
  const original = normalizeText(text);
  let rest = original;
  let target = original;
  for (const word of IGNORED_WORDS) target = target.replaceAll(word, blank(word));

  const hits = [];
  for (const { category, word, score, pattern } of KEYWORD_RULES) {
    let index = -1;
    target = target.replace(pattern, (match, offset) => {
      index = offset;
      // 찾은 자리는 비워서 짧은 키워드가 같은 글자를 또 세지 않게 함
      rest = rest.slice(0, offset) + blank(match) + rest.slice(offset + match.length);
      return blank(match);
    });
    if (index !== -1) hits.push({ category, word, score, index });
  }

  const unknownWords = [];
  for (const { 0: raw, index } of original.matchAll(/[가-힣a-z0-9]+/g)) {
    // 키워드가 섞인 단어는 건너뜀 ('헬스장에'에서 '장에'만 배우지 않게)
    if (rest.slice(index, index + raw.length) !== raw) continue;
    // 조사와 '하기'를 떼어 '헬스장에'와 '헬스장'을 같은 단어로 봄
    const word = raw.replace(/^(.{2,}?)(하기|에서|에게|한테|으로|이랑|까지|부터|을|를|은|는|이|가|에|로|와|과|랑|의|도)$/, '$1');
    if (word.length < 2 || /^[0-9]+/.test(word) || GENERIC_WORDS.has(word)) continue;
    unknownWords.push({ word, index });
  }
  return { hits, unknownWords };
}

// 점수 합이 가장 큰 카테고리를 고름. 같으면 문장 뒤쪽 단어를 따름.
// 결과: { category, words, source: 'exact' | 'words', isSure } 또는 단서가 없으면 null
function classifyCategory(text) {
  const exact = settings.learn && learned.get(normalizeText(text));
  if (exact) return { category: exact, words: [], source: 'exact', isSure: true };

  const { hits, unknownWords } = analyzeText(text);
  for (const { word, index } of unknownWords) {
    if (settings.learn && learned.has(word)) hits.push({ category: learned.get(word), word, score: LEARNED_SCORE, index });
  }
  if (hits.length === 0) return null;

  const ranked = CATEGORIES
    .map((category) => {
      const own = hits.filter((hit) => hit.category === category).sort((a, b) => a.index - b.index);
      return {
        category,
        words: [...new Set(own.map((hit) => hit.word))],
        score: own.reduce((sum, hit) => sum + hit.score, 0),
        lastIndex: own.length ? own[own.length - 1].index : -1,
      };
    })
    .sort((a, b) => b.score - a.score || b.lastIndex - a.lastIndex);

  const [best, second] = ranked;
  const isSure = best.score >= 2 && best.score - second.score >= 2;
  return { category: best.category, words: best.words, source: 'words', isSure };
}

// 직접 고른 카테고리를 기억: 같은 할일은 그대로, 처음 보는 단어는 다음 분류의 단서로 씀.
// 이미 아는 키워드의 뜻은 바꾸지 않음
function learnCategory(text, category) {
  const words = [normalizeText(text), ...analyzeText(text).unknownWords.map(({ word }) => word)];
  for (const word of words) {
    learned.delete(word); // 지웠다 넣어 최근 순서로 맞춤
    learned.set(word, category);
  }
  while (learned.size > MAX_LEARNED) learned.delete(learned.keys().next().value);
  saveLearned();
}

// 지금 규칙으로 다시 분류하면 카테고리가 달라지는 할일
function findReclassifiable() {
  return todos.flatMap((todo) => {
    const result = classifyCategory(todo.text);
    return result && result.category !== todo.category ? [{ todo, result }] : [];
  });
}

// 입력 중인 글자에 맞춰 드롭다운을 바꿈. 직접 골랐으면 그대로 둠
function updateAutoCategory() {
  const hasText = input.value.trim() !== '';
  const result = isCategoryManual || !hasText || !settings.auto ? null : classifyCategory(input.value);
  const fallback = settings.fallback === 'last' ? baseCategory : settings.fallback;
  if (!isCategoryManual) categorySelect.value = result ? result.category : fallback;
  if (result) categorySelect.dataset.auto = result.category;
  else delete categorySelect.dataset.auto;
  renderCategoryHint(hasText, result);
}

function renderCategoryHint(hasText, result) {
  const parts = [];
  const addPart = (text, className) => {
    const span = document.createElement('span');
    span.textContent = text;
    if (className) span.className = className;
    parts.push(span);
    return span;
  };
  const addBadge = (category) => { addPart(category, 'badge').dataset.category = category; };

  if (isCategoryManual) {
    addPart('✋ 직접 고름');
    addBadge(categorySelect.value);
    if (settings.learn) addPart('추가하면 기억해 둘게요');
  } else if (!settings.auto) {
    addPart('자동 분류가 꺼져 있어요. 카테고리를 직접 골라 주세요');
  } else if (!hasText) {
    addPart('✨ 할일을 입력하면 카테고리를 자동으로 골라 드려요');
  } else if (!result) {
    addPart(settings.learn
      ? '🤔 아는 단어가 없어요. 카테고리를 직접 고르면 다음부터 기억해요'
      : '🤔 아는 단어가 없어요. 카테고리를 직접 골라 주세요');
  } else {
    addPart('✨ 자동 분류');
    addBadge(result.category);
    if (result.source === 'exact') {
      addPart('전에 직접 고른 할일이에요');
    } else {
      for (const word of result.words) addPart(word, 'hint-word');
      addPart(result.isSure ? '단어를 보고 골랐어요' : '애매해요. 다르면 직접 골라 주세요');
    }
  }

  // 바뀔 때만 갱신: 화면 읽기 프로그램이 글자마다 같은 안내를 반복해 읽지 않게
  const next = document.createElement('div');
  parts.forEach((part, i) => next.append(...(i ? [' ', part] : [part])));
  if (categoryHint.innerHTML === next.innerHTML) return;
  categoryHint.replaceChildren(...next.childNodes);
  if (result) categoryHint.dataset.category = result.category;
  else delete categoryHint.dataset.category;
}

// ===== 데이터 변경 (바꾼 뒤 항상 저장) =====

function createId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// 입력값 검사: 문제가 있으면 안내 문구, 없으면 null
function validateText(text) {
  if (text.length === 0) return '할일 내용을 입력해 주세요.';
  if (text.length > MAX_LENGTH) return `할일은 최대 ${MAX_LENGTH}자까지 입력할 수 있어요.`;
  return null;
}

function validateStartDate(value) {
  return isValidDate(value) ? null : '시작일자를 골라 주세요.';
}

function addTodo(text, category, startDate, categoryManual) {
  reclassified = [];
  todos.push({
    id: createId(),
    text,
    category,
    categoryManual,
    done: false,
    startDate,
    createdAt: new Date().toISOString(),
    completedAt: null,
  });
  save();
}

// 완료 상태 바꾸기: done과 completedAt을 함께 갱신
function toggleTodo(id, done) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;
  reclassified = [];
  todo.done = done;
  todo.completedAt = done ? new Date().toISOString() : null;
  save();
}

// 수정: text, startDate, category를 바꿈. 분류를 직접 바꾸면 그 선택을 지키고,
// 그대로 두었으면 글자가 바뀌었을 때 자동 재분류함
function updateTodo(id, text, startDate, category) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;
  const isTextChanged = todo.text !== text;
  reclassified = [];
  todo.text = text;
  todo.startDate = startDate;
  if (category !== todo.category) {
    todo.category = category;
    todo.categoryManual = true;
    if (settings.learn) learnCategory(text, category);
  } else if (isTextChanged && settings.reclassifyOnEdit && !todo.categoryManual) {
    const result = classifyCategory(text);
    if (result?.isSure && result.category !== todo.category) {
      reclassified = [{ id, from: todo.category, to: result.category }];
      todo.category = result.category;
    }
  }
  save();
}

// 고른 할일들을 지금 규칙으로 다시 분류
function reclassifyTodos(ids) {
  reclassified = [];
  for (const { todo, result } of findReclassifiable()) {
    if (!ids.has(todo.id)) continue;
    reclassified.push({ id: todo.id, from: todo.category, to: result.category });
    todo.category = result.category;
  }
  save();
}

// 재분류 취소. 되돌린 것은 사용자의 선택이므로 다음 자동 재분류에서도 지킴
function undoReclassify() {
  for (const { id, from } of reclassified) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) continue;
    todo.category = from;
    todo.categoryManual = true;
  }
  reclassified = [];
  save();
}

function deleteTodo(id) {
  reclassified = [];
  todos = todos.filter((t) => t.id !== id);
  save();
}

// ===== 수정 모드 =====

function startEdit(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;
  editingId = id;
  editError = '';
  editDraft = { text: todo.text, startDate: todo.startDate, category: todo.category };
  render();
}

// keepFocus: Enter/Esc처럼 키보드로 끝냈으면 그 줄의 [수정] 버튼으로 포커스를 돌려줌.
// 다른 곳을 클릭해서 끝났으면(blur) 사용자가 누른 곳의 포커스를 빼앗지 않음.
function endEdit(id, keepFocus) {
  editingId = null; // render 전에 먼저 비워서, 입력창이 사라질 때의 focusout이 저장하지 않게 함
  editError = '';
  editDraft = null;
  if (keepFocus) pendingFocus = { id, target: 'edit' };
  render();
}

// 수정 확정. fromBlur면 잘못된 값일 때 조용히 원래대로 되돌리고,
// Enter면 입력창을 유지한 채 오류 문구를 보여줌
function commitEdit(id, fromBlur) {
  if (editingId !== id) return;
  const draft = {
    text: list.querySelector('.edit-input').value,
    startDate: list.querySelector('.edit-date').value,
    category: list.querySelector('.edit-category').value,
  };
  const text = draft.text.trim();
  const textError = validateText(text);
  const error = textError || validateStartDate(draft.startDate);
  if (error) {
    if (fromBlur) {
      endEdit(id, false);
    } else {
      editDraft = draft;
      editError = error;
      editErrorField = textError ? 'text' : 'date';
      render();
    }
    return;
  }
  updateTodo(id, text, draft.startDate, draft.category);
  updateAutoCategory(); // 새로 기억한 단어를 입력 중인 할일에도 반영
  endEdit(id, !fromBlur);
}

// ===== 화면 그리기 =====

function renderProgress() {
  const total = todos.length;
  const doneCount = todos.filter((t) => t.done).length;
  const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  // 글자가 실제로 바뀔 때만 갱신: 화면 읽기 프로그램이 같은 내용을 반복해 읽지 않게
  const progressText = document.getElementById('progress-text');
  const nextText = `완료 ${doneCount} / 전체 ${total} (${percent}%)`;
  if (progressText.textContent !== nextText) {
    const strong = document.createElement('strong');
    strong.textContent = `${percent}%`;
    progressText.replaceChildren(`완료 ${doneCount} / 전체 ${total} (`, strong, ')');
  }

  document.getElementById('progress-fill').style.width = `${percent}%`;
  const bar = document.getElementById('progress-bar');
  bar.setAttribute('aria-valuenow', String(percent));
  bar.setAttribute('aria-valuetext', nextText);
}

function renderList() {
  isRendering = true;
  try {
    buildList();
  } finally {
    isRendering = false;
  }
  restoreFocus();
}

function buildList() {
  list.replaceChildren();
  emptyState.hidden = todos.length > 0;
  document.getElementById('list-head').hidden = todos.length === 0;

  for (const todo of todos) {
    const li = document.createElement('li');
    li.className = 'todo-item' + (todo.done ? ' done' : '');
    li.dataset.id = todo.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.done;
    checkbox.setAttribute('aria-label', `완료: ${todo.text}`);

    if (todo.id === editingId) {
      li.append(checkbox, createEditBox(todo), createDates(todo), createEditCategory(todo));
    } else {
      const text = document.createElement('span');
      text.className = 'todo-text';
      text.textContent = todo.text;

      const actions = document.createElement('div');
      actions.className = 'item-actions';
      actions.append(
        createButton('수정', 'edit', `수정: ${todo.text}`),
        createButton('삭제', 'delete', `삭제: ${todo.text}`, 'danger'),
      );

      li.append(checkbox, text, createDates(todo), createBadge(todo.category), actions);
    }
    list.append(li);
  }
}

function createBadge(category) {
  const badge = document.createElement('span');
  badge.className = 'badge';
  badge.dataset.category = category;
  badge.textContent = category;
  return badge;
}

// 시작일자는 직접 고른 날, 완료일자는 체크한 날. 없으면 '-'로 칸을 채움.
// 수정 중이면 시작일자 자리에 날짜 선택 칸을 넣음
function createDates(todo) {
  const box = document.createElement('div');
  box.className = 'todo-dates';
  for (const [name, date] of [['시작일자', todo.startDate], ['완료일자', isoToDate(todo.completedAt)]]) {
    const cell = document.createElement('span');
    cell.className = 'todo-date' + (date ? '' : ' is-empty');

    const label = document.createElement('span');
    label.className = 'date-label';
    label.textContent = `${name} `;

    let value;
    if (name === '시작일자' && todo.id === editingId) {
      value = createEditDate(todo);
    } else {
      value = document.createElement(date ? 'time' : 'span');
      if (date) value.dateTime = date;
      value.textContent = date ? date.replaceAll('-', '.') : '-';
    }

    cell.append(label, value);
    box.append(cell);
  }
  return box;
}

function createEditDate(todo) {
  const editDate = document.createElement('input');
  editDate.type = 'date';
  editDate.className = 'edit-date';
  editDate.max = '9999-12-31';
  editDate.value = editDraft.startDate;
  editDate.setAttribute('aria-label', '시작일자 수정');
  editDate.setAttribute('aria-describedby', `edit-hint-${todo.id}`);
  if (editError && editErrorField === 'date') editDate.setAttribute('aria-invalid', 'true');
  return editDate;
}

function createEditCategory(todo) {
  const select = document.createElement('select');
  select.className = 'edit-category';
  select.append(...CATEGORIES.map((category) => new Option(category, category)));
  select.value = editDraft.category;
  select.setAttribute('aria-label', '분류 수정');
  select.setAttribute('aria-describedby', `edit-hint-${todo.id}`);
  return select;
}

// 다시 그린 뒤 포커스 복원: 수정 중이면 입력창, 아니면 기록해 둔 곳
function restoreFocus() {
  const editInput = list.querySelector('.edit-input');
  if (editInput && editError && editErrorField === 'date') {
    list.querySelector('.edit-date').focus();
    pendingFocus = null;
    return;
  }
  if (editInput) {
    editInput.focus();
    const end = editInput.value.length;
    editInput.setSelectionRange(end, end);
    pendingFocus = null;
    return;
  }
  if (!pendingFocus) return;

  const target = pendingFocus;
  pendingFocus = null;
  if (target === 'input') {
    input.focus();
    return;
  }
  const li = list.querySelector(`.todo-item[data-id="${CSS.escape(target.id)}"]`);
  if (!li) return;
  const selector = target.target === 'edit' ? 'button[data-action="edit"]' : 'input[type="checkbox"]';
  li.querySelector(selector)?.focus();
}

function createButton(label, action, ariaLabel, extraClass) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.dataset.action = action;
  button.setAttribute('aria-label', ariaLabel);
  if (extraClass) button.classList.add(extraClass);
  return button;
}

function createEditBox(todo) {
  const box = document.createElement('div');
  box.className = 'edit-box';

  const hintId = `edit-hint-${todo.id}`;

  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'edit-input';
  editInput.value = editDraft.text;
  editInput.maxLength = MAX_LENGTH;
  editInput.setAttribute('aria-label', '할일 수정');
  editInput.setAttribute('aria-describedby', hintId); // 포커스될 때 안내·오류 문구를 함께 읽음
  if (editError && editErrorField === 'text') editInput.setAttribute('aria-invalid', 'true');

  const hint = document.createElement('span');
  hint.id = hintId;
  hint.className = 'edit-hint' + (editError ? ' error' : '');
  hint.textContent = editError || 'Enter 저장 · Esc 취소';

  box.append(editInput, hint);
  return box;
}

function renderNotice() {
  notice.replaceChildren();
  if (reclassified.length === 0) return;
  const text = document.createElement('span');
  if (reclassified.length === 1) {
    const [{ id, from, to }] = reclassified;
    const todo = todos.find((t) => t.id === id);
    text.textContent = `✨ ‘${todo.text}’의 분류를 ${from}에서 ${to}${to === '개인' ? '으로' : '로'} 바꿨어요`;
  } else {
    text.textContent = `✨ 할일 ${reclassified.length}개의 분류를 바꿨어요`;
  }
  const undo = createButton('되돌리기', 'undo', '분류 변경 되돌리기', 'plain-button');
  notice.append(text, undo);
}

// 설정 팝업: 옵션 값, 기억한 개수, 다시 분류할 할일 목록
function renderSettings() {
  for (const option of settingsDialog.querySelectorAll('[data-setting]')) {
    option.checked = settings[option.dataset.setting];
  }
  fallbackSelect.value = settings.fallback;
  document.getElementById('learned-count').textContent = `지금 기억한 할일과 단어: ${learned.size}개`;
  document.getElementById('learned-clear').disabled = learned.size === 0;

  const candidates = findReclassifiable();
  document.getElementById('review-help').textContent = candidates.length
    ? '지금 규칙으로 보면 분류가 달라지는 할일이에요. 바꿀 것만 선택하세요.'
    : '분류를 바꿀 할일이 없어요.';
  reviewList.replaceChildren(...candidates.map(({ todo, result }) => {
    const li = document.createElement('li');
    li.className = 'review-item';
    const label = document.createElement('label');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.dataset.id = todo.id;
    checkbox.checked = reviewSelected.has(todo.id);

    const text = document.createElement('span');
    text.className = 'review-text';
    text.textContent = todo.text;
    const reason = todo.categoryManual ? '직접 고른 분류예요' : result.isSure ? '' : '단서가 애매해요';
    if (reason) {
      const note = document.createElement('span');
      note.className = 'review-note';
      note.textContent = reason;
      text.append(note);
    }

    const change = document.createElement('span');
    change.className = 'review-change';
    change.append(createBadge(todo.category), ' → ', createBadge(result.category));

    label.append(checkbox, text, change);
    li.append(label);
    return li;
  }));
  renderReviewButton();
}

function renderReviewButton() {
  const button = document.getElementById('review-apply');
  button.hidden = reviewList.children.length === 0;
  button.disabled = reviewSelected.size === 0;
  button.textContent = `선택한 ${reviewSelected.size}개 바꾸기`;
}

// 처음에는 확실한 것만 선택: 직접 골랐거나 애매한 할일은 사용자가 정하게 함
function resetReviewSelection() {
  reviewSelected = new Set(findReclassifiable()
    .filter(({ todo, result }) => result.isSure && !todo.categoryManual)
    .map(({ todo }) => todo.id));
}

// 화면 갱신은 항상 여기 한 곳에서: 목록, 진행률, 재분류 알림을 함께 그림
function render() {
  renderList();
  renderNotice();
  renderProgress();
}

// ===== 이벤트 =====

// Enter와 [추가] 버튼 모두 submit 이벤트로 처리
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  const textError = validateText(text);
  const error = textError || validateStartDate(startInput.value);
  if (error) {
    message.textContent = error;
    (textError ? input : startInput).focus();
    return;
  }
  message.textContent = ''; // addTodo보다 먼저 비워야 저장 실패 안내가 지워지지 않음
  addTodo(text, categorySelect.value, startInput.value, isCategoryManual);
  if (isCategoryManual && settings.learn) learnCategory(text, categorySelect.value);
  input.value = '';
  startInput.value = defaultStartDate; // 다음 할일은 다시 오늘부터
  isCategoryManual = false; // 다음 할일은 다시 자동 분류
  updateAutoCategory();
  input.focus();
  render();
  list.scrollTop = list.scrollHeight; // 데스크탑 버전은 표 안에서 스크롤되므로 추가된 할일을 보여줌 (원래 버전에서는 아무 일도 없음)
});

input.addEventListener('input', () => {
  message.textContent = '';
  updateAutoCategory();
});

startInput.addEventListener('input', () => { message.textContent = ''; });

// 창을 켜 둔 채 날짜가 바뀌었을 수 있으므로, 돌아올 때 오늘 날짜를 다시 맞춤
window.addEventListener('focus', refreshToday);

// 카테고리를 직접 고르면 자동 분류보다 우선
categorySelect.addEventListener('change', () => {
  baseCategory = categorySelect.value;
  isCategoryManual = true;
  updateAutoCategory();
});

// 체크박스 클릭/Space는 목록 전체에서 한 번에 처리 (이벤트 위임)
list.addEventListener('change', (event) => {
  if (event.target.type !== 'checkbox') return;
  const id = event.target.closest('.todo-item').dataset.id;
  toggleTodo(id, event.target.checked);
  pendingFocus = { id, target: 'checkbox' }; // 다시 그린 뒤에도 같은 체크박스에 포커스 유지
  render();
});

// [수정] / [삭제] 버튼
list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = button.closest('.todo-item').dataset.id;
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) return;
  const todo = todos[index];

  if (button.dataset.action === 'edit') {
    startEdit(id);
  } else if (button.dataset.action === 'delete') {
    if (confirm(`"${todo.text}" 할일을 삭제할까요?`)) {
      deleteTodo(id);
      // 지운 자리의 다음(없으면 이전) 할일로 포커스, 하나도 없으면 입력창으로
      const next = todos[index] || todos[index - 1];
      pendingFocus = next ? { id: next.id, target: 'checkbox' } : 'input';
      render();
    }
  }
});

// 할일 글자 더블클릭 → 수정 모드
list.addEventListener('dblclick', (event) => {
  const text = event.target.closest('.todo-text');
  if (!text) return;
  startEdit(text.closest('.todo-item').dataset.id);
});

const isEditField = (element) => element?.matches?.('.edit-input, .edit-date, .edit-category') ?? false;

// 분류 목록이 펼쳐져 있는지. :open을 모르는 브라우저에서는 알 수 없어 false
const isPickerOpen = (element) =>
  element.matches('select') && CSS.supports('selector(:open)') && element.matches(':open');

// 수정 칸(글자, 시작일자, 분류): Enter 저장, Esc 취소
list.addEventListener('keydown', (event) => {
  if (!isEditField(event.target)) return;
  if (event.isComposing) return; // 한글 조합 중 Enter는 무시
  if (isPickerOpen(event.target)) return; // 펼친 목록의 Enter(고르기)와 Esc(닫기)는 브라우저에 맡김
  const id = event.target.closest('.todo-item').dataset.id;
  if (event.key === 'Enter') {
    event.preventDefault();
    commitEdit(id, false);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    endEdit(id, true);
  }
});

// 수정 칸을 벗어나면 저장. 수정 칸끼리 오갈 때는 계속 수정 중
list.addEventListener('focusout', (event) => {
  if (!isEditField(event.target)) return;
  if (isRendering) return; // 다시 그리면서 수정 칸이 지워질 때 생기는 focusout
  if (isEditField(event.relatedTarget)) return;
  commitEdit(event.target.closest('.todo-item').dataset.id, true);
});

notice.addEventListener('click', (event) => {
  if (!event.target.closest('button[data-action="undo"]')) return;
  pendingFocus = { id: reclassified[0].id, target: 'edit' }; // 버튼이 사라지므로 되돌린 할일로 포커스
  undoReclassify();
  render();
});

// ----- 분류 설정 팝업 -----

settingsOpen.addEventListener('click', () => {
  resetReviewSelection();
  renderSettings();
  settingsDialog.showModal();
  settingsDialog.scrollTop = 0;
});
document.getElementById('settings-close').addEventListener('click', () => settingsDialog.close());
// 팝업 바깥(어두운 배경)을 누르면 닫음. 안쪽은 .settings-body가 덮고 있음
settingsDialog.addEventListener('click', (event) => {
  if (event.target === settingsDialog) settingsDialog.close();
});

settingsDialog.addEventListener('change', (event) => {
  const target = event.target;
  if (target.dataset.id) {
    if (target.checked) reviewSelected.add(target.dataset.id);
    else reviewSelected.delete(target.dataset.id);
    renderReviewButton();
    return;
  }
  if (target === fallbackSelect) updateSetting('fallback', target.value);
  else updateSetting(target.dataset.setting, target.checked);
  if (target.dataset.setting === 'learn') resetReviewSelection(); // 기억을 쓰는지에 따라 결과가 달라짐
  renderSettings();
  updateAutoCategory();
});

document.getElementById('learned-clear').addEventListener('click', () => {
  if (!confirm(`기억한 할일과 단어 ${learned.size}개를 모두 지울까요? 되돌릴 수 없어요.`)) return;
  learned.clear();
  saveLearned();
  resetReviewSelection();
  renderSettings();
  updateAutoCategory();
  document.getElementById('option-learn').focus(); // 누른 버튼이 비활성으로 바뀌므로
});

document.getElementById('review-apply').addEventListener('click', () => {
  reclassifyTodos(reviewSelected);
  settingsDialog.close(); // 결과와 [되돌리기]가 보이도록 닫음
  render();
});

refreshToday();
updateAutoCategory(); // 새로고침 뒤 브라우저가 입력값을 되살린 경우에도 맞춤
render();
