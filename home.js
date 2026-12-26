// The rally: one ball that starts as the dot of the headline's question mark, bounces
// from [data-ball] to [data-ball] as the page scrolls, and lands as the dot of the t.
// Without JavaScript, or with reduced motion, both dots are simply drawn in place.
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

const ball = document.querySelector(".ball");
const marks = $$("[data-ball]");
const sections = $$("[data-tone]");
const me = document.querySelector("[data-me]");
const them = document.querySelector("[data-them]");
// Who wins each point on the way down. You were 8–8, and then you weren't.
const points = "1011010011010100111";
const tones = { white: "#fffaf5", orange: "#e25500" };

let stops = [];
let shown = scrollY;
let running = false;

function measure() {
  const max = document.documentElement.scrollHeight - innerHeight;
  stops = marks.map((el, i) => {
    const r = el.getBoundingClientRect();
    const y = r.top + scrollY + r.height / 2;
    const at = i === 0 ? 0 : clamp(y - innerHeight * (i === marks.length - 1 ? 0.35 : 0.55), 0, max);
    return { x: r.left + r.width / 2, y, size: r.width, at };
  });
}

function draw() {
  let i = stops.findIndex((s, n) => n > 0 && shown <= s.at);
  if (i < 0) i = stops.length - 1;
  const a = stops[i - 1], b = stops[i];
  const t = clamp((shown - a.at) / Math.max(1, b.at - a.at), 0, 1);
  const mix = (from, to) => from + (to - from) * t;
  // Up and over: highest between two stops, on the table at each.
  const lift = Math.sin(Math.PI * t) * Math.min(innerHeight * 0.3, 260);
  const size = mix(a.size, b.size);
  const x = mix(a.x, b.x);
  // `shown` trails the scroll a little; the first and last stops must not.
  const resting = t === 0 || t === 1;
  const y = mix(a.y, b.y) - lift - (resting ? scrollY : shown);
  ball.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px) scale(${size / 100})`;

  const over = sections.find((s) => {
    const r = s.getBoundingClientRect();
    return y >= r.top && y < r.bottom;
  });
  if (over) ball.style.backgroundColor = tones[over.dataset.tone];

  const played = Math.round(clamp(shown / Math.max(1, stops.at(-1).at), 0, 1) * points.length);
  const mine = points.slice(0, played).replaceAll("0", "").length;
  me.textContent = mine;
  them.textContent = played - mine;
}

function tick() {
  const gap = scrollY - shown;
  shown = Math.abs(gap) < 0.5 ? scrollY : shown + gap * 0.22;
  draw();
  running = shown !== scrollY;
  if (running) requestAnimationFrame(tick);
}
function wake() {
  if (running) return;
  running = true;
  requestAnimationFrame(tick);
}

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const start = () => { measure(); shown = scrollY; draw(); };
  document.fonts.ready.then(() => { start(); document.documentElement.classList.add("live"); });
  addEventListener("scroll", wake, { passive: true });
  // Opening an answer, a late font or a rotated phone all move the stops.
  new ResizeObserver(start).observe(document.body);
}

// Logging a match: the phone shows the step being read.
const screens = $$(".log-stage img");
const steps = $$(".steps li");
const line = () => innerHeight * (matchMedia("(max-width: 820px)").matches ? 0.8 : 0.5);
function read() {
  const reached = steps.filter((s) => s.getBoundingClientRect().top < line()).length;
  screens.forEach((img, i) => img.classList.toggle("on", i === Math.max(0, reached - 1)));
}
addEventListener("scroll", read, { passive: true });
read();

// The shelf's arrows, for those without a trackpad.
const shelf = document.querySelector(".shelf");
const arrows = $$(".arrows button");
const settle = () => {
  arrows[0].disabled = shelf.scrollLeft < 8;
  arrows[1].disabled = shelf.scrollLeft > shelf.scrollWidth - shelf.clientWidth - 8;
};
arrows.forEach((b) => b.addEventListener("click", () => {
  shelf.scrollBy({ left: b.dataset.dir * shelf.clientWidth * 0.6, behavior: "smooth" });
}));
shelf.addEventListener("scroll", settle, { passive: true });
settle();
