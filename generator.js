/* Local deterministic log generator used because no external starter generator.js was supplied. */
(function () {
  "use strict";
  const levels = ["INFO", "INFO", "INFO", "DEBUG", "WARN", "ERROR"];
  const messages = [
    "Request completed successfully",
    "Cache miss for user session",
    "Database connection pool healthy",
    "Retrying upstream service request",
    "Authentication token refreshed",
    "Queue worker processed batch",
    "Payment gateway response received",
    "Latency threshold exceeded",
    "Background job started",
    "Invalid payload rejected safely",
    "Health check passed",
    "Connection timeout from upstream",
    "Configuration loaded successfully",
    "User profile updated",
    "Rate limit warning triggered",
    "Memory usage within normal range"
  ];
  const sources = ["api-gateway", "auth-service", "worker-03", "database", "payment-api", "cache-layer"];
  let sequence = 0;
  function makeLog(index, live) {
    const level = live && index % 9 === 0 ? "ERROR" : levels[(index * 7 + 3) % levels.length];
    const message = messages[(index * 11 + (live ? 5 : 0)) % messages.length];
    const source = sources[(index * 5 + 2) % sources.length];
    const time = new Date(Date.now() - (live ? 0 : (50000 - index) * 120));
    return {
      id: ++sequence,
      level,
      timestamp: time.toISOString(),
      message: message + (index % 13 === 0 ? " · request_id=req-" + String(index).padStart(5, "0") : ""),
      source,
      rawIndex: index
    };
  }
  window.LogGenerator = {
    createInitial(count) {
      const result = new Array(count);
      for (let i = 0; i < count; i++) result[i] = makeLog(i, false);
      return result;
    },
    createLiveBatch(count) {
      const result = new Array(count);
      for (let i = 0; i < count; i++) result[i] = makeLog(sequence + i + 50000, true);
      return result;
    }
  };
})();