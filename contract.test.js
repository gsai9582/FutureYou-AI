const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const { createServer } = require('./server')
const { calculate } = require('./planner')

const sample = { role: 0, hours: 6, known: ['Python', 'SQL'], year: 0, topic: 0, level: 'Undergraduate' }
const headers = { 'X-Planner': '1', 'Content-Type': 'application/json' }
const origin = 'https://futureyou-gowtham.embarko.app'

async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'futureyou-contract-'))
  const server = createServer(dir)
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    rmSync(dir, { recursive: true, force: true })
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port
  return { dir, request: (path, options) => fetch(base + path, options) }
}

test('practice boundaries, rounding, duplicates and full coverage', () => {
  const plan = changes => calculate({ ...sample, ...changes })
  assert.equal(plan({ hours: 2 }).weeks, 72)
  assert.equal(plan({ hours: 20 }).weeks, 8)
  assert.equal(plan({ hours: 20 }).alternativeWeeks, 8)
  assert.deepEqual(plan({ known: ['SQL', 'SQL'] }).plan.known, ['SQL'])
  const all = plan({ known: [] }).missing
  assert.equal(plan({ known: all }).weeks, 0)
  for (const hours of [1, 21, 4.5, '6']) assert.throws(() => plan({ hours }))
})

test('only public assets are served and health is JSON', async t => {
  const { request } = await fixture(t)
  assert.deepEqual(await (await request('/api/health')).json(), { ok: true })
  assert.match(await (await request('/')).text(), /src="planner.js"/)
  assert.match((await request('/planner.js')).headers.get('content-type'), /javascript/)
  for (const path of ['/server.js', '/data/plans.sqlite', '/.env', '/package.json']) {
    assert.equal((await request(path)).status, 404)
  }
})

test('malformed requests fail without saving a plan', async t => {
  const { request } = await fixture(t)
  for (const [status, options] of [
    [403, {}], [405, { method: 'POST', headers }],
    [415, { method: 'PUT', headers: { 'X-Planner': '1' }, body: 'text' }],
    [400, { method: 'PUT', headers, body: '{' }]
  ]) {
    const res = await request('/api/plan', options)
    assert.equal(res.status, status)
    assert.equal(res.headers.has('set-cookie'), false)
    assert.ok((await res.json()).error)
  }
})

test('only the competition origin gets credentialed preflight access', async t => {
  const { request } = await fixture(t)
  const preflight = value => request('/api/plan', { method: 'OPTIONS', headers: { origin: value } })
  const approved = await preflight(origin)
  assert.equal(approved.status, 204)
  assert.equal(approved.headers.get('access-control-allow-origin'), origin)
  assert.equal(approved.headers.get('access-control-allow-credentials'), 'true')
  assert.equal((await preflight('https://example.org')).headers.has('access-control-allow-origin'), false)
})

test('preview is stateless and saved settings expire independently', async t => {
  const { request, dir } = await fixture(t)
  const options = { headers: { ...headers, origin }, body: JSON.stringify(sample) }
  const preview = await request('/api/preview', { ...options, method: 'POST' })
  assert.equal(preview.headers.has('set-cookie'), false)
  assert.deepEqual(await preview.json(), calculate(sample))
  const save = async () => {
    const response = await request('/api/plan', { ...options, method: 'PUT' })
    const cookie = response.headers.get('set-cookie')
    for (const flag of ['HttpOnly', 'Secure', 'Partitioned', 'SameSite=None', 'Max-Age=2592000']) {
      assert.ok(cookie.includes(flag))
    }
    return cookie.split(';')[0]
  }
  const read = async cookie => (await (await request('/api/plan', { headers: { ...headers, cookie } })).json()).plan
  const first = await save()
  const db = new DatabaseSync(join(dir, 'plans.sqlite'))
  try {
    db.exec('UPDATE plans SET expires = 0')
  } finally {
    db.close()
  }
  const second = await save()
  assert.notEqual(first, second)
  assert.equal(await read(first), null)
  assert.deepEqual(await read(second), sample)
})
