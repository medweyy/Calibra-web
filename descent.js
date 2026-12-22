const MMR_PER_MATCH = 25;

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

function rankIndex(mmr) {
  return RANKS.findIndex(function (rank) { return mmr >= rank.from; });
}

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

let birdAt = rankIndex(+inputFrom.value);
let birdGoal = birdAt;
let hopping = false;

function perch(i) {
  const box = scene.getBoundingClientRect();
  const step = stairs[i].getBoundingClientRect();
  const size = stairBird.offsetWidth;
  return {
    x: step.left - box.left + step.width / 2 - size / 2,
    y: step.top - box.top - size * 0.89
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

function hop() {
  if (birdAt === birdGoal) { hopping = false; return; }
  hopping = true;

  const next = birdAt + Math.sign(birdGoal - birdAt);
  const a = perch(birdAt), b = perch(next);
  const flip = next < birdAt ? -1 : 1;
  const began = performance.now();

  function frame(now) {
    const t = Math.min((now - began) / 300, 1);
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * 34;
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

inputFrom.addEventListener("input", function () {
  if (+inputTo.value >= +inputFrom.value) inputTo.value = +inputFrom.value - 50;
  updateNumbers();
  sendBird(rankIndex(+inputFrom.value));
});
inputFrom.addEventListener("change", function () {
  sendBird(rankIndex(+inputTo.value));
});

inputTo.addEventListener("input", function () {
  if (+inputTo.value >= +inputFrom.value) inputTo.value = +inputFrom.value - 50;
  updateNumbers();
  sendBird(rankIndex(+inputTo.value));
});

updateNumbers();
placeBird();
new ResizeObserver(function () { if (!hopping) placeBird(); }).observe(scene);

const sceneObserver = new IntersectionObserver(function (entries) {
  if (entries[0].isIntersecting) {
    sceneObserver.disconnect();
    setTimeout(function () { sendBird(rankIndex(+inputTo.value)); }, 700);
  }
}, { threshold: 0.6 });
sceneObserver.observe(scene);

const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
const card = canvas.parentElement;
let width = 0, height = 0, snowFrame = null;
const mouse = { x: -999, y: -999 };

const FLAKE = new Path2D();
for (let i = 0; i < 6; i++) {
  const arm = new Path2D("M0 0 V-20 M0 -8 L-5 -13 M0 -8 L5 -13 M0 -14 L-4 -18 M0 -14 L4 -18");
  FLAKE.addPath(arm, new DOMMatrix().rotate(i * 60));
}

const flakes = Array.from({ length: 40 }, function () {
  return {
    x: Math.random(), y: Math.random(),
    size: 0.15 + Math.random() ** 2 * 0.75,
    phase: Math.random() * 6.28,
    spin: (Math.random() - 0.5) * 0.6,
    vx: 0, vy: 0
  };
});

function resizeSnow() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = card.clientWidth;
  height = card.clientHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawSnow(now) {
  const time = now / 1000;
  const light = document.documentElement.classList.contains("light");
  ctx.clearRect(0, 0, width, height);

  flakes.forEach(function (f) {
    const sway = Math.sin(time * 0.9 + f.phase);
    let x = f.x * width, y = f.y * height;

    const dx = x - mouse.x, dy = y - mouse.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 130 && dist > 0) {
      f.vx += dx / dist * 0.35;
      f.vy += dy / dist * 0.35;
    }
    f.vx *= 0.95;
    f.vy *= 0.95;

    x += sway * 0.5 + f.vx;
    y += 0.3 + f.size * 0.6 + f.vy;
    if (y > height + 40) { y = -40; x = Math.random() * width; }
    f.x = x / width;
    f.y = y / height;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(f.phase + time * f.spin);
    ctx.scale(f.size, f.size);
    ctx.globalAlpha = 0.2 + f.size * 0.25;
    ctx.lineWidth = 1.4 / Math.sqrt(f.size);
    ctx.lineCap = "round";
    ctx.strokeStyle = light ? "#121212" : "#f2f2f2";
    ctx.stroke(FLAKE);
    ctx.restore();
  });
  snowFrame = requestAnimationFrame(drawSnow);
}

card.addEventListener("pointermove", function (event) {
  const box = card.getBoundingClientRect();
  mouse.x = event.clientX - box.left;
  mouse.y = event.clientY - box.top;
});
card.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });

new ResizeObserver(resizeSnow).observe(card);
resizeSnow();

new IntersectionObserver(function (entries) {
  cancelAnimationFrame(snowFrame);
  if (entries[0].isIntersecting) snowFrame = requestAnimationFrame(drawSnow);
}).observe(card);
