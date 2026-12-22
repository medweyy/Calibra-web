// =========================================================
// Calibra Deboost — анимации главной страницы:
//   1. лестница рангов с птицей и калькулятор матчей
//   2. падающие перья на главной карточке
// =========================================================

// ---------- 1. Калькулятор спуска ----------

const MMR_PER_MATCH = 25; // примерно столько MMR снимают за поражение

// от верхней ступени к нижней: с какого MMR начинается ранг (примерно)
const RANKS = [
  { name: "Титан",     from: 5620 },
  { name: "Божество",  from: 4620 },
  { name: "Властелин", from: 3850 },
  { name: "Легенда",   from: 3080 },
  { name: "Герой",     from: 2310 },
  { name: "Рыцарь",    from: 1540 },
  { name: "Страж",     from: 770 },
  { name: "Рекрут",    from: 0 }
];

// номер ступени для данного MMR
function rankIndex(mmr) {
  return RANKS.findIndex(function (rank) { return mmr >= rank.from; });
}

// 1 поражение, 2 поражения, 5 поражений
function lossWord(n) {
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return "поражение";
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return "поражения";
  return "поражений";
}

const scene = document.getElementById("stairs");
const stairs = Array.from(scene.querySelectorAll(".stair"));
const stairBird = document.getElementById("stairBird");
const inputFrom = document.getElementById("mmrFrom");
const inputTo = document.getElementById("mmrTo");

let birdAt = rankIndex(+inputFrom.value);   // ступень, на которой птица
let birdGoal = birdAt;                      // ступень, куда она прыгает
let hopping = false;

// где стоять птице на ступени i (координаты внутри сцены)
function perch(i) {
  const box = scene.getBoundingClientRect();
  const step = stairs[i].getBoundingClientRect();
  const size = stairBird.offsetWidth;
  return {
    x: step.left - box.left + step.width / 2 - size / 2,
    y: step.top - box.top - size * 0.89   // 0.89: лапы чуть выше низа картинки
  };
}

function paintStairs() {
  const start = rankIndex(+inputFrom.value);
  stairs.forEach(function (stair, i) {
    stair.classList.toggle("is-here", i === birdAt);
    stair.classList.toggle("is-path", i >= start && i < birdAt);
  });
}

function placeBird() {
  const p = perch(birdAt);
  stairBird.style.transform = "translate(" + p.x + "px, " + p.y + "px)";
  paintStairs();
}

// один прыжок на соседнюю ступень, затем следующий, пока не дошли до цели
function hop() {
  if (birdAt === birdGoal) { hopping = false; return; }
  hopping = true;

  const next = birdAt + Math.sign(birdGoal - birdAt);
  const a = perch(birdAt), b = perch(next);
  const flip = next < birdAt ? -1 : 1;      // вверх по лестнице птица смотрит влево
  const began = performance.now();

  function frame(now) {
    const t = Math.min((now - began) / 300, 1);
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * 34;  // дуга прыжка
    const tilt = Math.sin(Math.PI * t) * 12;
    stairBird.style.transform =
      "translate(" + x + "px, " + y + "px) scaleX(" + flip + ") rotate(" + tilt + "deg)";
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      birdAt = next;
      placeBird();
      setTimeout(hop, 60);
    }
  }
  requestAnimationFrame(frame);
}

function sendBird(i) {
  birdGoal = i;
  if (!hopping) hop();
}

function updateNumbers() {
  const from = +inputFrom.value, to = +inputTo.value;
  const matches = Math.ceil((from - to) / MMR_PER_MATCH);
  document.getElementById("mmrFromValue").textContent = from;
  document.getElementById("mmrToValue").textContent = to;
  document.getElementById("mmrFromRank").textContent = RANKS[rankIndex(from)].name;
  document.getElementById("mmrToRank").textContent = RANKS[rankIndex(to)].name;
  document.getElementById("matchCount").textContent = matches;
  document.getElementById("matchWord").textContent = lossWord(matches);
  paintStairs();
}

