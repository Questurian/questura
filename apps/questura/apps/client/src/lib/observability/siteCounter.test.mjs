import assert from 'node:assert/strict'
import test from 'node:test'

import { BEACON_SRC, OWN_DEVICE_KEY, SITE_COUNTER_SCRIPT, SITE_COUNTER_TOKEN } from './siteCounter.ts'

// Runs the inline head script against a fake page and says what it did:
// whether it added Cloudflare's counter, and the note it would show.
function run({ host = 'www.questurian.com', search = '', stored = null, storageThrows = false } = {}) {
  const store = new Map(stored === null ? [] : [[OWN_DEVICE_KEY, stored]])
  const localStorage = {
    getItem(key) {
      if (storageThrows) throw new Error('blocked')
      return store.get(key) ?? null
    },
    setItem(key, value) {
      if (storageThrows) throw new Error('blocked')
      store.set(key, value)
    },
    removeItem(key) {
      store.delete(key)
    },
  }
  const added = []
  const notes = []
  const element = () => ({
    attributes: {},
    style: {},
    setAttribute(name, value) {
      this.attributes[name] = value
    },
    remove() {},
  })
  const document = {
    head: { appendChild: (node) => added.push(node) },
    body: { appendChild: (node) => notes.push(node.textContent) },
    createElement: element,
    addEventListener: (_event, listener) => listener(),
  }
  const setTimeout = () => {}
  new Function('location', 'localStorage', 'document', 'setTimeout', SITE_COUNTER_SCRIPT)(
    { hostname: host, search },
    localStorage,
    document,
    setTimeout,
  )
  return { added, notes, own: store.get(OWN_DEVICE_KEY) ?? null }
}

test('a reader on questurian.com is counted with the site token', () => {
  const { added, notes } = run()
  assert.equal(added.length, 1)
  assert.equal(added[0].src, BEACON_SRC)
  assert.equal(added[0].defer, true)
  assert.deepEqual(JSON.parse(added[0].attributes['data-cf-beacon']), { token: SITE_COUNTER_TOKEN, spa: true })
  assert.deepEqual(notes, [])
  assert.equal(run({ host: 'questurian.com' }).added.length, 1)
})

test('?me marks the device as the owner\'s, says so, and is never counted after', () => {
  const marked = run({ search: '?me' })
  assert.equal(marked.added.length, 0)
  assert.equal(marked.own, '1')
  assert.match(marked.notes[0], /marked as yours/)
  assert.equal(run({ search: '?utm_source=x&me=1' }).added.length, 0)
  assert.equal(run({ stored: '1' }).added.length, 0)
})

test('?me=off makes the device a reader again', () => {
  const back = run({ search: '?me=off', stored: '1' })
  assert.equal(back.own, null)
  assert.equal(back.added.length, 1)
  assert.match(back.notes[0], /counts as a reader again/)
})

test('a parameter that only starts with "me" is not the mark', () => {
  assert.equal(run({ search: '?menu=1' }).added.length, 1)
  assert.equal(run({ search: '?theme=dark' }).added.length, 1)
})

test('localhost, the studio preview and copies of the site are never counted', () => {
  assert.equal(run({ host: 'localhost' }).added.length, 0)
  assert.equal(run({ host: 'questura-client.example.workers.dev' }).added.length, 0)
})

test('blocked storage still counts the reader', () => {
  assert.equal(run({ storageThrows: true }).added.length, 1)
})
