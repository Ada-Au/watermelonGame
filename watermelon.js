const pile = document.querySelector(".watermelon-pile");
const container = document.querySelector(".watermelon-container");
const targetEl = document.querySelector(".target-num");
const completeBtn = document.querySelector(".complete-btn");
const stageSelectEl = document.querySelector(".stage-select");
const endSceneEl = document.querySelector(".end-scene");

const MOVE_MS = 400;
const FEEDBACK_MS = 1000;
const SPEECH_LANG = "zh-TW";
const items = [];
let remaining = [];
let target = 0;
let locked = true;
let skipCount = 0;
let topZ = 10;
let currentStage = 0;
let speechToken = 0;

for (let i = 0; i < 20; i++) {
  const slot = document.createElement("div");
  slot.className = "slot";
  slot.innerHTML = `<span>${i}</span>`;
  container.append(slot);

  const cell = document.createElement("div");
  cell.className = "pile-cell";
  pile.append(cell);

  const watermelon = document.createElement("button");
  watermelon.type = "button";
  watermelon.className = "watermelon";
  watermelon.setAttribute("aria-label", "Watermelon " + i);
  watermelon.innerHTML = `<img src="watermelon.png" alt="" />`;
  document.body.append(watermelon);

  const item = { watermelon, slot, cell, picked: false };
  items.push(item);
  watermelon.addEventListener("click", () => pick(item));
}

container.lastElementChild.insertAdjacentHTML(
  "beforeend",
  '<span class="last-tick-label">20</span>'
);

updateCounter();
placeAll(false);
requestAnimationFrame(() => placeAll(false));
window.addEventListener("load", () => placeAll(false));
window.addEventListener("resize", () => placeAll(false));
showStageSelect();

stageSelectEl.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-stage]");
  if (!button) return;
  startStage(Number(button.dataset.stage));
});

endSceneEl.querySelector(".try-again").addEventListener("click", () => {
  startStage(currentStage);
});

endSceneEl.querySelector(".pick-stage").addEventListener("click", () => {
  showStageSelect();
});

completeBtn.addEventListener("click", submitCount);

function chineseVoice() {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  return (
    voices.find((voice) => voice.lang === "zh-TW") ||
    voices.find((voice) => voice.lang === "zh-HK") ||
    voices.find((voice) => voice.lang.toLowerCase().startsWith("zh"))
  );
}

function stopSpeech() {
  speechToken += 1;
  window.speechSynthesis?.cancel();
}

