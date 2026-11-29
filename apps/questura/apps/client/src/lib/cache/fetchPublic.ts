/**
 * `fetch` for server-side public reads, with a short wait-and-retry when the
 * API says it is busy.
 *
 * The API answers 503 with `Retry-After` when its admission gate is full or the
 * database is briefly unavailable (`server/src/shared/http/public-read.ts`).
 * That is about the moment, not the page. A deploy's build pre-renders every
 * page at once, and on 2026-11-29 it was turned away on one map guide, which
 * failed the whole website build twice. A reader's render hits the same
 * refusal. So a 503 (or 429) is retried up to five times, backing off 1, 2, 4, 5, 5 s or as long as
 * `Retry-After` asks (capped), before the caller sees it.
 *
 * Anything else, a 404 included, returns at once. Deliberately dependency-free
 * so the client's node:test suite can run it.
 */
export type FetchPublicOptions = {
  /** Total tries, the first included. */
  attempts?: number
  /** Longest single wait, whatever `Retry-After` says. */
  maxWaitMs?: number
  /** For tests. */
  sleep?: (ms: number) => Promise<void>
  fetchImpl?: typeof fetch
}

const RETRYABLE = new Set([429, 503])

export function retryAfterMs(header: string | null, fallbackMs: number, maxMs: number): number {
  const seconds = header === null ? NaN : Number(header)
  const ms = Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : fallbackMs
  return Math.min(ms, maxMs)
}

export async function fetchPublic(
  url: string,
  init?: RequestInit,
  options: FetchPublicOptions = {},
): Promise<Response> {
  const attempts = options.attempts ?? 6
  const maxWaitMs = options.maxWaitMs ?? 5000
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  const doFetch = options.fetchImpl ?? fetch

  for (let attempt = 1; ; attempt += 1) {
    const response = await doFetch(url, init)
    if (!RETRYABLE.has(response.status) || attempt >= attempts) return response
    // Wait at least what the API asks, longer each time: 1, 2, 4, 5, 5 s.
    const wait = Math.max(
      retryAfterMs(response.headers.get('Retry-After'), 0, maxWaitMs),
      Math.min(1000 * 2 ** (attempt - 1), maxWaitMs),
    )
    // A little jitter, so the build's many renders do not all come back at once.
    await sleep(wait + Math.floor(Math.random() * 250))
  }
}
