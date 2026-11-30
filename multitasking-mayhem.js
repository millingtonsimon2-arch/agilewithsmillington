const $ = id => document.getElementById(id);
let round = 0, level = 1, order = [], task = 0, streams = {}, started = 0, timer = null;
let correct = 0, attempts = 0, results = {}, locked = false, total = 0, activeKeys = [], recipes = {};

const definitions = {
  numbers: { name: "Number patterns", desc: "Find one clear rule and continue the sequence" },
  shapes: { name: "Shape patterns", desc: "Spot a repeating pattern of shapes" },
  maths: { name: "Maths patterns", desc: "Continue a straightforward calculation sequence" },
  colours: { name: "Colour sequences", desc: "Spot the repeating colour pattern" },
  confusion: { name: "Colour Confusion", desc: "Choose the colour named by the word, not its ink colour" },
  logic: { name: "Logic & reasoning", desc: "Continue a simple letter sequence" }
};
const levelInfo = {
  1: { keys: ["numbers", "shapes"], tasks: 8, desc: "Two activities · 8 tasks · A gentle introduction to switching and batching" },
  2: { keys: ["numbers", "shapes", "maths"], tasks: 12, desc: "Three activities · 12 tasks · Introduces calculation patterns" },
  3: { keys: ["numbers", "shapes", "maths", "colours"], tasks: 16, desc: "Four activities · 16 tasks · Adds visual colour sequences" },
  4: { keys: ["numbers", "shapes", "maths", "colours", "confusion"], tasks: 20, desc: "Five activities · 20 tasks · Adds Colour Confusion" },
  5: { keys: ["numbers", "shapes", "maths", "colours", "confusion", "logic"], tasks: 24, desc: "Six activities · 24 tasks · The full challenge, including logic and reasoning" }
};
const fmt = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];

function fourOptions(answer, candidates) {
  const answerText = String(answer);
  const unique = [...new Set(candidates.map(String).filter(v => v !== answerText))];
  while (unique.length < 3) {
    const n = Number(answerText);
    const candidate = Number.isFinite(n) ? String(n + (unique.length + 2) * (n < 10 ? 2 : 5)) : `Option ${unique.length + 1}`;
    if (candidate !== answerText && !unique.includes(candidate)) unique.push(candidate);
  }
  return shuffle([answerText, ...unique.slice(0, 3)]);
}

function chooseRecipes() {
  const r = {};
  activeKeys.forEach(key => {
    if (key === "numbers") r[key] = { type: pick(["add", "subtract", "multiply"]), step: pick([2, 3, 4, 5, 6]), factor: pick([2, 3]) };
    if (key === "shapes") r[key] = { type: pick(["AB", "ABC", "AABB", "ABCD"]) };
    if (key === "maths") r[key] = { type: "timesTable", multiplier: pick([2, 3, 4, 5, 6]) };
    if (key === "colours") r[key] = { type: pick(["AB", "ABC", "AABB"]) };
    if (key === "logic") r[key] = { type: "letters", step: pick([1, 2, 3]) };
  });
  return r;
}

function numericChoices(answer, gap) {
  const a = Number(answer);
  return fourOptions(a, [a + gap, a - gap, a + gap * 2, a - gap * 2, a + 1, a + 3]);
}

function makeNumbers(recipe) {
  const { type, step, factor } = recipe;
  let start = type === "subtract" ? 70 + Math.floor(Math.random() * 30) : Math.floor(Math.random() * 8) + 2;
  const values = [start];
  for (let i = 0; i < 8; i++) {
    const previous = values[values.length - 1];
    values.push(type === "add" ? previous + step : type === "subtract" ? previous - step : previous * factor);
  }
  return {
    index: 0,
    display: i => values.slice(i, i + 5).join("     "),
    answer: i => values[i + 5],
    options: i => numericChoices(values[i + 5], type === "multiply" ? Math.max(3, Math.floor(values[i + 5] / 4)) : step)
  };
}