function speak(text, onDone) {
  const token = ++speechToken;
  let finished = false;
  const finish = () => {
    if (finished || token !== speechToken) return;
    finished = true;
    onDone?.();
  };

  if (!window.speechSynthesis || !text) {
    finish();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LANG;
  const voice = chineseVoice();
  if (voice) utterance.voice = voice;
  utterance.onend = finish;
  utterance.onerror = finish;
  window.setTimeout(() => {
    if (token !== speechToken) return;
    window.speechSynthesis.speak(utterance);
  }, 40);
  window.setTimeout(finish, 800 + text.length * 450);
}

function primeSpeech() {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.getVoices();
  const warm = new SpeechSynthesisUtterance(" ");
  warm.volume = 0;
  window.speechSynthesis.speak(warm);
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function roundTargets() {
  return shuffle(Array.from({ length: 20 }, (_, i) => i + 1)).slice(0, 2);
}

function hideOverlays() {
  stageSelectEl.hidden = true;
  endSceneEl.hidden = true;
}

function setCompleteVisible(visible) {
  completeBtn.hidden = !visible;
}

function showStageSelect() {
  locked = true;
  remaining = [];
  currentStage = 0;
  stopSpeech();
  document.body.classList.remove("stage-2");
  setCompleteVisible(false);
  targetEl.textContent = "";
  resetPile(false);
  hideOverlays();
  stageSelectEl.hidden = false;
}

function showEndScene() {
  locked = true;
  setCompleteVisible(false);
  targetEl.textContent = "全部完成";
  hideOverlays();
  endSceneEl.hidden = false;
}

function startStage(stage) {
  currentStage = stage;
  document.body.classList.toggle("stage-2", stage === 2);
  remaining = roundTargets();
  primeSpeech();
  placeAll(false);
  hideOverlays();
  startRound();
}

function pileBox(cell) {
  const rect = cell.getBoundingClientRect();
  const size = Math.min(rect.width, rect.height);
  return {
    left: rect.left + (rect.width - size) / 2,
    top: rect.top + (rect.height - size) / 2,
    size,
  };
}

function slotBox(slot) {
  const rect = slot.getBoundingClientRect();
  return {
    left: rect.left,
    top: rect.bottom - rect.width,
    size: rect.width,
  };
}

function applyBox(watermelon, box, animate) {
  const origin = document.body.getBoundingClientRect();
  if (!animate) watermelon.classList.add("no-move");
  watermelon.style.left = box.left - origin.left + "px";
  watermelon.style.top = box.top - origin.top + "px";
  watermelon.style.width = box.size + "px";
  watermelon.style.height = box.size + "px";
  if (!animate) {
    void watermelon.offsetWidth;
    watermelon.classList.remove("no-move");
  }
}

function placeItem(item, animate) {
  applyBox(
    item.watermelon,
    item.picked ? slotBox(item.slot) : pileBox(item.cell),
    animate
  );
  item.watermelon.classList.toggle("picked", item.picked);
}

function placeAll(animate) {
  for (const item of items) placeItem(item, animate);
}

function bringToFront(watermelon) {
  topZ += 1;
  watermelon.classList.add("moving");
  watermelon.style.zIndex = String(topZ);
  window.setTimeout(() => {
    watermelon.classList.remove("moving");
    watermelon.style.zIndex = "";
  }, MOVE_MS);
}

function nextItem() {
  return items.find((item) => !item.picked);
}

function clearHint() {
  for (const item of items) item.watermelon.classList.remove("hint");
}

function showHint() {
  clearHint();
  const next = nextItem();
  if (next) next.watermelon.classList.add("hint");
}

function pick(item) {
  if (locked || item.picked) return;
  if (item !== nextItem()) {
    skipCount += 1;
    if (skipCount >= 2) showHint();
    return;
  }
  skipCount = 0;
  clearHint();
  item.picked = true;
  updateCounter();
  bringToFront(item.watermelon);
  placeItem(item, true);
  if (currentStage === 1) {
    const n = pickedCount();
    if (n === target) {
      locked = true;
      speak(String(n), checkRound);
      return;
    }
    speak(String(n));
  }
  checkRound();
}

function pickedCount() {
  return items.filter((item) => item.picked).length;
}

function updateCounter() {
  const n = pickedCount();
  for (let i = 0; i < items.length; i++) {
    items[i].slot.querySelector("span").hidden = i > n;
  }
  const endLabel = container.querySelector(".last-tick-label");
  if (endLabel) endLabel.hidden = n < 20;
}

function resetPile(animate) {
  skipCount = 0;
  clearHint();
  for (const item of items) {
    const wasPicked = item.picked;
    item.picked = false;
    if (animate && wasPicked) bringToFront(item.watermelon);
    placeItem(item, animate);
  }
  updateCounter();
}

function beginRound() {
  if (remaining.length === 0) {
    showEndScene();
    return;
  }
  locked = true;
  target = remaining.pop();
  targetEl.textContent = `選${target}個西瓜`;
  setCompleteVisible(currentStage === 2);
  speak(`選${target}個西瓜`, () => {
    locked = false;
  });
}

function startRound() {
  const animate = items.some((item) => item.picked);
  setCompleteVisible(false);
  resetPile(animate);
  if (!animate) {
    beginRound();
    return;
  }
  locked = true;
  window.setTimeout(beginRound, MOVE_MS);
}

function retryRound() {
  remaining.push(target);
  startRound();
}

function checkRound() {
  if (currentStage === 2) return;
  if (pickedCount() !== target) return;
  locked = true;
  window.setTimeout(startRound, MOVE_MS);
}

function submitCount() {
  if (locked || currentStage !== 2) return;
  const n = pickedCount();
  locked = true;
  setCompleteVisible(false);
  if (n === target) {
    targetEl.textContent = "對了";
    window.setTimeout(startRound, FEEDBACK_MS);
    return;
  }
  targetEl.textContent = n > target ? "太多了" : "太少了";
  window.setTimeout(retryRound, FEEDBACK_MS);
}
