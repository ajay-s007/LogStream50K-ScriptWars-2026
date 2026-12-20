# LogStream 50K — Zero-Jank Virtualized Terminal

**SCRIPT WARS 2026 · TASK 04 · Moderate · 200 Points**

A pure Vanilla HTML, CSS and JavaScript log inspector designed to load 50,000 initial records and process 25 new records per second while keeping the rendered `.log-row` DOM node count at or below 60.

## Live Demo

Add your deployed Netlify URL here after deployment:

`https://YOUR-NETLIFY-SITE.netlify.app`

## Features

- 50,000 initial synthetic log records.
- Simulated live stream of 25 records per second.
- Fixed pool of exactly 60 reusable `.log-row` elements.
- Virtual scrolling with a full-height spacer and fixed 28px row height.
- INFO, WARN, ERROR and DEBUG level filters.
- Keyword search with safe text highlighting.
- Next Match / Previous Match navigation.
- Sticky auto-scroll, upward-scroll detection and Jump to Latest.
- Pause / Resume live stream.
- Live Total Logs, Filtered Count and Active DOM Nodes statistics.
- Safe DOM rendering using `textContent` and text nodes; no log content is inserted as HTML.
- Responsive dark terminal interface.

## Run locally

1. Download or clone this repository.
2. Keep `index.html`, `styles.css`, `generator.js` and `app.js` in the same folder.
3. Open `index.html` in a modern browser.

No build command or package installation is required.

## Virtualization approach

The app creates a fixed pool of 60 row elements once during initialization. Scrolling does not create new `.log-row` elements. Instead, the renderer calculates the visible range from `scrollTop`, viewport height and the fixed row height, then updates the existing pool with the matching log records.

The spacer height is `filteredCount * ROW_HEIGHT`, which preserves the full scrollbar size even though only a small slice is rendered. The row layer is translated to the visible slice's vertical offset. Each pooled row is positioned within that layer.

The pool size is a hard constant (`MAX_POOL = 60`). The render loop only updates those 60 elements, hiding unused pool entries. Therefore `document.querySelectorAll('.log-row').length` never exceeds 60, including when browser zoom changes the viewport dimensions.

## README Question 01

**How are `.log-row` elements updated on scroll? Are nodes reused, and how is the 60-node cap guaranteed?**

The implementation reuses a fixed pool rather than creating a fresh set of row nodes on each scroll. At startup, `app.js` creates `MAX_POOL` (60) `.log-row` elements and stores their child elements in `pool`. `getVisibleRange()` calculates the visible start/end indices using `scrollTop`, `clientHeight`, `ROW_HEIGHT` and overscan. `render()` maps the visible records onto the existing pool and hides unused nodes. No scroll or filter handler appends additional `.log-row` elements. The pool length is fixed at 60, so zooming out cannot increase the DOM count above the cap.

## README Question 02

**How does the app distinguish user scrolling from auto-scroll? How does Next Match calculate the target scroll position after filtering?**

The app tracks `lastScrollTop` and uses the `programmaticScroll` flag around its own `scrollTop` assignments. A downward/upward scroll event that is not marked as programmatic is treated as user input. When the user scrolls upward, `pinnedToBottom` becomes false and the Jump to Latest button appears. When the user returns to the bottom, pinning is re-enabled. New incoming logs auto-scroll only while the viewport is pinned.

Filtering rebuilds `filteredIndices`, which stores the original log-array index for every record in the current filtered view. Search matches are stored as positions within that filtered view. Next/Previous Match selects a filtered position and calculates:

```js
const targetTop = Math.max(
  0,
  filteredPosition * ROW_HEIGHT - Math.floor(viewport.clientHeight / 2)
);
```

This uses the filtered row position—not the original unfiltered log index—so it jumps to the correct item after a level filter is applied.

## Evidence

Add your own screenshots or a short screen recording to this section after testing:

- [ ] Dashboard showing 50,000+ total logs.
- [ ] Active DOM Nodes showing no more than 60.
- [ ] Level filter and keyword search results.
- [ ] Next Match / Previous Match navigation.
- [ ] Pause / Resume and Jump to Latest.
- [ ] Live stream continuing at 25 records per second.

Example image syntax after uploading an image to the repository:

```md
![LogStream 50K dashboard](screenshots/logstream-dashboard.png)
```

## Data generator note

The challenge brief refers to a provided `generator.js`. No starter generator file was included with the project materials used to create this package, so this repository includes a local `generator.js` that deterministically generates 50,000 initial demo logs and 25 new demo logs per second. If the organizers provide a specific starter generator, it can be integrated in place of this local generator while keeping the virtualization renderer unchanged.

## Technologies

HTML5 · CSS3 · Vanilla JavaScript · Virtualization · requestAnimationFrame · DOM recycling · Array filtering · Safe DOM APIs

---

Built for **SCRIPT WARS 2026**.
