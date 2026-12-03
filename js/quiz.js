// =========================================
// 김요완 과학 탐구실 — 문제 카드 (공통 기능)
// 문제는 data 폴더의 CSV 파일에서 읽어요.
//   data/quiz-이름.csv  (예: data/quiz-venus.csv)
// CSV 칸: 문제, 보기1, 보기2, 보기3, 보기4, 정답(1~4), 해설
//
// 보여 주는 방식 두 가지
//   - 목록형 (기본)  : 문제를 위아래로 모두 보여 줘요. (메인 사이드바)
//   - 슬라이드형     : 한 문제씩 보여 주고, 풀면 다음으로 넘어가요. (팝업)
//                      <div id="quiz-list" data-mode="slide">
// 작성 규칙은 스타일.md 6장을 따릅니다.
// =========================================

const list = document.getElementById("quiz-list");
const scoreEl = document.getElementById("score");
const totalEl = document.getElementById("total");
const resetBtn = document.getElementById("reset");
const isSlide = list.dataset.mode === "slide";

let score = 0;
let currentQuiz = [];   // 지금 보여 주는 문제 목록
let answers = [];       // 문제마다 고른 보기 번호 (안 풀었으면 null)
let current = 0;        // 슬라이드형: 지금 보고 있는 문제 번호
const quizCache = {};   // 한 번 읽은 CSV는 기억해 둬요

if (isSlide && resetBtn) resetBtn.hidden = true;   // 슬라이드형은 결과 화면에 다시 풀기가 있어요

// ---------- CSV 읽기 ----------
// 따옴표("...") 안의 쉼표와 줄바꿈도 처리해요.
function parseCSV(text) {
  text = text.replace(/^﻿/, "");   // 엑셀용 BOM 제거
  const rows = [];
  let row = [], field = "", inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field); field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row);
      row = []; field = "";
    } else {
      field += c;
    }
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// CSV 글자를 가져와요.
// 1) 서버(실행.bat)로 열었으면 CSV 파일을 바로 읽어요. (고친 내용이 바로 보여요)
// 2) HTML을 더블클릭해서 열었으면 브라우저가 CSV를 막아요.
//    그때는 data/quiz-data.js에 담아 둔 CSV 내용을 써요.
async function getCSVText(name) {
  if (location.protocol !== "file:") {
    try {
      const res = await fetch(`data/quiz-${name}.csv`, { cache: "no-store" });
      if (res.ok) return await res.text();
    } catch (e) { /* 아래 보관본으로 넘어가요 */ }
  }
  if (window.QUIZ_CSV && window.QUIZ_CSV[name]) return window.QUIZ_CSV[name];
  throw new Error(`data/quiz-${name}.csv 없음`);
}

async function loadQuiz(name) {
  if (quizCache[name]) return quizCache[name];

  const [, ...body] = parseCSV(await getCSVText(name));   // 첫 줄(제목 줄)은 건너뛰어요
  const items = body
    .filter(r => r.length >= 7 && r[0].trim() !== "")
    .map(r => ({
      q: r[0].trim(),
      options: r.slice(1, 5).map(s => s.trim()),
      answer: Number(r[5]) - 1,          // CSV는 1~4, 코드는 0~3
      explain: r[6].trim()
    }));

  quizCache[name] = items;
  return items;
}

// ---------- 문제 카드 한 장 만들기 ----------
// chosen: 이미 고른 보기 번호 (없으면 null), onChoose(j): 보기를 골랐을 때
function makeQuestionCard(item, i, chosen, onChoose) {
  const card = document.createElement("div");
  card.className = "quiz";

  const num = document.createElement("div");
  num.className = "q-num";
  num.textContent = `Q${i + 1}`;

  const q = document.createElement("div");
  q.className = "q";
  q.textContent = item.q;

  const opts = document.createElement("div");
  opts.className = "options";

  item.options.forEach((text, j) => {
    const btn = document.createElement("button");
    btn.textContent = text;
    if (chosen !== null) {
      btn.disabled = true;
      if (j === item.answer) btn.classList.add("correct");
      else if (j === chosen) btn.classList.add("wrong");
    } else {
      btn.addEventListener("click", () => onChoose(j));
    }
    opts.appendChild(btn);
  });

  const explain = document.createElement("div");
  explain.className = "explain";
  explain.textContent = `💡 ${item.explain}`;
  if (chosen !== null) card.classList.add("done");

  card.append(num, q, opts, explain);
  return card;
}

