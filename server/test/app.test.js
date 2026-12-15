import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'

async function request(path, options = {}) {
  const server = createApp().listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  const address = server.address()
  try {
    return await fetch(`http://127.0.0.1:${address.port}${path}`, { redirect: 'manual', ...options })
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
}

async function withEnvironment(values, callback) {
  const previous = Object.fromEntries(Object.keys(values).map(key => [key, process.env[key]]))
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  try {
    return await callback()
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

test('health endpoint returns the API status envelope', async () => {
  const server = createApp().listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  const address = server.address()
  const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/health`)
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.success, true)
  assert.equal(body.data.status, 'ok')
  assert.ok(['connected', 'disconnected'].includes(body.data.database))
  await new Promise(resolve => server.close(resolve))
})

test('readiness endpoint reports database disconnection', async () => {
  const server = createApp().listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  const address = server.address()
  const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/ready`)
  const body = await response.json()
  assert.equal(response.status, 503)
  assert.equal(body.success, false)
  assert.equal(body.data.database, 'disconnected')
  await new Promise(resolve => server.close(resolve))
})

test('unknown API routes return the standard not-found envelope', async () => {
  const server = createApp().listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  const address = server.address()
  const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/not-a-route`)
  const body = await response.json()
  assert.equal(response.status, 404)
  assert.equal(body.success, false)
  assert.equal(body.error.code, 'NOT_FOUND')
  await new Promise(resolve => server.close(resolve))
})

test('listing moderation endpoints require authentication', async () => {
  const queueResponse = await request('/api/v1/admin/properties/pending')
  assert.equal(queueResponse.status, 401)

  const reviewResponse = await request('/api/v1/admin/properties/507f1f77bcf86cd799439011/review', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ moderationStatus: 'published' })
  })
  assert.equal(reviewResponse.status, 401)
})

test('image uploads require authentication', async () => {
  const response = await request('/api/v1/uploads/images', { method: 'POST' })
  assert.equal(response.status, 401)
})

test('verification document submission and access require authentication', async () => {
  const propertyId = '507f1f77bcf86cd799439011'
  const verificationId = '507f1f77bcf86cd799439012'
  const documentId = '507f1f77bcf86cd799439013'
  const responses = await Promise.all([
    request(`/api/v1/properties/${propertyId}/verification`, { method: 'POST' }),
    request('/api/v1/users/me/verifications'),
    request('/api/v1/admin/verifications'),
    request(`/api/v1/verifications/${verificationId}/documents/${documentId}`),
    request(`/api/v1/admin/verifications/${verificationId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'verified' })
    })
  ])
  assert.deepEqual(responses.map(response => response.status), [401, 401, 401, 401, 401])
})

test('consultant profile management and moderation require authentication', async () => {
  const profileId = '507f1f77bcf86cd799439011'
  const responses = await Promise.all([
    request('/api/v1/consultants/me/profile'),
    request('/api/v1/consultants/profile', { method: 'POST' }),
    request('/api/v1/admin/consultants/pending'),
    request(`/api/v1/admin/consultants/${profileId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reviewStatus: 'reviewed' })
    })
  ])
  assert.deepEqual(responses.map(response => response.status), [401, 401, 401, 401])
})

test('current-user endpoint returns a null user when logged out', async () => {
  const server = createApp().listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  const address = server.address()
  const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/auth/me`)
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.success, true)
  assert.equal(body.data, null)
  await new Promise(resolve => server.close(resolve))
})

test('logout expires only the authentication cookie', async () => {
  const response = await request('/api/v1/auth/logout', {
    method: 'POST',
    headers: { cookie: 'lc_session=expired-session' }
  })
  assert.equal(response.status, 204)
  assert.match(response.headers.get('set-cookie'), /^lc_session=;/)
  assert.match(response.headers.get('set-cookie'), /Expires=/i)
})

test('Google sign-in returns a clear frontend error when OAuth is not configured', async () => {
  await withEnvironment({
    GOOGLE_CLIENT_ID: undefined,
    GOOGLE_CLIENT_SECRET: undefined,
    GOOGLE_CALLBACK_URL: undefined,
    CLIENT_ORIGIN: 'http://localhost:5173'
  }, async () => {
    const response = await request('/api/v1/auth/google')
    assert.equal(response.status, 303)
    assert.equal(response.headers.get('location'), 'http://localhost:5173/login?oauth_error=not_configured')
  })
})

test('Google sign-in creates a state-bound authorization redirect', async () => {
  await withEnvironment({
    GOOGLE_CLIENT_ID: 'test-client-id.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: 'test-client-secret',
    GOOGLE_CALLBACK_URL: 'http://localhost:5000/api/v1/auth/google/callback',
    CLIENT_ORIGIN: 'http://localhost:5173',
    NODE_ENV: 'development'
  }, async () => {
    const response = await request('/api/v1/auth/google')
    const location = new URL(response.headers.get('location'))
    assert.equal(response.status, 302)
    assert.equal(location.origin, 'https://accounts.google.com')
    assert.equal(location.searchParams.get('client_id'), 'test-client-id.apps.googleusercontent.com')
    assert.equal(location.searchParams.get('redirect_uri'), 'http://localhost:5000/api/v1/auth/google/callback')
    assert.ok(location.searchParams.get('state'))
    assert.ok(location.searchParams.get('nonce'))
    assert.match(response.headers.get('set-cookie'), /lc_google_state/)
    assert.match(response.headers.get('set-cookie'), /lc_google_nonce/)
  })
})

test('Google callback rejects requests with mismatched OAuth state', async () => {
  await withEnvironment({
    GOOGLE_CLIENT_ID: 'test-client-id.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: 'test-client-secret',
    GOOGLE_CALLBACK_URL: 'http://localhost:5000/api/v1/auth/google/callback',
    CLIENT_ORIGIN: 'http://localhost:5173',
    NODE_ENV: 'development'
  }, async () => {
    const response = await request('/api/v1/auth/google/callback?state=attacker-state&code=fake-code')
    assert.equal(response.status, 303)
    assert.equal(response.headers.get('location'), 'http://localhost:5173/login?oauth_error=invalid_state')
  })
})
