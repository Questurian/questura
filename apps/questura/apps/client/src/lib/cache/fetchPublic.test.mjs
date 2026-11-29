import { test } from 'node:test'
import assert from 'node:assert/strict'

import { fetchPublic, retryAfterMs } from './fetchPublic.ts'

function responses(...statuses) {
  const calls = []
  const fetchImpl = async (url) => {
    calls.push(url)
    const status = statuses[Math.min(calls.length - 1, statuses.length - 1)]
    return new Response(status === 200 ? '{}' : 'busy', { status, headers: status === 503 ? { 'Retry-After': '1' } : {} })
  }
  return { calls, fetchImpl }
}

test('retries a busy 503 and returns the 200 that follows', async () => {
  const { calls, fetchImpl } = responses(503, 503, 200)
  const waits = []
  const res = await fetchPublic('u', undefined, { fetchImpl, sleep: async (ms) => { waits.push(ms) } })
  assert.equal(res.status, 200)
  assert.equal(calls.length, 3)
  assert.ok(waits[0] >= 1000 && waits[0] < 1250)
  assert.ok(waits[1] >= 2000 && waits[1] < 2250)
})

test('gives up after the last attempt and hands back the 503', async () => {
  const { calls, fetchImpl } = responses(503)
  const res = await fetchPublic('u', undefined, { fetchImpl, attempts: 3, sleep: async () => {} })
  assert.equal(res.status, 503)
  assert.equal(calls.length, 3)
})

test('a 404 or 500 comes back at once', async () => {
  for (const status of [404, 500]) {
    const { calls, fetchImpl } = responses(status)
    const res = await fetchPublic('u', undefined, { fetchImpl, sleep: async () => { throw new Error('no wait') } })
    assert.equal(res.status, status)
    assert.equal(calls.length, 1)
  }
})

test('Retry-After is honoured, capped, and has a fallback', () => {
  assert.equal(retryAfterMs('2', 1000, 5000), 2000)
  assert.equal(retryAfterMs('60', 1000, 5000), 5000)
  assert.equal(retryAfterMs(null, 1500, 5000), 1500)
  assert.equal(retryAfterMs('soon', 1500, 5000), 1500)
})