const shapePool = ["○", "▲", "□", "◆", "●", "△", "◇", "■", "⬟", "✦"];
function makeShapes(recipe) {
  const symbols = shuffle(shapePool).slice(0, recipe.type === "ABC" ? 3 : recipe.type === "ABCD" ? 4 : 2);
  const pattern = recipe.type === "AB" ? [0, 1] : recipe.type === "ABC" ? [0, 1, 2] : recipe.type === "AABB" ? [0, 0, 1, 1] : [0, 1, 2, 3];
  const values = Array.from({ length: 9 }, (_, i) => symbols[pattern[i % pattern.length]]);
  return {
    index: 0,
    display: i => values.slice(i, i + 5).join("     "),
    answer: i => values[i + 5],
    options: i => shuffle([values[i + 5], ...shuffle(shapePool.filter(s => s !== values[i + 5])).slice(0, 3)])
  };
}

function makeMaths(recipe) {
  const { multiplier } = recipe;
  const start = pick([1, 2, 3, 4]);
  const values = Array.from({ length: 9 }, (_, i) => (start + i) * multiplier);
  return {
    index: 0,
    display: i => values.slice(i, i + 5).map((v, j) => `${start + i + j} × ${multiplier}`).join("     "),
    answer: i => values[i + 5],
    options: i => numericChoices(values[i + 5], multiplier)
  };
}

const palette = [
  { name: "Red", hex: "#e34b4b" }, { name: "Blue", hex: "#3478d4" },
  { name: "Green", hex: "#24a36a" }, { name: "Yellow", hex: "#e0ad24" },
  { name: "Purple", hex: "#8c58c8" }, { name: "Orange", hex: "#e77b28" }
];
function makeColours(recipe) {
  const count = recipe.type === "ABC" ? 3 : 2;
  const chosen = shuffle(palette).slice(0, count);
  const pattern = recipe.type === "AB" ? [0, 1] : recipe.type === "ABC" ? [0, 1, 2] : [0, 0, 1, 1];
  const values = Array.from({ length: 9 }, (_, i) => chosen[pattern[i % pattern.length]]);
  const dots = arr => arr.map(c => `<span class="colour-dot" style="background:${c.hex}" aria-label="${c.name}" title="${c.name}"></span>`).join(" ");
  return {
    index: 0,
    display: i => dots(values.slice(i, i + 5)),
    answer: i => values[i + 5].name,
    options: i => shuffle([values[i + 5].name, ...shuffle(palette.filter(c => c.name !== values[i + 5].name)).slice(0, 3).map(c => c.name)])
  };
}

function makeConfusion() {
  const word = pick(palette).name.toUpperCase();
  const ink = pick(palette.filter(c => c.name.toUpperCase() !== word));
  return {
    special: true,
    answer: word,
    display: () => `<span style="color:${ink.hex};font-size:clamp(30px,7vw,54px)">${word}</span>`,
    options: () => shuffle([word, ...shuffle(palette.filter(c => c.name.toUpperCase() !== word)).slice(0, 3).map(c => c.name.toUpperCase())])
  };
}

function makeLogic(recipe) {
  const maxStart = 25 - 8 * recipe.step;
  const start = Math.floor(Math.random() * (maxStart + 1));
  const values = Array.from({ length: 9 }, (_, i) => String.fromCharCode(65 + start + i * recipe.step));
  return {
    index: 0,
    display: i => values.slice(i, i + 5).join("     "),
    answer: i => values[i + 5],
    options: i => shuffle([values[i + 5], ...shuffle("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").filter(v => v !== values[i + 5])).slice(0, 3)])
  };
}

const makers = { numbers: makeNumbers, shapes: makeShapes, maths: makeMaths, colours: makeColours, confusion: makeConfusion, logic: makeLogic };
function buildStreams() {
  const streamsForRound = {};
  activeKeys.forEach(key => { streamsForRound[key] = makers[key](recipes[key]); });
  return streamsForRound;
}

function updatePreview() {
  level = Number($("level-select").value);
  const info = levelInfo[level];
  $("level-description").textContent = info.desc;
  $("activity-preview").innerHTML = info.keys.map((key, i) => `<div class="activity-card"><span>${String(i + 1).padStart(2, "0")}</span><h3>${definitions[key].name}</h3><p>${definitions[key].desc}</p></div>`).join("");
  $("start").textContent = `Start Level ${level} · Switching round`;
}

