# watermelonGame

A browser counting game. Pick watermelons until the count matches a spoken target.

## Run

Open `watermelon.html` in a browser. A local server is optional:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080/watermelon.html`.

Place `watermelon.png` and `BG.jpg` next to `watermelon.html`.

## Play

1. Choose **第 1 級** or **第 2 級**.
2. The game shows and speaks a target, for example `選7個西瓜`.
3. Click watermelons in order. Each pick moves one watermelon onto the number line at the bottom.
4. After two wrong-order clicks, the next watermelon pulses as a hint.
5. Finish both rounds in the stage. Then use **Try again** or **Pick stage**.

Each stage uses two random targets from 1 to 20.

### Stage 1

The number line shows counts. Each pick is spoken. The round ends automatically when the count matches the target.

### Stage 2

The number line hides its labels. Pick any number of watermelons, then press **Complete**.

- **對了** — count matches; next round starts
- **太多了** — too many; try the same target again
- **太少了** — too few; try the same target again

## Speech

Prompts and stage 1 counts use the recorded clips in `audio/`. The target is spoken as `選`, then the number from `1-20.mp3`, then `個西瓜`. Allow sound in the browser so the target can be heard before picking starts.

## Files

| File | Role |
| --- | --- |
| `watermelon.html` | Page structure and overlays |
| `watermelon.css` | Layout, number line, and hint animation |
| `watermelon.js` | Stages, picking, counting, and speech |
| `watermelon.png` | Watermelon sprite |
| `BG.jpg` | Background |
| `audio/1-20.mp3` | Spoken numbers 1 to 20 |
| `audio/xuan.mp3` | Spoken `選` |
| `audio/ge-xigua.mp3` | Spoken `個西瓜` |
