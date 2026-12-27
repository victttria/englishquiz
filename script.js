// ====== НАСТРОЙКИ ======
const QUESTIONS_PER_ROUND = 10;
const TIME_PER_QUESTION = 10;
const POINTS_CORRECT = 10;

// ====== СОСТОЯНИЕ ======
let queue = [];
let current = null;
let score = 0;
let correctCount = 0;
let answered = false;
let timerInterval = null;
let timeLeft = 0;
let isPaused = false;
let history = [];

// ====== ЭЛЕМЕНТЫ ======
const startScreen = document.getElementById("startScreen");
const quizScreen = document.getElementById("quizScreen");
const resultScreen = document.getElementById("resultScreen");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const pauseBtn = document.getElementById("pauseBtn");
const exitBtn = document.getElementById("exitBtn");
const questionEl = document.getElementById("question");
const answersEl = document.getElementById("answers");
const progressEl = document.getElementById("progress");
const scoreEl = document.getElementById("score");
const timerFill = document.getElementById("timerFill");
const finalScoreEl = document.getElementById("finalScore");
const resultDetailsEl = document.getElementById("resultDetails");
const reviewListEl = document.getElementById("reviewList");

// ====== СТАТИСТИКА ======
function loadStats() {
  try {
    return JSON.parse(localStorage.getItem("quizStats")) || {
      games: 0, bestScore: 0, totalCorrect: 0, totalQuestions: 0
    };
  } catch {
    return { games: 0, bestScore: 0, totalCorrect: 0, totalQuestions: 0 };
  }
}

function saveStats(stats) {
  localStorage.setItem("quizStats", JSON.stringify(stats));
}

function updateStatsUI() {
  const stats = loadStats();
  const g = document.getElementById("statGames");
  const b = document.getElementById("statBest");
  const tc = document.getElementById("statTotalCorrect");
  const acc = document.getElementById("statAccuracy");
  if (!g || !b || !tc || !acc) return;

  g.textContent = stats.games;
  b.textContent = stats.bestScore;
  tc.textContent = stats.totalCorrect;
  acc.textContent = (stats.totalQuestions > 0
    ? Math.round((stats.totalCorrect / stats.totalQuestions) * 100)
    : 0) + "%";
}

// ====== ВСПОМОГАТЕЛЬНОЕ ======
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ====== СЛОВАРЬ ======
function renderDictionary() {
  const list = document.getElementById("dictionaryList");
  if (!list) return;
  list.innerHTML = "";
  WORDS.forEach(w => {
    const div = document.createElement("div");
    div.className = "dict-item";
    div.innerHTML = `<span class="en">${w.en}</span><span class="ru">${w.ru}</span>`;
    list.appendChild(div);
  });
}

// ====== ВКЛАДКИ ======
function initTabs() {
  document.querySelectorAll(".tab").forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
      tab.classList.add("active");
      const content = document.getElementById("tab-" + tab.dataset.tab);
      if (content) content.classList.add("active");
    };
  });
}

// ====== СТАРТ РАУНДА ======
function startRound() {
  const picked = shuffle(WORDS).slice(0, QUESTIONS_PER_ROUND);

  queue = picked.map(word => {
    const direction = Math.random() < 0.5 ? "en->ru" : "ru->en";
    return {
      word,
      direction,
      question: direction === "en->ru" ? word.en : word.ru,
      correctAnswer: direction === "en->ru" ? word.ru : word.en
    };
  });

  score = 0;
  correctCount = 0;
  isPaused = false;
  answered = false;
  history = [];
  pauseBtn.textContent = "⏸ Пауза";
  pauseBtn.disabled = false;
  if (exitBtn) exitBtn.disabled = false;

  startScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  quizScreen.classList.remove("hidden");

  nextQuestion();
}

function nextQuestion() {if (queue.length === 0) {
    endRound();
    return;
  }

  answered = false;
  isPaused = false;
  pauseBtn.textContent = "⏸ Пауза";
  pauseBtn.disabled = false;
  current = queue.shift();

  const qNumber = QUESTIONS_PER_ROUND - queue.length;
  progressEl.textContent = `Вопрос ${qNumber} / ${QUESTIONS_PER_ROUND}`;
  scoreEl.textContent = `Баллы: ${score}`;
  questionEl.textContent = current.question;

  const allOptions = WORDS
    .map(w => current.direction === "en->ru" ? w.ru : w.en)
    .filter(opt => opt !== current.correctAnswer);

  const wrongOptions = shuffle(allOptions).slice(0, 3);
  const options = shuffle([current.correctAnswer, ...wrongOptions]);

  answersEl.innerHTML = "";
  options.forEach(opt => {
    const btn = document.createElement("button");
    btn.className = "answer";
    btn.textContent = opt;
    btn.onclick = () => handleAnswer(btn, opt);
    answersEl.appendChild(btn);
  });

  startTimer();
}

