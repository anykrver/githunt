const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const err = new Error("Aborted");
      err.name = "AbortError";
      reject(err);
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      const err = new Error("Aborted");
      err.name = "AbortError";
      reject(err);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function parseRetryAfterMs(headerValue, maxDelayMs) {
  if (!headerValue) return null;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, maxDelayMs);
  }
  const dateMs = Date.parse(headerValue);
  if (Number.isFinite(dateMs)) {
    const delta = dateMs - Date.now();
    return delta > 0 ? Math.min(delta, maxDelayMs) : 0;
  }
  return null;
}

/**
 * Browser- and Node-safe fetch helper with per-attempt timeout, exponential
 * backoff retries on transient failures / 429 / 5xx, Retry-After handling,
 * and safe JSON/text parsing.
 */
export async function fetchWithRetry(
  url,
  {
    fetchImpl = globalThis.fetch,
    headers = {},
    cache,
    signal,
    timeoutMs = 10000,
    maxRetries = 2,
    baseDelayMs = 250,
    maxDelayMs = 5000,
    parse = "json",
    randomFn = Math.random,
  } = {}
) {
  if (typeof fetchImpl !== "function") {
    throw new Error("No fetch implementation available.");
  }

  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    if (signal?.aborted) {
      const err = new Error("Aborted");
      err.name = "AbortError";
      throw err;
    }

    const controller = new AbortController();
    let timedOut = false;
    const onParentAbort = () => controller.abort();
    signal?.addEventListener("abort", onParentAbort, { once: true });
    const timeoutId =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            controller.abort();
          }, timeoutMs)
        : null;

    try {
      const options = { headers, signal: controller.signal };
      if (cache) options.cache = cache;

      const res = await fetchImpl(url, options);

      if (!res.ok) {
        const retryable = RETRYABLE_STATUSES.has(res.status);
        const err = new Error(`HTTP ${res.status} for ${url}`);
        err.status = res.status;
        err.retryable = retryable;
        const remaining = res.headers?.get?.("x-ratelimit-remaining");
        const isRateLimited =
          res.status === 429 ||
          (res.status === 403 &&
            remaining !== null &&
            remaining !== undefined &&
            String(remaining).trim() === "0");
        if (isRateLimited) {
          err.rateLimited = true;
          const resetSec = Number(res.headers?.get?.("x-ratelimit-reset"));
          if (Number.isFinite(resetSec) && resetSec > 0) {
            err.rateLimitResetMs = resetSec * 1000;
          } else {
            const retryAfterMs = parseRetryAfterMs(
              res.headers?.get?.("retry-after"),
              60 * 60 * 1000
            );
            if (retryAfterMs !== null) {
              err.rateLimitResetMs = Date.now() + retryAfterMs;
            }
          }
        }
        lastError = err;

        if (!retryable || attempt >= maxRetries) {
          throw err;
        }

        const retryAfter = parseRetryAfterMs(
          res.headers?.get?.("retry-after"),
          maxDelayMs
        );
        const jitter = Math.floor(randomFn() * Math.max(50, baseDelayMs / 2));
        const backoff = Math.min(baseDelayMs * 2 ** attempt + jitter, maxDelayMs);
        await sleep(retryAfter ?? backoff, signal);
        continue;
      }

      if (parse === "text") {
        return await res.text();
      }
      if (parse === "response") {
        return res;
      }

      const rawText = await res.text();
      try {
        return JSON.parse(rawText);
      } catch (parseErr) {
        const err = new Error(`Malformed JSON from ${url}: ${parseErr.message}`);
        err.code = "MALFORMED_JSON";
        err.retryable = false;
        throw err;
      }
    } catch (err) {
      if (signal?.aborted && !timedOut) {
        const abortErr = new Error("Aborted");
        abortErr.name = "AbortError";
        throw abortErr;
      }

      const isTimeout = timedOut || err?.name === "AbortError";
      if (isTimeout) {
        const timeoutErr = new Error(`Request timed out after ${timeoutMs}ms for ${url}`);
        timeoutErr.code = "TIMEOUT";
        timeoutErr.retryable = true;
        lastError = timeoutErr;
      } else {
        lastError = err;
      }

      const nonRetryable =
        err?.retryable === false || err?.code === "MALFORMED_JSON";
      if (nonRetryable || attempt >= maxRetries) {
        throw lastError;
      }

      const jitter = Math.floor(randomFn() * Math.max(50, baseDelayMs / 2));
      const backoff = Math.min(baseDelayMs * 2 ** attempt + jitter, maxDelayMs);
      await sleep(backoff, signal);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onParentAbort);
    }
  }

  throw lastError || new Error(`Request failed for ${url}`);
}
