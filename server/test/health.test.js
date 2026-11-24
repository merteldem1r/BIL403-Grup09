import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { startTestServer } from './helpers.js'

let api

before(async () => {
  api = await startTestServer()
})

after(() => api.close())

test('GET /api/health 200 ve { ok: true } döner', async () => {
  const res = await fetch(`${api.baseUrl}/health`)
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { ok: true })
})