// «Сейчас»: пока тянем — птица идёт на текущий ранг, отпустили — спускается к цели
inputFrom.addEventListener("input", function () {
  if (+inputTo.value >= +inputFrom.value) inputTo.value = +inputFrom.value - 50;
  updateNumbers();
  sendBird(rankIndex(+inputFrom.value));
});
inputFrom.addEventListener("change", function () {
  sendBird(rankIndex(+inputTo.value));
});

// «Хочу»: цель всегда ниже текущего рейтинга
inputTo.addEventListener("input", function () {
  if (+inputTo.value >= +inputFrom.value) inputTo.value = +inputFrom.value - 50;
  updateNumbers();
  sendBird(rankIndex(+inputTo.value));
});

updateNumbers();
placeBird();
// размер окна изменился — ступени сдвинулись, переставляем птицу
new ResizeObserver(function () { if (!hopping) placeBird(); }).observe(scene);

// первый спуск — когда лестница появилась на экране
const sceneObserver = new IntersectionObserver(function (entries) {
  if (entries[0].isIntersecting) {
    sceneObserver.disconnect();
    setTimeout(function () { sendBird(rankIndex(+inputTo.value)); }, 700);
  }
}, { threshold: 0.6 });
sceneObserver.observe(scene);


// ---------- 2. Перья ----------

const canvas = document.getElementById("feathers");
const ctx = canvas.getContext("2d");
const card = canvas.parentElement;
let width = 0, height = 0, featherFrame = null;
const mouse = { x: -999, y: -999 };

// контур пера длиной около 40px, стержень — отдельной линией
const VANE = new Path2D("M0 -20 C9 -12 9 6 1 15 L-1 15 C-9 6 -9 -10 0 -20 Z");
const SHAFT = new Path2D("M0 -14 L0 22");

const feathers = Array.from({ length: 16 }, function () {
  return {
    x: Math.random(), y: Math.random(),        // доли ширины и высоты карточки
    size: 0.5 + Math.random() * 0.8,
    phase: Math.random() * 6.28,
    vx: 0, vy: 0
  };
});

function resizeFeathers() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = card.clientWidth;
  height = card.clientHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawFeathers(now) {
  const time = now / 1000;
  const light = document.documentElement.classList.contains("light");
  ctx.clearRect(0, 0, width, height);

  feathers.forEach(function (f) {
    const sway = Math.sin(time * 0.9 + f.phase);
    let x = f.x * width, y = f.y * height;

    // курсор рядом — перо сдувает в сторону
    const dx = x - mouse.x, dy = y - mouse.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 130 && dist > 0) {
      f.vx += dx / dist * 0.35;
      f.vy += dy / dist * 0.35;
    }
    f.vx *= 0.95;
    f.vy *= 0.95;

    x += sway * 0.5 + f.vx;
    y += 0.3 + f.size * 0.3 + f.vy;
    if (y > height + 40) { y = -40; x = Math.random() * width; }
    f.x = x / width;
    f.y = y / height;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway * 0.7 + f.phase);
    ctx.scale(f.size, f.size);
    ctx.globalAlpha = 0.08 + f.size * 0.12;
    ctx.fillStyle = ctx.strokeStyle = light ? "#121212" : "#f2f2f2";
    ctx.fill(VANE);
    ctx.stroke(SHAFT);
    ctx.restore();
  });
  featherFrame = requestAnimationFrame(drawFeathers);
}

card.addEventListener("pointermove", function (event) {
  const box = card.getBoundingClientRect();
  mouse.x = event.clientX - box.left;
  mouse.y = event.clientY - box.top;
});
card.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });

new ResizeObserver(resizeFeathers).observe(card);
resizeFeathers();

// карточка уехала с экрана — не тратим процессор
new IntersectionObserver(function (entries) {
  cancelAnimationFrame(featherFrame);
  if (entries[0].isIntersecting) featherFrame = requestAnimationFrame(drawFeathers);
}).observe(card);
