const pile = document.querySelector(".watermelon-pile");
const container = document.querySelector(".watermelon-container");
const targetEl = document.querySelector(".target-num");
const completeBtn = document.querySelector(".complete-btn");
const stageSelectEl = document.querySelector(".stage-select");
const endSceneEl = document.querySelector(".end-scene");

const MOVE_MS = 400;
const FEEDBACK_MS = 1000;
const NUMBER_CLIPS = [
  null,
  [0.02, 0.34],
  [0.54, 1.13],
  [1.13, 1.80],
  [1.80, 2.56],
  [2.60, 3.16],
  [3.18, 3.62],
  [3.76, 4.22],
  [4.44, 4.90],
  [5.04, 5.57],
  [5.56, 6.04],
  [6.26, 6.82],
  [6.84, 7.66],
  [7.68, 8.43],
  [8.43, 9.14],
  [9.13, 9.79],
  [9.79, 10.36],
  [10.42, 10.98],
  [11.02, 11.76],
  [11.76, 12.60],
  [12.60, 13.32],
];
const items = [];
const countAudio = new Audio("audio/1-20.mp3");
const xuanAudio = new Audio("audio/xuan.mp3");
const geXiguaAudio = new Audio("audio/ge-xigua.mp3");
let remaining = [];
let target = 0;
let locked = true;
let skipCount = 0;
let topZ = 10;
let currentStage = 0;
let speechToken = 0;
let activeAudio = null;
let playTimer = 0;
let stopActivePlay = null;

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
primeSpeech();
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

function stopSpeech() {
  speechToken += 1;
  window.clearTimeout(playTimer);
  playTimer = 0;
  stopActivePlay?.();
  stopActivePlay = null;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
}

function whenReady(audio) {
  if (audio.readyState >= 1) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      audio.removeEventListener("loadedmetadata", done);
      audio.removeEventListener("error", done);
      resolve();
    };
    audio.addEventListener("loadedmetadata", done);
    audio.addEventListener("error", done);
    audio.load();
  });
}

function playClip(audio, start, end) {
  return new Promise((resolve) => {
    const token = speechToken;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(playTimer);
      playTimer = 0;
      if (stopActivePlay === finish) stopActivePlay = null;
      if (activeAudio === audio) activeAudio = null;
      audio.pause();
      resolve(token === speechToken);
    };
    stopActivePlay = finish;

    whenReady(audio).then(() => {
      if (token !== speechToken) {
        finish();
        return;
      }
      activeAudio = audio;
      const stopAt = Number.isFinite(end) ? end : audio.duration || start + 2;
      const begin = () => {
        const tick = () => {
          if (
            token !== speechToken ||
            audio.currentTime >= stopAt ||
            audio.ended
          ) {
            finish();
            return;
          }
          playTimer = window.setTimeout(tick, 30);
        };
        audio.play().then(tick).catch(finish);
      };
      const onSeeked = () => {
        audio.removeEventListener("seeked", onSeeked);
        begin();
      };
      if (Math.abs(audio.currentTime - start) < 0.01) {
        begin();
        return;
      }
      audio.addEventListener("seeked", onSeeked);
      audio.currentTime = start;
    });
  });
}

async function speakParts(parts, onDone) {
  stopSpeech();
  const token = speechToken;
  for (const part of parts) {
    if (token !== speechToken) return;
    const keepGoing = await playClip(part.audio, part.start, part.end);
    if (!keepGoing) return;
  }
  if (token === speechToken) onDone?.();
}

function speakCount(n, onDone) {
  const clip = NUMBER_CLIPS[n];
  if (!clip) {
    onDone?.();
    return;
  }
  speakParts([{ audio: countAudio, start: clip[0], end: clip[1] }], onDone);
}

function speakTarget(n, onDone) {
  const clip = NUMBER_CLIPS[n];
  if (!clip) {
    onDone?.();
    return;
  }
  speakParts(
    [
      { audio: xuanAudio, start: 0, end: Infinity },
      { audio: countAudio, start: clip[0], end: clip[1] },
      { audio: geXiguaAudio, start: 0, end: Infinity },
    ],
    onDone
  );
}

function primeSpeech() {
  countAudio.preload = "auto";
  xuanAudio.preload = "auto";
  geXiguaAudio.preload = "auto";
  countAudio.load();
  xuanAudio.load();
  geXiguaAudio.load();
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
      speakCount(n, checkRound);
      return;
    }
    speakCount(n);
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
  speakTarget(target, () => {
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