function choose(i, j) {
  if (answers[i] !== null) return;
  answers[i] = j;
  if (j === currentQuiz[i].answer) score++;
  scoreEl.textContent = score;
}

// ---------- 목록형 ----------
function renderList() {
  list.innerHTML = "";
  currentQuiz.forEach((item, i) => {
    const card = makeQuestionCard(item, i, answers[i], j => {
      choose(i, j);
      card.replaceWith(makeQuestionCard(item, i, answers[i]));
    });
    list.appendChild(card);
  });
}

// ---------- 슬라이드형 ----------
// dir: "next"면 오른쪽에서, "prev"면 왼쪽에서 들어와요. 없으면 그대로.
function renderSlide(dir) {
  list.innerHTML = "";
  const total = currentQuiz.length;
  const item = currentQuiz[current];
  const answered = answers[current] !== null;

  // 진행 표시: Q2 / 5 + 점
  const progress = document.createElement("div");
  progress.className = "slide-progress";
  const count = document.createElement("span");
  count.textContent = `${current + 1} / ${total}`;
  const dots = document.createElement("div");
  dots.className = "slide-dots";
  currentQuiz.forEach((it, k) => {
    const dot = document.createElement("span");
    dot.className = "dot";
    if (answers[k] !== null) dot.classList.add(answers[k] === it.answer ? "correct" : "wrong");
    if (k === current) dot.classList.add("current");
    dots.appendChild(dot);
  });
  progress.append(count, dots);

  // 문제 카드
  const card = makeQuestionCard(item, current, answers[current], j => {
    choose(current, j);
    renderSlide();
  });
  if (dir) card.classList.add(dir === "prev" ? "slide-in-left" : "slide-in-right");

  // 이전 / 다음 버튼
  const nav = document.createElement("div");
  nav.className = "slide-nav";

  const prev = document.createElement("button");
  prev.className = "slide-btn";
  prev.textContent = "← 이전";
  prev.disabled = current === 0;
  prev.addEventListener("click", () => goPrev());

  const next = document.createElement("button");
  next.className = "slide-btn primary";
  next.textContent = current === total - 1 ? "결과 보기 🎉" : "다음 문제 →";
  next.disabled = !answered;
  next.addEventListener("click", () => goNext());

  nav.append(prev, next);
  list.append(progress, card, nav);

  // 문제를 풀었으면 '다음' 버튼에 초점 → Enter로 바로 넘어가요
  if (answered) next.focus();
}

function goNext() {
  if (answers[current] === null) return;
  if (current < currentQuiz.length - 1) {
    current++;
    renderSlide("next");
  } else {
    renderResult();
  }
}

function goPrev() {
  if (current > 0) {
    current--;
    renderSlide("prev");
  }
}