function begin(r) {
  round = r; task = 0; correct = 0; attempts = 0; locked = false;
  activeKeys = levelInfo[level].keys;
  total = levelInfo[level].tasks;
  if (r === 0) recipes = chooseRecipes();
  streams = buildStreams();
  order = r === 0 ? Array.from({ length: 4 }, () => activeKeys).flat() : activeKeys.flatMap(key => Array(4).fill(key));
  started = Date.now(); clearInterval(timer);
  timer = setInterval(() => { $("clock").textContent = fmt(Math.floor((Date.now() - started) / 1000)); }, 250);
  ["intro", "round-result", "final-result"].forEach(id => $(id).classList.add("hidden"));
  $("game").classList.remove("hidden");
  $("counter").textContent = `Task 1 of ${total}`; $("clock").textContent = "00:00";
  render();
}

function render() {
  if (task >= total) { finish(); return; }
  locked = false;
  const key = order[task], stream = streams[key], index = stream.index || 0;
  $("counter").textContent = `Task ${task + 1} of ${total}`;
  $("progress").style.width = (task / total * 100) + "%";
  $("activity-label").textContent = definitions[key].name;
  $("round-label").textContent = `Round ${round + 1} · ${round === 0 ? "Switching" : "Batching"}`;
  $("task-title").textContent = key === "confusion" ? "Which colour is the word?" : "Continue the pattern";
  $("task-instruction").textContent = key === "confusion" ? "Ignore the ink colour. Choose the colour named by the word." : key === "maths" ? "Which number completes the next calculation?" : key === "colours" ? "Which colour comes next?" : key === "logic" ? "Which letter comes next?" : "Study the five items, then choose what comes next.";
  $("pattern").innerHTML = stream.special ? stream.display() : stream.display(index);
  const missing = document.querySelector(".missing");
  if (missing) missing.classList.toggle("hidden", !!stream.special);
  $("choices").innerHTML = ""; $("feedback").textContent = ""; $("feedback").className = "game-feedback";
  const options = stream.options(stream.special ? undefined : index);
  options.forEach(value => {
    const button = document.createElement("button");
    button.className = "choice"; button.type = "button"; button.textContent = value;
    button.addEventListener("click", () => choose(String(value), button));
    $("choices").appendChild(button);
  });
}

function choose(value, button) {
  if (locked) return;
  locked = true; attempts++;
  const key = order[task], stream = streams[key], index = stream.index || 0;
  const expected = String(stream.special ? stream.answer : stream.answer(index));
  const isCorrect = value === expected;
  if (isCorrect) correct++;
  [...$("choices").children].forEach(choice => {
    choice.disabled = true;
    if (choice.textContent === expected) choice.classList.add("correct");
  });
  if (!isCorrect) button.classList.add("wrong");
  $("feedback").textContent = isCorrect ? "Correct — nice work" : `Not quite — the answer was ${expected}`;
  $("feedback").className = "game-feedback " + (isCorrect ? "good" : "bad");
  if (!stream.special) stream.index++;
  setTimeout(() => { task++; render(); }, 700);
}

function finish() {
  clearInterval(timer);
  const seconds = Math.floor((Date.now() - started) / 1000), accuracy = attempts ? Math.round(correct / attempts * 100) : 0;
  results[round] = { seconds, correct, attempts, accuracy };
  $("game").classList.add("hidden"); $("round-result").classList.remove("hidden");
  $("round-heading").textContent = (round === 0 ? "Switching" : "Batching") + " round complete";
  $("round-message").textContent = "Take a moment to think about how that round felt, as well as your time and accuracy";
  $("round-time").textContent = fmt(seconds); $("round-accuracy").textContent = accuracy + "%";
  $("round-correct").textContent = `${correct} / ${total}`; $("round-tasks").textContent = `${total} / ${total}`;
  if (round === 1) { $("round-result").classList.add("hidden"); showFinal(); }
}

function showFinal() {
  $("final-result").classList.remove("hidden");
  $("switch-time").textContent = fmt(results[0].seconds);
  $("switch-accuracy").textContent = `${results[0].correct} / ${total} correct · ${results[0].accuracy}% accuracy`;
  $("batch-time").textContent = fmt(results[1].seconds);
  $("batch-accuracy").textContent = `${results[1].correct} / ${total} correct · ${results[1].accuracy}% accuracy`;
}

$("level-select").addEventListener("change", updatePreview);
$("start").addEventListener("click", () => begin(0));
$("next-round").addEventListener("click", () => begin(1));
$("play-again").addEventListener("click", () => { results = {}; $("final-result").classList.add("hidden"); $("intro").classList.remove("hidden"); updatePreview(); });
updatePreview();
