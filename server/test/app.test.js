import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'

test('health endpoint returns the API status envelope', async () => {
  const server = createApp().listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  const address = server.address()
  const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/health`)
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.success, true)
  assert.equal(body.data.status, 'ok')
  await new Promise(resolve => server.close(resolve))
})