function renderResult() {
  current = currentQuiz.length;   // 결과 화면 표시
  const total = currentQuiz.length;
  const ratio = total ? score / total : 0;
  let emoji, msg;
  if (ratio === 1)       { emoji = "🌟"; msg = "완벽해요! 우주 박사님이네요."; }
  else if (ratio >= 0.6) { emoji = "🚀"; msg = "잘했어요! 조금만 더 하면 만점이에요."; }
  else                   { emoji = "🔭"; msg = "괜찮아요. 카드를 다시 읽고 도전해 봐요!"; }

  list.innerHTML = "";
  const box = document.createElement("div");
  box.className = "quiz-result slide-in-right";
  box.innerHTML = `
    <div class="result-emoji"></div>
    <div class="result-score"><b></b> / <span></span></div>
    <p class="result-msg"></p>
    <div class="slide-nav"></div>
  `;
  box.querySelector(".result-emoji").textContent = emoji;
  box.querySelector(".result-score b").textContent = score;
  box.querySelector(".result-score span").textContent = total;
  box.querySelector(".result-msg").textContent = msg;

  // ---------- 오답풀이: 틀린 문제마다 내 답 / 정답 / 해설 ----------
  const wrongIdx = currentQuiz
    .map((it, k) => (answers[k] !== it.answer ? k : -1))
    .filter(k => k >= 0);

  const review = document.createElement("div");
  review.className = "review";
  const reviewTitle = document.createElement("h4");
  reviewTitle.className = "review-title";
  reviewTitle.textContent = wrongIdx.length ? `📝 오답풀이 (${wrongIdx.length}문제)` : "📝 오답풀이";
  review.appendChild(reviewTitle);

  if (!wrongIdx.length) {
    const none = document.createElement("p");
    none.className = "review-none";
    none.textContent = "틀린 문제가 없어요. 모두 정답이에요! 🎉";
    review.appendChild(none);
  }

  wrongIdx.forEach(k => {
    const it = currentQuiz[k];
    const item = document.createElement("div");
    item.className = "review-item";

    const q = document.createElement("div");
    q.className = "review-q";
    q.textContent = `Q${k + 1}. ${it.q}`;

    const mine = document.createElement("div");
    mine.className = "review-row mine";
    mine.textContent = `✗ 내가 고른 답: ${answers[k] !== null ? it.options[answers[k]] : "안 풀었어요"}`;

    const right = document.createElement("div");
    right.className = "review-row right";
    right.textContent = `✓ 정답: ${it.options[it.answer]}`;

    const why = document.createElement("div");
    why.className = "review-why";
    why.textContent = `💡 ${it.explain}`;

    item.append(q, mine, right, why);
    review.appendChild(item);
  });
  box.insertBefore(review, box.querySelector(".slide-nav"));

  // ---------- 버튼 ----------
  const nav = box.querySelector(".slide-nav");
  if (wrongIdx.length) {
    const retryWrong = document.createElement("button");
    retryWrong.className = "slide-btn";
    retryWrong.textContent = "틀린 문제만 다시";
    const wrongItems = wrongIdx.map(k => currentQuiz[k]);
    const fullSet = currentQuiz.fullSet || currentQuiz;
    retryWrong.addEventListener("click", () => {
      render(wrongItems);
      currentQuiz.fullSet = fullSet;   // '다시 풀기'는 원래 전체 문제로 돌아가요
    });
    nav.appendChild(retryWrong);
  }

  const again = document.createElement("button");
  again.className = "slide-btn primary";
  again.textContent = "다시 풀기";
  again.addEventListener("click", () => render(currentQuiz.fullSet || currentQuiz));
  nav.appendChild(again);

  const dialog = list.closest("dialog");
  if (dialog) {
    const close = document.createElement("button");
    close.className = "slide-btn";
    close.textContent = "닫기";
    close.addEventListener("click", () => dialog.close());
    nav.prepend(close);
  }

  list.appendChild(box);
  again.focus();
}

// ---------- 그리기 ----------
// render(목록): 그 목록으로 바꿔서 그려요. render(): 지금 목록을 처음부터 다시 그려요.
function render(newList) {
  if (Array.isArray(newList)) currentQuiz = newList;
  score = 0;
  answers = currentQuiz.map(() => null);
  current = 0;
  scoreEl.textContent = score;
  totalEl.textContent = currentQuiz.length;

  if (isSlide && currentQuiz.length) renderSlide();
  else renderList();
}

function showLoadError(name) {
  currentQuiz = [];
  totalEl.textContent = 0;
  list.innerHTML = "";
  const box = document.createElement("div");
  box.className = "quiz-error";
  box.innerHTML =
    `문제 파일 <b></b>을 불러오지 못했어요.<br>` +
    `과학 폴더의 <b>실행.bat</b>을 한 번 더블클릭해서 열어 주세요. (새 CSV가 반영돼요)`;
  box.querySelector("b").textContent = `data/quiz-${name}.csv`;
  list.appendChild(box);
}

// 문제 목록 이름으로 CSV를 읽어 그려요 (예: openQuiz("venus"))
async function openQuiz(name) {
  list.innerHTML = '<div class="quiz-loading">문제를 불러오는 중…</div>';
  try {
    render(await loadQuiz(name));
  } catch (e) {
    showLoadError(name);
  }
}

if (resetBtn) resetBtn.addEventListener("click", () => render());

// 슬라이드형 키보드: 1~4 보기 고르기, → 다음, ← 이전
if (isSlide) {
  document.addEventListener("keydown", e => {
    const dialog = list.closest("dialog");
    if (dialog && !dialog.open) return;
    if (!dialog && document.querySelector("dialog[open]")) return;   // 다른 팝업이 열려 있으면 무시
    if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;   // 글자 입력 중에는 무시
    if (current >= currentQuiz.length) return;   // 결과 화면

    if (["1", "2", "3", "4"].includes(e.key) && answers[current] === null) {
      choose(current, Number(e.key) - 1);
      renderSlide();
    } else if (e.key === "ArrowRight") {
      goNext();
    } else if (e.key === "ArrowLeft") {
      goPrev();
    }
  });
}

// 처음부터 보여 줄 문제가 있으면 (예: 메인 사이드바 data-quiz="home") 바로 읽어요
if (list.dataset.quiz) openQuiz(list.dataset.quiz);