function startTimer() {
  timeLeft = TIME_PER_QUESTION;
  timerFill.style.width = "100%";

  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (isPaused || answered) return;
    timeLeft -= 0.1;
    const percent = Math.max(0, (timeLeft / TIME_PER_QUESTION) * 100);
    timerFill.style.width = percent + "%";

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      if (!answered) handleTimeout();
    }
  }, 100);
}

pauseBtn.onclick = () => {
  if (answered) return;
  isPaused = !isPaused;
  pauseBtn.textContent = isPaused ? "▶ Продолжить" : "⏸ Пауза";

  const buttons = answersEl.querySelectorAll(".answer");
  buttons.forEach(b => {
    b.disabled = isPaused;
    if (isPaused) b.classList.add("disabled");
    else b.classList.remove("disabled");
  });
};

if (exitBtn) {
  exitBtn.onclick = () => {
    clearInterval(timerInterval);
    isPaused = false;
    answered = true;
    queue = [];
    history = [];

    quizScreen.classList.add("hidden");
    resultScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");

    pauseBtn.textContent = "⏸ Пауза";
    pauseBtn.disabled = false;
  };
}

function handleAnswer(btn, chosen) {
  if (answered || isPaused) return;
  answered = true;
  clearInterval(timerInterval);

  const buttons = answersEl.querySelectorAll(".answer");
  buttons.forEach(b => {
    b.classList.add("disabled");
    b.disabled = true;
  });

  const isCorrect = chosen === current.correctAnswer;

  if (isCorrect) {
    btn.classList.add("correct");
    correctCount++;
    const speedBonus = Math.round(timeLeft * 2);
    score += POINTS_CORRECT + speedBonus;
    scoreEl.textContent = `Баллы: ${score}`;
  } else {
    btn.classList.add("wrong");
    buttons.forEach(b => {
      if (b.textContent === current.correctAnswer) b.classList.add("correct");
    });
  }

  history.push({
    question: current.question,
    correctAnswer: current.correctAnswer,
    chosen: chosen,
    isCorrect: isCorrect,
    timeout: false
  });

  pauseBtn.disabled = true;
  setTimeout(nextQuestion, 1200);
}

function handleTimeout() {
  answered = true;
  isPaused = false;
  pauseBtn.disabled = true;

  const buttons = answersEl.querySelectorAll(".answer");
  buttons.forEach(b => {
    b.classList.add("disabled");
    b.disabled = true;
    if (b.textContent === current.correctAnswer) b.classList.add("correct");
  });

  history.push({
    question: current.question,
    correctAnswer: current.correctAnswer,
    chosen: null,
    isCorrect: false,
    timeout: true
  });

  setTimeout(nextQuestion, 1200);
}

function endRound() {
  quizScreen.classList.add("hidden");
  resultScreen.classList.remove("hidden");

  finalScoreEl.textContent = score;
  resultDetailsEl.textContent =
    `Правильных ответов: ${correctCount} из ${QUESTIONS_PER_ROUND}`;

  renderReview();

  const stats = loadStats();
  stats.games += 1;
  stats.totalCorrect += correctCount;
  stats.totalQuestions += QUESTIONS_PER_ROUND;
  if (score > stats.bestScore) stats.bestScore = score;saveStats(stats);
  updateStatsUI();
}

function renderReview() {
  if (!reviewListEl) return;
  reviewListEl.innerHTML = "";

  history.forEach((item, i) => {
    const div = document.createElement("div");
    div.className = "review-item " + (item.isCorrect ? "review-correct" : "review-wrong");

    let userAnswer;
    if (item.timeout) userAnswer = "⏰ Время вышло";
    else if (item.isCorrect) userAnswer = `✅ ${item.chosen}`;
    else userAnswer = `❌ ${item.chosen}`;

    div.innerHTML = `
      <div class="review-question">${i + 1}. ${item.question}</div>
      <div class="review-answer">Ваш ответ: ${userAnswer}</div>
      <div class="review-correct">Правильно: ${item.correctAnswer}</div>
    `;
    reviewListEl.appendChild(div);
  });
}

// ====== КНОПКИ ======
startBtn.onclick = startRound;
restartBtn.onclick = startRound;

const resetBtn = document.getElementById("resetStatsBtn");
if (resetBtn) {
  resetBtn.onclick = () => {
    if (confirm("Точно сбросить статистику?")) {
      saveStats({ games: 0, bestScore: 0, totalCorrect: 0, totalQuestions: 0 });
      updateStatsUI();
    }
  };
}

// ====== ИНИЦИАЛИЗАЦИЯ ======
initTabs();
renderDictionary();
updateStatsUI();