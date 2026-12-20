(() => {
  "use strict";
  const ROW_HEIGHT = 28;
  const MAX_POOL = 60;
  const OVERSCAN = 6;
  const INITIAL_COUNT = 50000;
  const STREAM_BATCH = 25;
  const STREAM_INTERVAL = 1000;

  const viewport = document.getElementById("logViewport");
  const spacer = document.getElementById("spacer");
  const rowLayer = document.getElementById("rowLayer");
  const totalEl = document.getElementById("totalCount");
  const filteredEl = document.getElementById("filteredCount");
  const domEl = document.getElementById("domCount");
  const pauseBtn = document.getElementById("pauseBtn");
  const streamStatus = document.getElementById("streamStatus");
  const uptimeEl = document.getElementById("uptime");
  const searchInput = document.getElementById("searchInput");
  const matchInfo = document.getElementById("matchInfo");
  const prevBtn = document.getElementById("prevMatch");
  const nextBtn = document.getElementById("nextMatch");
  const jumpBtn = document.getElementById("jumpLatest");
  const viewStatus = document.getElementById("viewStatus");

  let logs = LogGenerator.createInitial(INITIAL_COUNT);
  let filteredIndices = [];
  let matches = [];
  let activeLevel = "ALL";
  let searchTerm = "";
  let currentMatch = -1;
  let paused = false;
  let pinnedToBottom = true;
  let lastScrollTop = 0;
  let programmaticScroll = false;
  let streamTimer = null;
  let renderFrame = 0;
  let filterFrame = 0;
  let startTime = Date.now();
  let destroyed = false;

  // Exactly 60 reusable row nodes are created once; no render path creates extra .log-row elements.
  const pool = Array.from({ length: MAX_POOL }, () => {
    const row = document.createElement("div");
    row.className = "log-row";
    row.style.display = "none";
    const level = document.createElement("span"); level.className = "log-level";
    const time = document.createElement("span"); time.className = "log-time";
    const message = document.createElement("span"); message.className = "log-message";
    const source = document.createElement("span"); source.className = "log-source";
    row.append(level, time, message, source);
    rowLayer.appendChild(row);
    return { row, level, time, message, source };
  });

  function formatNumber(n) { return n.toLocaleString("en-US"); }
  function isAtBottom() { return viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 42; }
  function setProgrammaticScroll(value) {
    programmaticScroll = true;
    viewport.scrollTop = value;
    lastScrollTop = viewport.scrollTop;
    requestAnimationFrame(() => { programmaticScroll = false; lastScrollTop = viewport.scrollTop; });
  }
  function updateStats() {
    totalEl.textContent = formatNumber(logs.length);
    filteredEl.textContent = formatNumber(filteredIndices.length);
    domEl.textContent = document.querySelectorAll(".log-row").length + " / " + MAX_POOL;
  }
  function safeHighlight(container, text, term) {
    container.textContent = "";
    if (!term) { container.textContent = text; return; }
    const lower = text.toLowerCase(), needle = term.toLowerCase();
    let from = 0, at;
    while ((at = lower.indexOf(needle, from)) !== -1) {
      container.appendChild(document.createTextNode(text.slice(from, at)));
      const mark = document.createElement("mark");
      mark.textContent = text.slice(at, at + term.length);
      container.appendChild(mark);
      from = at + term.length;
    }
    container.appendChild(document.createTextNode(text.slice(from)));
  }
  function getVisibleRange(scrollTop, viewportHeight, totalCount, overscan = OVERSCAN) {
    const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - overscan);
    const visibleCount = Math.ceil(viewportHeight / ROW_HEIGHT) + overscan * 2;
    const end = Math.min(totalCount, start + Math.min(MAX_POOL, visibleCount));
    return { start, end, offsetY: start * ROW_HEIGHT };
  }
  function render() {
    if (destroyed) return;
    const total = filteredIndices.length;
    spacer.style.height = (total * ROW_HEIGHT) + "px";
    const range = getVisibleRange(viewport.scrollTop, viewport.clientHeight, total);
    rowLayer.style.transform = "translateY(" + range.offsetY + "px)";
    const count = Math.min(MAX_POOL, range.end - range.start);
    for (let i = 0; i < MAX_POOL; i++) {
      const item = pool[i];
      if (i >= count) { item.row.style.display = "none"; continue; }
      const log = logs[filteredIndices[range.start + i]];
      item.row.style.display = "grid";
      item.row.style.transform = "translateY(" + (i * ROW_HEIGHT) + "px)";
      item.level.className = "log-level " + log.level;
      item.level.textContent = log.level;
      item.time.textContent = log.timestamp.slice(11, 23);
      safeHighlight(item.message, log.message, searchTerm);
      item.source.textContent = log.source;
    }
    updateStats();
  }
  function scheduleRender() {
    if (renderFrame) return;
    renderFrame = requestAnimationFrame(() => { renderFrame = 0; render(); });
  }
  function applyFilters(keepBottom = pinnedToBottom) {
    if (filterFrame) cancelAnimationFrame(filterFrame);
    filterFrame = requestAnimationFrame(() => {
      filterFrame = 0;
      const level = activeLevel, term = searchTerm.toLowerCase();
      const next = [];
      const nextMatches = [];
      for (let i = 0; i < logs.length; i++) {
        const log = logs[i];
        if (level !== "ALL" && log.level !== level) continue;
        if (term && !(log.message.toLowerCase().includes(term) || log.source.toLowerCase().includes(term) || log.level.toLowerCase().includes(term))) continue;
        next.push(i);
        if (term) nextMatches.push(next.length - 1);
      }
      filteredIndices = next;
      matches = nextMatches;
      currentMatch = matches.length ? 0 : -1;
      if (keepBottom) setProgrammaticScroll(Math.max(0, filteredIndices.length * ROW_HEIGHT - viewport.clientHeight));
      else setProgrammaticScroll(Math.min(viewport.scrollTop, Math.max(0, filteredIndices.length * ROW_HEIGHT - viewport.clientHeight)));
      updateMatchInfo();
      render();
    });
  }
  function updateMatchInfo() {
    if (!searchTerm) matchInfo.textContent = "Search to find matching log entries";
    else matchInfo.textContent = matches.length ? ("MATCHES  " + (currentMatch + 1) + " / " + matches.length) : "NO MATCHES";
    prevBtn.disabled = matches.length === 0;
    nextBtn.disabled = matches.length === 0;
  }
  function jumpToMatch(direction) {
    if (!matches.length) return;
    currentMatch = (currentMatch + direction + matches.length) % matches.length;
    const filteredPosition = matches[currentMatch];
    const targetTop = Math.max(0, filteredPosition * ROW_HEIGHT - Math.floor(viewport.clientHeight / 2));
    pinnedToBottom = false;
    setProgrammaticScroll(targetTop);
    updateMatchInfo();
    scheduleRender();
  }
  function appendLiveBatch() {
    if (paused || destroyed) return;
    const batch = LogGenerator.createLiveBatch(STREAM_BATCH);
    const shouldStick = pinnedToBottom && isAtBottom();
    logs.push(...batch);
    if (activeLevel === "ALL" && !searchTerm) {
      for (let i = logs.length - batch.length; i < logs.length; i++) filteredIndices.push(i);
    } else {
      // Evaluate only the incoming batch; preserve existing filtered indices.
      for (let i = logs.length - batch.length; i < logs.length; i++) {
        const log = logs[i];
        if (activeLevel !== "ALL" && log.level !== activeLevel) continue;
        const term = searchTerm.toLowerCase();
        if (term && !(log.message.toLowerCase().includes(term) || log.source.toLowerCase().includes(term) || log.level.toLowerCase().includes(term))) continue;
        filteredIndices.push(i);
        if (term) matches.push(filteredIndices.length - 1);
      }
    }
    if (shouldStick) {
      const maxTop = Math.max(0, filteredIndices.length * ROW_HEIGHT - viewport.clientHeight);
      setProgrammaticScroll(maxTop);
    }
    updateMatchInfo();
    scheduleRender();
  }
  function startStream() {
    if (streamTimer) clearInterval(streamTimer);
    streamTimer = setInterval(appendLiveBatch, STREAM_INTERVAL);
    paused = false;
    pauseBtn.textContent = "Ⅱ Pause stream";
    streamStatus.textContent = "STREAMING";
  }
  function pauseStream() {
    if (streamTimer) clearInterval(streamTimer);
    streamTimer = null;
    paused = true;
    pauseBtn.textContent = "▶ Resume stream";
    streamStatus.textContent = "PAUSED";
  }
  function onScroll() {
    const current = viewport.scrollTop;
    if (!programmaticScroll && current < lastScrollTop - 1) {
      pinnedToBottom = false;
      jumpBtn.classList.remove("hidden");
      viewStatus.textContent = "Auto-scroll paused · browsing history";
    } else if (!programmaticScroll && isAtBottom()) {
      pinnedToBottom = true;
      jumpBtn.classList.add("hidden");
      viewStatus.textContent = "Pinned to latest events";
    }
    lastScrollTop = current;
    scheduleRender();
  }
  viewport.addEventListener("scroll", onScroll, { passive: true });
  pauseBtn.addEventListener("click", () => paused ? startStream() : pauseStream());
  jumpBtn.addEventListener("click", () => {
    pinnedToBottom = true;
    jumpBtn.classList.add("hidden");
    setProgrammaticScroll(Math.max(0, filteredIndices.length * ROW_HEIGHT - viewport.clientHeight));
    viewStatus.textContent = "Pinned to latest events";
    scheduleRender();
  });
  document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === button));
      activeLevel = button.dataset.level;
      applyFilters(pinnedToBottom);
    });
  });
  searchInput.addEventListener("input", () => { searchTerm = searchInput.value.trim(); applyFilters(pinnedToBottom); });
  searchInput.addEventListener("keydown", event => { if (event.key === "Enter") jumpToMatch(1); });
  nextBtn.addEventListener("click", () => jumpToMatch(1));
  prevBtn.addEventListener("click", () => jumpToMatch(-1));
  window.addEventListener("resize", scheduleRender);

  function updateUptime() {
    const seconds = Math.floor((Date.now() - startTime) / 1000);
    uptimeEl.textContent = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  }
  const uptimeTimer = setInterval(updateUptime, 1000);
  function cleanup() {
    destroyed = true;
    if (streamTimer) clearInterval(streamTimer);
    clearInterval(uptimeTimer);
    if (renderFrame) cancelAnimationFrame(renderFrame);
    if (filterFrame) cancelAnimationFrame(filterFrame);
    viewport.removeEventListener("scroll", onScroll);
  }
  window.addEventListener("beforeunload", cleanup, { once: true });

  // Initial view starts pinned to the newest records.
  filteredIndices = logs.map((_, index) => index);
  viewport.scrollTop = Math.max(0, filteredIndices.length * ROW_HEIGHT - viewport.clientHeight);
  lastScrollTop = viewport.scrollTop;
  render();
  updateMatchInfo();
  startStream();
})();